import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { getFighterHurtbox } from './combatHelpers';
import { GROUND_Y, ROUND_END_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

function readPngDims(path: string): { width: number; height: number } {
  const buf = fs.readFileSync(path);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function makeFixture(p1Char: 'damian' | 'soy' | 'dylan', p2Char: 'lorena', distance = 74) {
  const state = createMatchState(p1Char, p2Char, 'medium');
  state.phase = 'FIGHTING';
  state.fighters.forEach((f) => {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  });
  const [attacker, lorena] = state.fighters;
  attacker.x = 600;
  lorena.x = attacker.x + distance;
  attacker.facing = 1;
  lorena.facing = -1;
  return { state, attacker, lorena };
}

test('Lorena Hitstun, Knockdown, Wakeup, and Defeat metadata match 2x PNG atlases without altering other fighters', () => {
  const specs = [
    ...(['hitstun', 'closeHeadHit', 'closeAbdomenHit', 'crouchingHit'] as const).map(id => ({
      id, file: `public/assets/animations/lorena/hit-${id === 'closeHeadHit' ? 'head' : id === 'crouchingHit' ? 'crouch' : 'body'}.png`,
      fc: 3, fw: 192, fh: 200, px: 96, py: 184, dur: 4,
    })),
    { id: 'knockdown' as const, file: 'public/assets/animations/lorena/knockdown-v3.png', fc: 7, fw: 224, fh: 224, px: 112, py: 184, dur: 6 },
    { id: 'wakeup' as const, file: 'public/assets/animations/lorena/wakeup-v3.png', fc: 6, fw: 224, fh: 200, px: 112, py: 184, dur: 3 },
    { id: 'defeat' as const, file: 'public/assets/animations/lorena/time-over-v2.png', fc: 4, fw: 224, fh: 200, px: 112, py: 184, dur: 5 },
  ];

  for (const s of specs) {
    const meta = animationFor('lorena', s.id);
    assert.equal(meta.frameCount, s.fc);
    assert.equal(meta.frameWidth, s.fw);
    assert.equal(meta.frameHeight, s.fh);
    assert.equal(meta.footPivotX, s.px);
    assert.equal(meta.footPivotY, s.py);
    assert.equal(meta.frameDuration, s.dur);
    assert.equal(meta.loop, false);

    const png = readPngDims(s.file);
    assert.equal(png.width, s.fw * SPRITE_BAKE_SCALE * s.fc);
    assert.equal(png.height, s.fh * SPRITE_BAKE_SCALE);
  }

  for (const [other, stunFrames, fallWidth, riseWidth, defeatWidth] of [
    ['soy', 2, 240, 192, 192], ['damian', 4, 224, 224, 208], ['dylan', 3, 256, 256, 224],
  ] as const) {
    assert.equal(animationFor(other, 'hitstun').frameCount, stunFrames);
    assert.equal(animationFor(other, 'knockdown').frameWidth, fallWidth);
    assert.equal(animationFor(other, 'wakeup').frameWidth, riseWidth);
    assert.equal(animationFor(other, 'defeat').frameWidth, defeatWidth);
  }
});

test('A single hit stays on the same reaction through hitstop and the full stun in either facing', () => {
  const empty = createEmptyInput();
  for (const dir of [1, -1] as const) {
    for (const [character, button, down, reaction] of [
      ['soy', 'a1L', false, 'closeHeadHit'],
      ['soy', 'a1M', false, 'closeHeadHit'],
      ['soy', 'a1H', false, 'closeHeadHit'],
      ['damian', 'a1L', false, 'closeAbdomenHit'],
      ['damian', 'a1M', false, 'closeAbdomenHit'],
      ['dylan', 'a2H', false, 'closeAbdomenHit'],
      ['damian', 'a1M', true, 'crouchingHit'],
      ['dylan', 'a2H', true, 'crouchingHit'],
    ] as const) {
      const { state, attacker, lorena } = makeFixture(character, 'lorena', dir * 96);
      attacker.facing = dir;
      lorena.facing = dir === 1 ? -1 : 1;
      const guard = { ...empty, down };
      const hp = lorena.health;
      const move = CHARACTERS[character].moves[button];
      stepMatch(state, { ...empty, [button]: true }, guard);
      for (let t = 0; t < move.startup; t++) stepMatch(state, empty, guard);
      assert.equal(lorena.health, hp - move.damage, character + ' ' + button);
      assert.equal(state.hitstopFrames, move.hitstop);
      if (character === 'soy') {
        const flash = state.hitsparks.find(p => p.kind === 'flare')!;
        const jab = button === 'a1L';
        assert.equal(flash.x, attacker.x + dir * (jab ? 90 : 104) * CHARACTERS.soy.spriteScale);
        assert.equal(flash.y, GROUND_Y - (jab ? 139.5 : 143.5) * CHARACTERS.soy.spriteScale);
      }
      for (let t = 0; t < move.hitstop + move.hitstun; t++) {
        const elapsed = Math.max(0, t - move.hitstop);
        assert.equal(lorena.state, 'HITSTUN');
        assert.equal(lorena.animId, reaction);
        assert.equal(lorena.stunFrames, move.hitstun - elapsed);
        assert.equal(lorena.animFrame, elapsed >= 0.6 * move.hitstun ? 2 :
          button.endsWith('H') && elapsed < 0.25 * move.hitstun ? 0 : 1);
        const hurt = getFighterHurtbox(lorena);
        assert.equal(hurt.bottom - hurt.top, down ? Math.round(CHARACTERS.lorena.pushHeight * 0.68) : CHARACTERS.lorena.pushHeight);
        stepMatch(state, empty, guard);
      }
      assert.equal(lorena.state, down ? 'CROUCH' : 'IDLE');
      assert.equal(lorena.animId, down ? 'crouchIdle' : 'idle');
    }
  }
});

test('Projectile reactions use the vertical overlap and reset when a new hit interrupts recovery', () => {
  const empty = createEmptyInput();
  const { state, lorena } = makeFixture('soy', 'lorena');
  // The wide second shot centers at head height but overlaps mostly below the head zone.
  for (const [height, radius, id] of [
    [145, 10, 'closeHeadHit'], [130, 40, 'closeAbdomenHit'], [140, 12, 'closeHeadHit'],
  ] as const) {
    state.projectiles.push({
      id: 1, ownerSlot: 0, x: lorena.x, y: GROUND_Y - height, vx: 0, radius,
      damage: 30, chipDamage: 2, hitstun: 10, blockstun: 8, color: '#fff', coreColor: '#fff', framesLeft: 2,
    });
    stepMatch(state, empty, empty);
    assert.equal(lorena.animId, id);
    assert.equal(lorena.animFrame, 0);
    for (let t = 0; t < 12; t++) stepMatch(state, empty, empty);
    assert.equal(lorena.animFrame, 2);
  }
});

test('An interrupted crouch attack stays low through a flurry, then rises after releasing Down', () => {
  const empty = createEmptyInput();
  const { state, attacker, lorena } = makeFixture('damian', 'lorena');
  const move = { ...CHARACTERS.damian.moves.a1M, startup: 1, active: 6, maxHits: 2,
    hitInterval: 5, hitstop: 3, hitstun: 8, isSpecial: true, finalHitstop: 9 };
  Object.assign(attacker, { state: 'ATTACK', currentMove: move, animId: move.anim, stateFrame: 0 });
  stepMatch(state, empty, { ...empty, down: true, a2M: true });
  assert.equal(lorena.currentMove, null);
  assert.equal(lorena.animId, 'crouchingHit');
  assert.equal(lorena.animFrame, 1);
  for (let t = 0; t < 8; t++) stepMatch(state, empty, empty);
  assert.equal(attacker.moveHitCount, 2);
  assert.equal(lorena.animFrame, 0);
  for (let t = 0; t < 17; t++) {
    assert.equal(lorena.animId, 'crouchingHit');
    stepMatch(state, empty, empty);
  }
  assert.equal(lorena.animId, 'crouchUp');
  assert.equal(lorena.state, 'IDLE');
  const interrupt = structuredClone(state);
  stepMatch(interrupt, empty, { ...empty, right: true });
  assert.equal(interrupt.fighters[1].state, 'WALK_BACK');
  for (let t = 0; t < 6; t++) stepMatch(state, empty, empty);
  assert.equal(lorena.animId, 'idle');
});

test('A sweep launches Lorena, lands once, then leads to invulnerable wakeup and idle', () => {
  const empty = createEmptyInput();
  const { state, lorena } = makeFixture('damian', 'lorena', 72);

  // Trigger Damian's sweep from the floor.
  stepMatch(state, { ...empty, down: true, a2H: true }, empty);

  let enteredKd = false;
  let enteredWakeup = false;
  let returnedIdle = false;
  const kdFrames = new Set<number>();
  const wuFrames: number[] = [];
  let landed = -1;

  for (let t = 0; t < 160; t++) {
    stepMatch(state, empty, empty);
    if (String(lorena.state) === 'KNOCKDOWN') {
      enteredKd = true;
      assert.equal(String(lorena.animId), 'knockdown');
      kdFrames.add(lorena.animFrame);
      if (state.audioEvents.includes('land')) {
        assert.equal(landed, -1);
        landed = t;
        assert.equal(lorena.stunFrames, 32);
        assert.ok(lorena.x > 672);
      }
      assert.equal(lorena.y === GROUND_Y, landed >= 0);
      if (landed < 0) assert.ok(lorena.animFrame < 3);
      else {
        const tick = t - landed;
        assert.equal(lorena.animFrame, tick < 3 ? 3 : tick < 5 ? 4 : tick < 8 ? 5 : 6);
      }
    } else if (String(lorena.state) === 'WAKEUP') {
      if (!enteredWakeup) {
        enteredWakeup = true;
        assert.equal(t - landed, 32);
        assert.ok(lorena.invulnFrames > 0, 'wakeup should grant invulnerability frames');
        assert.equal(lorena.y, GROUND_Y);
      }
      assert.equal(String(lorena.animId), 'wakeup');
      assert.equal(lorena.invulnFrames, 14 - wuFrames.length);
      wuFrames.push(lorena.animFrame);
    } else if (enteredWakeup && String(lorena.state) === 'IDLE') {
      for (let frame = 0; frame < 6; frame++) {
        assert.equal(lorena.animId, 'crouchUp');
        assert.equal(lorena.animFrame, frame);
        stepMatch(state, empty, empty);
      }
      returnedIdle = true;
      assert.equal(String(lorena.animId), 'idle');
      break;
    }
  }

  assert.equal(enteredKd, true, 'expected sweep to put Lorena into KNOCKDOWN');
  assert.equal(enteredWakeup, true, 'expected KNOCKDOWN to transition into WAKEUP');
  assert.equal(returnedIdle, true, 'expected WAKEUP to return cleanly to IDLE');
  assert.deepEqual([...kdFrames], [0, 2, 3, 4, 5, 6]);
  assert.deepEqual(wuFrames, [0, 0, 0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5]);
});

test('Lorena can hold the wakeup kneel or act immediately in either facing', () => {
  const empty = createEmptyInput();
  for (const dir of [1, -1] as const) {
    const { state, lorena, attacker } = makeFixture('damian', 'lorena', -dir * 140);
    attacker.facing = dir === 1 ? -1 : 1;
    Object.assign(lorena, { facing: dir, state: 'KNOCKDOWN', stunFrames: 1, animId: 'knockdown', animFrame: 6 });
    const startX = lorena.x;
    for (let t = 0; t < 15; t++) {
      stepMatch(state, empty, { ...empty, down: true });
      assert.equal(lorena.state, 'WAKEUP');
      assert.equal(lorena.x, startX);
      assert.equal(lorena.y, GROUND_Y);
    }
    assert.equal(lorena.animFrame, 5);
    for (const [keys, next, anim] of [
      [{ down: true }, 'CROUCH', 'crouchIdle'],
      [{}, 'IDLE', 'crouchUp'],
      [{ left: dir === -1, right: dir === 1 }, 'WALK_FWD', 'walkForward'],
      [{ a1L: true }, 'ATTACK', 'attack1L'],
      [{ down: true, a1L: true }, 'ATTACK', 'crouchAttack1'],
    ] as const) {
      const branch = structuredClone(state);
      stepMatch(branch, empty, { ...empty, ...keys });
      const f = branch.fighters[1];
      assert.equal(f.state, next);
      assert.equal(f.animId, anim);
      assert.equal(f.facing, dir);
      if (next === 'CROUCH' || next === 'IDLE') assert.equal(f.animFrame, 0);
    }
  }
});

test('Air hits and lethal jabs synchronize the impact, dust and rebound in either direction', () => {
  const empty = createEmptyInput();
  for (const dir of [1, -1] as const) for (const ko of [false, true]) {
    const { state, attacker, lorena } = makeFixture('soy', 'lorena', dir * 114);
    attacker.facing = dir;
    lorena.facing = dir === 1 ? -1 : 1;
    if (ko) lorena.health = 1;
    let landing = -1;
    let approach = 0;
    let flight = 0;
    for (let t = 0; t < 80; t++) {
      const previousY = lorena.y;
      stepMatch(state, { ...empty, a1L: t === 4 }, { ...empty, up: !ko && t === 0 });
      if (lorena.state !== 'KNOCKDOWN') continue;
      const dust = state.effects.filter(fx => fx.frame === 0 && fx.kind === 'dust');
      const contact = previousY < GROUND_Y && lorena.y === GROUND_Y;
      assert.equal(state.audioEvents.includes('land'), contact);
      assert.equal(dust.length, contact ? ko ? 2 : 1 : 0);
      if (contact) {
        assert.equal(landing, -1);
        landing = t;
        assert.equal(dust[0].x, lorena.x);
        assert.equal(dust[0].y, GROUND_Y);
        assert.equal(state.shake.framesLeft, 11);
        assert.equal(lorena.animTick, 0);
      }
      if (landing < 0) {
        assert.ok(lorena.y < GROUND_Y);
        if (!state.hitstopFrames) flight++;
        if (lorena.animFrame === 2) {
          assert.ok(lorena.vy > 0);
          approach++;
        } else {
          assert.equal(lorena.animFrame, ko ? 1 : 0);
          assert.equal(approach, 0);
        }
      } else {
        const tick = t - landing;
        assert.equal(lorena.y, GROUND_Y);
        assert.equal(lorena.animFrame, ko
          ? tick < 5 ? 3 : tick < 9 ? 4 : tick < 14 ? 5 : 6
          : tick < 3 ? 3 : tick < 5 ? 4 : tick < 8 ? 5 : 6);
      }
    }
    assert.ok(landing > 0);
    assert.equal(approach, 4);
    assert.ok(flight > (ko ? 10 : 24));
  }
});

test('A mirror Body Toss holds the tuck during the carry and lands once, including a finishing throw', () => {
  const empty = createEmptyInput();
  for (const ko of [false, true]) {
    const state = createMatchState('lorena', 'lorena', 'medium');
    state.phase = 'FIGHTING';
    const [thrower, target] = state.fighters;
    Object.assign(thrower, { state: 'IDLE', animId: 'idle', x: 400 });
    Object.assign(target, { state: 'IDLE', animId: 'idle', x: 470 });
    if (ko) target.health = 1;
    let carried = false;
    let impacts = 0;
    for (let t = 0; t < 55; t++) {
      stepMatch(state, t ? empty : { ...empty, a1M: true, right: true }, empty);
      if (target.bodyToss && target.stateFrame < target.bodyToss.releaseTick) {
        assert.equal(target.animFrame, 0);
        carried = true;
      }
      if (state.audioEvents.includes('land')) {
        impacts++;
        assert.equal(target.y, GROUND_Y);
        assert.equal(target.animFrame, 3);
        assert.equal(target.bodyToss, undefined);
      }
    }
    assert.ok(carried);
    assert.equal(impacts, 1);
    assert.equal(state.lastRoundOutcome?.kind, ko ? 'KO' : undefined);
  }
});

test('A high match-winning launch cannot freeze above the floor when the winner close-up starts', () => {
  const empty = createEmptyInput();
  const { state, lorena } = makeFixture('soy', 'lorena');
  state.p1Rounds = 1;
  Object.assign(lorena, {
    state: 'KNOCKDOWN', animId: 'knockdown', health: 0, y: GROUND_Y - 360, vy: -12,
  });
  let impacts = 0;
  for (let t = 0; t < 100; t++) {
    stepMatch(state, empty, empty);
    if (state.audioEvents.includes('land')) impacts++;
    if (lorena.y < GROUND_Y) assert.equal(state.phase, 'ROUND_END');
  }
  assert.equal(impacts, 1);
  assert.equal(state.phase, 'MATCH_OVER');
  assert.equal(lorena.animFrame, 6);
  assert.equal(lorena.y, GROUND_Y);
});

test('Lorena uses the extended KO launch on a heavy finish', () => {
  const empty = createEmptyInput();

  const { state, attacker, lorena } = makeFixture('damian', 'lorena', 72);
  lorena.health = 5;
  stepMatch(state, { ...empty, a1H: true }, empty);

  const seen = new Set<number>();
  for (let t = 0; t < 80; t++) {
    stepMatch(state, empty, empty);
    if (String(state.phase) === 'ROUND_END' && String(lorena.state) === 'KNOCKDOWN') {
      assert.equal(String(lorena.animId), 'knockdown');
      seen.add(lorena.animFrame);
    }
    if (String(attacker.state) === 'VICTORY' && seen.size === 6) break;
  }

  assert.equal(String(state.phase), 'ROUND_END');
  assert.equal(state.lastRoundOutcome?.kind, 'KO');
  assert.deepEqual([...seen], [1, 2, 3, 4, 5, 6]);
});

test('Lorena plants her feet on time over and holds the bowed head through a loss or draw', () => {
  const empty = createEmptyInput();
  for (const dir of [-1, 1] as const) for (const draw of [false, true]) {
    const { state, lorena } = makeFixture('damian', 'lorena', -dir * 220);
    state.roundNumber = 4;
    state.p1Rounds = state.p2Rounds = 1;
    if (!draw) lorena.health = 1;
    state.timerSeconds = 1;
    state.timerSubFrame = 59;
    stepMatch(state, empty, { ...empty, left: dir < 0, right: dir > 0 });
    assert.equal(state.lastRoundOutcome?.kind, draw ? 'TIME_DRAW' : 'TIME_OVER');
    const x = lorena.x;
    for (let t = 0; t < ROUND_END_FRAMES + 60; t++) {
      assert.equal(lorena.state, 'DEFEAT');
      assert.equal(lorena.animId, 'defeat');
      assert.equal(lorena.animFrame, t < 5 ? 0 : t < 13 ? 1 : t < 20 ? 2 : 3);
      assert.equal(lorena.facing, dir);
      assert.equal(lorena.x, x);
      assert.equal(lorena.y, GROUND_Y);
      assert.equal(lorena.vx, 0);
      stepMatch(state, empty, empty);
    }
    assert.equal(state.phase, 'MATCH_OVER');
  }
});

test('An airborne timeout finishes the jump and landing before the standing reaction', () => {
  const empty = createEmptyInput();
  for (const dir of [-1, 1] as const) {
    const { state, lorena } = makeFixture('damian', 'lorena', -dir * 320);
    lorena.health = 1;
    state.timerSeconds = 1;
    state.timerSubFrame = 59;
    stepMatch(state, empty, { ...empty, up: true, left: dir < 0, right: dir > 0 });
    assert.ok(lorena.y < GROUND_Y);
    for (let t = 0; t < 60 && lorena.y < GROUND_Y; t++) {
      assert.equal(lorena.animId, 'neutralJump');
      stepMatch(state, empty, empty);
    }
    const x = lorena.x;
    for (let t = 0; t < 10; t++) {
      assert.equal(lorena.y, GROUND_Y);
      assert.equal(lorena.x, x);
      assert.equal(lorena.animId, t < 5 ? 'jumpLand' : 'defeat');
      assert.equal(lorena.animFrame, t < 5 ? t : 0);
      stepMatch(state, empty, empty);
    }
  }
});
