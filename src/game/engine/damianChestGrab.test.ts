import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { CHARACTERS } from '../characters';
import { CHEST_GRAB, chestHold, chestPose } from '../damianThrows';
import type { CharacterId } from '../types';
import { frameAtTick } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s Chest Grab plays a kneeling grip and press on the Dockside Slam pivot', () => {
  const meta = animationFor('damian', 'chestGrab');
  const slam = animationFor('damian', 'special2');
  const png = readFileSync('public/assets/animations/damian/chest-grab.png');
  assert.equal(meta.frameCount, 2);
  assert.equal(meta.loop, false);
  assert.deepEqual([0, 7, 8, 19].map(t => frameAtTick(meta, t)), [0, 0, 1, 1]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], slam[key]);
  }
});

const empty = createEmptyInput();
const roster = ['soy', 'damian', 'lorena', 'dylan'] as const;
const faces = [1, -1] as const;

function match(face: 1 | -1 = 1, distance = 78, id: CharacterId = 'soy', slot = 0) {
  const state = slot ? createMatchState(id, 'damian', 'hard') : createMatchState('damian', id, 'hard');
  state.phase = 'FIGHTING';
  const a = state.fighters[slot];
  const b = state.fighters[1 - slot];
  Object.assign(a, { x: 480, state: 'IDLE', animId: 'idle', facing: face });
  Object.assign(b, { x: 480 + face * distance, state: 'IDLE', animId: 'idle', facing: -face });
  const forward = { ...empty, left: face < 0, right: face > 0 };
  const back = { ...empty, left: face > 0, right: face < 0 };
  const grab = { ...back, a1M: true };
  function step(attack = empty, defense = empty) {
    if (slot) stepMatch(state, defense, attack);
    else stepMatch(state, attack, defense);
  }
  return { state, a, b, forward, back, grab, step };
}

test('Only standing back + K up close grabs. Range, direction and motions keep the other attacks', () => {
  for (const face of faces) {
    const { forward, back, grab } = match(face);
    for (const [distance, input, anim] of [
      [84, grab, 'chestGrab'],
      [85, grab, 'attack1M'],
      [78, { ...empty, a1M: true }, 'attack1M'],
      [78, { ...forward, a1M: true }, 'faceGrab'],
      [78, { ...grab, down: true }, 'crouchAttack1M'],
      [78, { ...back, a1L: true }, 'attack1L'],
      [78, { ...back, a1H: true }, 'suplex'],
      [78, { ...back, a2M: true }, 'attack2M'],
    ] as const) {
      const { a, step } = match(face, distance);
      step(input);
      assert.equal(a.animId, anim);
    }
    // The half-circle also ends on back + punch.
    const down = { ...empty, down: true };
    const driver = match(face);
    for (const input of [forward, { ...forward, down: true }, down, { ...back, down: true }, grab]) driver.step(input);
    assert.equal(driver.a.animId, 'special3');
    const walk = match(face, 74);
    walk.step(back);
    walk.step(grab);
    assert.equal(walk.a.animId, 'chestGrab');
  }
});

test('Every catch tick deals 110 once, presses the chest and drops the opponent close in front', () => {
  // The reviewed timing.
  assert.deepEqual(CHEST_GRAB, { press: 10, topple: 19, impact: 22, crouch: 26, end: 34 });
  for (const id of roster) for (const face of faces) for (const slot of [0, 1]) for (const caught of [3, 4, 5]) {
    const { state, a, b, grab, step } = match(face, 78, id, slot);
    const sounds: [string, number][] = [];
    for (let t = 0; t <= 75; t++) {
      step(t ? empty : grab);
      if (!t && caught > 3) b.invulnFrames = caught;
      const tick = t < caught ? t : Math.max(caught, t - 6);
      assert.equal(b.health, b.maxHealth - (tick < caught ? 0 : 110));
      assert.equal(!!b.bodyToss, tick >= caught && tick < 22);
      if (t === caught) assert.equal(state.hitstopFrames, 6);
      if (tick < 26) {
        assert.equal(a.animId, 'chestGrab');
        assert.equal(a.animFrame, tick < 10 ? 0 : 1);
      } else assert.equal(a.animId, tick < 34 ? 'crouchIdle' : tick < 37 ? 'crouchUp' : 'idle');
      if (tick < 34) assert.equal(a.stateFrame, tick);
      assert.equal(a.state, tick < 34 ? 'ATTACK' : 'IDLE');
      assert.equal(a.facing, face);
      assert.equal(a.y, GROUND_Y);
      assert.ok((b.x - a.x) * face > 0);
      if (tick >= caught) assert.equal(b.state, tick < 44 ? 'KNOCKDOWN' : tick < 59 ? 'WAKEUP' : 'IDLE');
      if (tick >= 22) assert.equal(b.y, GROUND_Y);
      for (const sound of ['hitLight', 'land'] as const) if (state.audioEvents.includes(sound)) sounds.push([sound, tick]);
    }
    assert.deepEqual(sounds, [['hitLight', 10], ['land', 22]]);
    assert.ok(Math.abs((b.x - a.x) * face - 92) < 1e-9);
    assert.equal(a.moveHitCount, 1);
  }
});

test('The painted hands meet each collar, then each chest, and the drop falls in one sweep', () => {
  const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
  // Fingers at (290, 135) and palm at (345, 180) in the 2× cells, relative to the pivot at (192, 416).
  const hands = { grip: [98 * scale, 281 * scale], press: [153 * scale, 236 * scale] };
  // Collar and chest in the recoil drawings: distance behind the pivot and height, in world units.
  const body = {
    soy: { grip: [54, 181], press: [59, 168] },
    damian: { grip: [34, 200], press: [27, 162] },
    lorena: { grip: [37, 149], press: [39, 130] },
    dylan: { grip: [10, 137], press: [24, 115] },
  };
  for (const id of roster) {
    for (const phase of ['grip', 'press'] as const) {
      const hold = chestHold[id][phase];
      assert.ok(Math.abs(hold.gap + body[id][phase][0] - hands[phase][0] - 11) < 9, `${id} ${phase}`);
      assert.ok(Math.abs(hold.lift + body[id][phase][1] - hands[phase][1]) < 18, `${id} ${phase}`);
      assert.ok(animationFor(id, 'closeHeadHit').frameCount > hold.frame);
    }
    const { a, b, grab, step } = match(1, 78, id);
    for (let t = 0; t <= 60; t++) {
      step(t ? empty : grab);
      const tick = a.stateFrame;
      if (!b.bodyToss || tick < 8 || tick === 10 || tick >= 19) continue;
      const hold = chestHold[id][tick < 10 ? 'grip' : 'press'];
      assert.ok(Math.abs(b.x - a.x - hold.gap) < 1e-9);
      assert.equal(b.y, GROUND_Y - Math.max(1, hold.lift));
    }
  }
  for (const tick of [20, 21]) {
    const last = chestPose(tick - 1), pose = chestPose(tick);
    assert.ok(pose.x > last.x && pose.height < last.height && pose.degrees < last.degrees);
  }
});

test('The throw fits at either wall without swapping sides', () => {
  for (const id of roster) for (const face of faces) for (const cornered of ['damian', 'opponent']) {
    for (let distance = 74; distance < 85; distance += 2) {
      const { a, b, grab, step } = match(face, distance, id);
      if (cornered === 'opponent') {
        b.x = face > 0 ? ARENA_RIGHT : ARENA_LEFT;
        a.x = b.x - face * distance;
      } else {
        a.x = face > 0 ? ARENA_LEFT : ARENA_RIGHT;
        b.x = a.x + face * distance;
      }
      let [ax, bx] = [a.x, b.x];
      for (let t = 0; t <= 60; t++) {
        step(t ? empty : grab);
        for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
        assert.ok(Math.abs(a.x - ax) < 42 && Math.abs(b.x - bx) < 42, `${a.x - ax} ${b.x - bx} on ${a.stateFrame}`);
        [ax, bx] = [a.x, b.x];
        assert.ok((b.x - a.x) * face > 0);
      }
      assert.ok(Math.abs((b.x - a.x) * face - 92) < 1e-9);
      if (cornered === 'opponent') assert.ok(Math.abs(b.x - (face > 0 ? ARENA_RIGHT : ARENA_LEFT)) > 40);
      assert.equal(b.health, b.maxHealth - 110);
    }
  }
});

test('Guard loses to the throw. Jumps, backsteps out of range, stun and wakeup do not', () => {
  for (const face of faces) {
    for (const down of [false, true]) {
      const { b, forward, grab, step } = match(face, 70);
      for (let t = 0; t <= 3; t++) step(t ? empty : grab, { ...forward, down });
      assert.equal(b.health, b.maxHealth - 110);
    }
    for (const escape of ['jump', 'walk', 'HITSTUN', 'BLOCK_STAND', 'WAKEUP', 'invulnerable']) {
      const { a, b, forward, grab, step } = match(face, escape === 'walk' ? 83 : 78);
      for (let t = 0; t <= 26; t++) {
        step(grab, escape === 'jump' && t === 2 ? { ...empty, up: true } : escape === 'walk' && t ? forward : empty);
        if (!t && escape === escape.toUpperCase()) Object.assign(b, { state: escape, stunFrames: 20 });
        if (!t && escape === 'invulnerable') b.invulnFrames = 10;
        assert.equal(b.health, b.maxHealth, escape);
        assert.equal(b.bodyToss, undefined);
        assert.equal(a.state === 'ATTACK', t < 26);
        assert.equal(a.animId === 'chestGrab', t < 6);
      }
    }
  }
});

test('Damian can move, guard or crouch as soon as the kneel ends', () => {
  for (const input of ['walk', 'crouch', 'jump'] as const) {
    const { a, forward, grab, step } = match();
    const held = input === 'walk' ? forward : { ...empty, down: input === 'crouch', up: input === 'jump' };
    for (let t = 0; t <= CHEST_GRAB.end + 6; t++) step(t ? t > 32 ? held : empty : grab);
    assert.notEqual(a.state, 'ATTACK');
    if (input === 'walk') assert.equal(a.state, 'WALK_FWD');
    if (input === 'crouch') assert.ok(a.state.startsWith('CROUCH'));
  }
});

test('A held button throws once, and two Damians reaching together resolve to a single throw', () => {
  const held = match();
  for (let t = 0; t < 200; t++) held.step(held.grab);
  assert.equal(held.b.health, held.b.maxHealth - 110);
  const { a, b, grab, forward, step } = match(1, 78, 'damian');
  for (let t = 0; t <= 140; t++) step(t ? empty : grab, t ? empty : { ...forward, a1M: true });
  assert.equal(a.maxHealth - a.health + b.maxHealth - b.health, 110);
  assert.deepEqual([a.state, b.state], ['IDLE', 'IDLE']);
});

test('A projectile breaks the throw at any height and both fighters recover', () => {
  for (const id of ['soy', 'lorena'] as const) for (const face of faces) for (const at of [10, 15, 24, 26, 30, 37]) {
    const { state, a, b, grab, step } = match(face, 78, id);
    for (let t = 0; t <= 160; t++) {
      if (t === at) {
        state.projectiles.push({
          id: state.nextEntityId++, ownerSlot: b.slot, x: a.x + 4 * face, y: a.y - 80, vx: -4 * face, radius: 16,
          damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8, color: '#fff', coreColor: '#fff', framesLeft: 5,
        });
      }
      step(t ? empty : grab);
      if (t === at) assert.equal(a.currentMove, null);
      for (const f of [a, b]) assert.ok(f.x >= ARENA_LEFT && f.x <= ARENA_RIGHT && f.y <= GROUND_Y);
    }
    assert.equal(a.health, a.maxHealth - 60);
    assert.equal(b.health, b.maxHealth - 110);
    assert.equal(b.bodyToss, undefined);
    assert.deepEqual([a.state, b.state, a.y, b.y], ['IDLE', 'IDLE', GROUND_Y, GROUND_Y]);
  }
});

test('After a finishing Chest Grab Damian rises from his knee before he celebrates', () => {
  for (const id of roster) for (const face of faces) for (const slot of [0, 1] as const) for (const wins of [0, 1]) {
    for (const wall of [false, true]) {
      const { state, a, b, grab, step } = match(face, 78, id, slot);
      if (wall) {
        b.x = face > 0 ? ARENA_RIGHT : ARENA_LEFT;
        a.x = b.x - face * 78;
      }
      if (slot) state.p2Rounds = wins;
      else state.p1Rounds = wins;
      b.health = 110;
      let landings = 0;
      for (let t = 0; t < 400 && !['INTRO', 'MATCH_OVER'].includes(state.phase); t++) {
        step(t ? empty : grab);
        if (t < 3 || !state.lastRoundOutcome) continue;
        assert.deepEqual(state.lastRoundOutcome, { kind: 'KO', winner: slot });
        // The KO freezes for 14 ticks in place of the usual six.
        const tick = Math.max(3, t - 14);
        if (state.audioEvents.includes('land')) landings++;
        assert.equal(a.state, tick < CHEST_GRAB.end ? 'ATTACK' : 'VICTORY');
        assert.equal(!!b.bodyToss, tick < CHEST_GRAB.impact);
        assert.equal(b.state, 'KNOCKDOWN');
        for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
        assert.ok((b.x - a.x) * face > 0);
      }
      assert.equal(landings, 1);
      assert.equal(state.phase, wins ? 'MATCH_OVER' : 'INTRO');
      assert.equal(a.currentMove, null);
    }
  }
});

test('Time running out mid-throw lands both fighters for either result', () => {
  for (const id of roster) for (const at of [10, 18, 26, 36]) for (const ahead of [true, false]) {
    const { state, a, b, grab, step } = match(1, 78, id);
    if (!ahead) a.health = 100;
    for (let t = 0; t < 400 && state.phase !== 'INTRO'; t++) {
      if (t === at) Object.assign(state, { timerSeconds: 1, timerSubFrame: 59 });
      step(t ? empty : grab);
      if (t < at || !state.lastRoundOutcome) continue;
      assert.deepEqual(state.lastRoundOutcome, { kind: 'TIME_OVER', winner: ahead ? 0 : 1 });
      assert.deepEqual([a.state, b.state], ahead ? ['VICTORY', 'DEFEAT'] : ['DEFEAT', 'VICTORY']);
      assert.equal(b.bodyToss, undefined);
      if (t > at + 60) assert.deepEqual([a.y, b.y], [GROUND_Y, GROUND_Y]);
    }
    assert.equal(state.phase, 'INTRO');
  }
});

test('CPU Damian mixes the Chest Grab into its close throws, and leaves the corner with the suplex alone', () => {
  for (const face of faces) for (const corner of [false, true]) {
    const picks: Record<string, number> = {};
    for (let seed = 1; seed <= 200; seed++) {
      const { state, a, b, forward, step } = match(face, 78);
      if (corner) {
        a.x = face > 0 ? ARENA_LEFT : ARENA_RIGHT;
        b.x = a.x + face * 78;
      }
      const cpu = new CpuController(0);
      cpu.reset(seed * 7919); // Neighboring seeds make the same choices.
      for (let t = 0; t < 24 && !a.currentMove?.isCommandGrab; t++) {
        step(cpu.sampleInput(state), { ...forward, down: true });
      }
      if (a.currentMove?.isCommandGrab) picks[a.animId] = (picks[a.animId] ?? 0) + 1;
    }
    assert.ok(picks.suplex > 0);
    assert.equal(!!picks.chestGrab, !corner);
    assert.equal(!!picks.biteGrab, !corner);
    assert.ok((picks.chestGrab ?? 0) + picks.suplex + (picks.biteGrab ?? 0) < 100, JSON.stringify(picks));
  }
});
