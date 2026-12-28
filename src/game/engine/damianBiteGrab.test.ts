import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import type { CharacterId } from '../types';
import { frameAtTick } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s Bite Grab shares the Dockside Slam pivot and plays reach, open jaw, bite once', () => {
  const meta = animationFor('damian', 'biteGrab');
  const slam = animationFor('damian', 'special2');
  const png = readFileSync('public/assets/animations/damian/bite-grab.png');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.deepEqual([0, 9, 10, 17, 18, 27].map(t => frameAtTick(meta, t)), [0, 0, 1, 1, 2, 2]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], slam[key]);
  }
});

const empty = createEmptyInput();
const roster = ['soy', 'damian', 'lorena', 'dylan'] as const;
const faces = [1, -1] as const;
const bites = [18, 36, 54];

function match(face: 1 | -1 = 1, distance = 78, id: CharacterId = 'soy', slot = 0) {
  const state = slot ? createMatchState(id, 'damian', 'hard') : createMatchState('damian', id, 'hard');
  state.phase = 'FIGHTING';
  const a = state.fighters[slot];
  const b = state.fighters[1 - slot];
  Object.assign(a, { x: 480, state: 'IDLE', animId: 'idle', facing: face });
  Object.assign(b, { x: 480 + face * distance, state: 'IDLE', animId: 'idle', facing: -face });
  const forward = { ...empty, left: face < 0, right: face > 0 };
  const back = { ...empty, left: face > 0, right: face < 0 };
  const grab = { ...forward, a1H: true };
  function step(attack = empty, defense = empty) {
    if (slot) stepMatch(state, defense, attack);
    else stepMatch(state, attack, defense);
  }
  function projectile() {
    state.projectiles.push({
      id: state.nextEntityId++, ownerSlot: b.slot, x: a.x + 4 * face, y: a.y - 80, vx: -4 * face, radius: 16,
      damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8, color: '#fff', coreColor: '#fff', framesLeft: 5,
    });
  }
  return { state, a, b, forward, back, grab, step, projectile };
}

test('Only standing toward + L up close bites. Range, direction and motions keep the other attacks', () => {
  for (const face of faces) {
    const { forward, back, grab } = match(face);
    for (const [distance, input, anim] of [
      [84, grab, 'biteGrab'],
      [85, grab, 'attack1H'],
      [78, { ...empty, a1H: true }, 'attack1H'],
      [78, { ...back, a1H: true }, 'suplex'],
      [78, { ...grab, down: true }, 'crouchAttack1H'],
      [78, { ...forward, a1M: true }, 'faceGrab'],
      [78, { ...forward, a1L: true }, 'forwardAttack1L'],
    ] as const) {
      const { a, step } = match(face, distance);
      step(input);
      assert.equal(a.animId, anim);
    }
    const down = { ...empty, down: true };
    const barge = match(face);
    for (const input of [down, { ...forward, down: true }, grab]) barge.step(input);
    assert.equal(barge.a.animId, 'special1');
    const driver = match(face);
    for (const input of [forward, { ...forward, down: true }, down, { ...back, down: true }, { ...back, a1H: true }]) {
      driver.step(input);
    }
    assert.equal(driver.a.animId, 'special3');
    const walk = match(face, 110);
    let t = 0;
    while (Math.abs(walk.b.x - walk.a.x) >= 84 && t++ < 30) walk.step(forward);
    walk.step(grab);
    assert.equal(walk.a.animId, 'biteGrab');
  }
});

test('Every catch tick deals 120 once, bites three times on schedule and frees the opponent first', () => {
  for (const id of roster) for (const face of faces) for (const slot of [0, 1]) for (const caught of [3, 4, 5]) {
    const { state, a, b, grab, step } = match(face, 78, id, slot);
    const start = a.x;
    const snaps: number[] = [];
    for (let t = 0; t <= 81; t++) {
      step(t ? empty : grab);
      if (!t && caught > 3) b.invulnFrames = caught;
      const tick = t < caught ? t : Math.max(caught, t - 5);
      assert.equal(b.health, b.maxHealth - (tick < caught ? 0 : 120));
      assert.equal(!!b.bodyToss, tick >= caught && tick < 64);
      assert.ok(Math.abs(a.x - start) < 1e-9);
      assert.equal(b.y, GROUND_Y);
      if (t === caught) assert.equal(state.hitstopFrames, 5);
      assert.equal(state.audioEvents.includes('grab'), t === caught);
      assert.ok(!state.audioEvents.includes('hitHeavy') && !state.audioEvents.includes('hitLight'));
      if (tick < 76) assert.equal(a.stateFrame, tick);
      if (tick < 64) {
        assert.equal(a.animFrame, tick < 10 ? 0 : (tick - 10) % 18 < 8 ? 1 : 2);
        assert.equal(a.animId, 'biteGrab');
      }
      if (state.audioEvents.includes('bite')) snaps.push(tick);
      if (tick >= caught) assert.equal(b.state, tick < 70 ? 'HITSTUN' : 'IDLE');
      assert.equal(a.state, tick < 76 ? 'ATTACK' : 'IDLE');
    }
    assert.deepEqual(snaps, bites);
    assert.ok(Math.abs((b.x - a.x) * face - 112) < 1e-9);
    assert.equal(a.moveHitCount, 1);
  }
});

test('Each bite closes ten pixels on a standing opponent, including one caught crouching', () => {
  const open = { soy: 84, damian: 92, lorena: 84, dylan: 100 };
  for (const id of roster) for (const face of faces) for (const crouch of [false, true]) {
    const { a, b, grab, step } = match(face, 78, id);
    const hold = { ...empty, down: crouch };
    for (let i = 0; i < 8; i++) step(empty, hold);
    for (let t = 0; t <= 64; t++) {
      step(t ? empty : grab, hold);
      const tick = t < 3 ? t : Math.max(3, t - 5);
      if (tick < 3) continue;
      assert.equal(b.animId, 'hitstun');
      assert.equal(b.facing, -face);
      if (tick < 10) continue;
      const gap = open[id] - ((tick - 10) % 18 < 8 ? 0 : 10);
      assert.ok(Math.abs((b.x - a.x) * face - gap) < 1e-9);
    }
  }
});

test('The hold fits against either wall from any catch distance without swapping sides', () => {
  for (const id of roster) for (const face of faces) for (const cornered of ['damian', 'opponent']) {
    // Two Damians stand no closer than 74 pixels.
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
      for (let t = 0; t <= 90; t++) {
        step(t ? empty : grab);
        for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
        assert.ok((b.x - a.x) * face > 0);
        assert.ok(Math.abs(a.x - ax) <= 20.001 && Math.abs(b.x - bx) <= 20.001);
        [ax, bx] = [a.x, b.x];
      }
      // Damian steps back when the wall leaves no room for the opponent.
      assert.ok(Math.abs((b.x - a.x) * face - 112) < 1e-9);
      assert.equal(b.health, b.maxHealth - 120);
    }
  }
});

test('Guard and armor lose to the grab. Jumps, backsteps out of range, stun and wakeup do not', () => {
  for (const face of faces) {
    for (const guard of ['stand', 'crouch', 'armor']) {
      const { a, b, back, forward, grab, step } = match(face, 70, guard === 'armor' ? 'damian' : 'soy');
      if (guard === 'armor') {
        for (const input of [{ ...empty, down: true }, { ...back, down: true }, { ...back, a1H: true }]) step(empty, input);
        assert.ok(b.currentMove?.armorFrames);
        a.x = b.x - 78 * face;
      }
      // The opponent guards by holding away, which is Damian's forward.
      const hold = guard === 'armor' ? empty : { ...forward, down: guard === 'crouch' };
      for (let t = 0; t <= 3; t++) step(t ? empty : grab, hold);
      assert.equal(b.health, b.maxHealth - 120, guard);
      assert.ok(b.bodyToss?.standing);
    }
    for (const escape of ['jump', 'walk', 'HITSTUN', 'BLOCK_STAND', 'WAKEUP', 'invulnerable']) {
      const { a, b, forward, grab, step } = match(face, escape === 'walk' ? 83 : 78);
      for (let t = 0; t <= 26; t++) {
        step(grab,
          escape === 'jump' && t === 2 ? { ...empty, up: true } : escape === 'walk' && t ? forward : empty);
        if (!t && escape === escape.toUpperCase()) Object.assign(b, { state: escape, stunFrames: 20 });
        if (!t && escape === 'invulnerable') b.invulnFrames = 10;
        assert.equal(b.health, b.maxHealth, escape);
        assert.equal(b.bodyToss, undefined);
        // A miss drops the reach but stays punishable until tick 26, even with L held.
        assert.equal(a.state === 'ATTACK', t < 26);
        assert.equal(a.animId === 'biteGrab', t < 6);
      }
    }
  }
});

test('Holding or mashing toward + L cannot repeat the grab after the release', () => {
  for (const face of faces) {
    const held = match(face);
    let catches = 0;
    for (let t = 0; t < 300; t++) {
      const { health } = held.b;
      held.step(held.grab);
      if (held.b.health < health) catches++;
    }
    assert.equal(catches, 1);
    // At release the opponent is out of reach, so more presses give the regular heavy punch.
    const mash = match(face);
    let grabs = 0;
    let previous = '';
    for (let t = 0; t < 130; t++) {
      mash.step({ ...mash.forward, a1H: t % 2 === 0 });
      if (mash.a.animId === 'biteGrab' && previous !== 'biteGrab') grabs++;
      previous = mash.a.animId;
    }
    assert.equal(grabs, 1);
    assert.equal(mash.a.animId, 'attack1H');
  }
});

test('Two Damians reaching together resolve to a single hold', () => {
  const { a, b, grab, back, step } = match(1, 78, 'damian');
  for (let t = 0; t <= 90; t++) step(t ? empty : grab, t ? empty : { ...back, a1H: true });
  assert.equal(a.maxHealth - a.health + b.maxHealth - b.health, 120);
  for (const f of [a, b]) {
    assert.equal(f.state, 'IDLE');
    assert.equal(f.bodyToss, undefined);
  }
});

test('A projectile breaks the grip at any point and stops the remaining bites', () => {
  for (const face of faces) for (const at of [9, 20, 40, 62, 66]) {
    const { state, a, b, grab, step, projectile } = match(face);
    let snaps = 0;
    for (let t = 0; t <= 120; t++) {
      if (t === at) projectile();
      step(t ? empty : grab);
      if (t > at && state.audioEvents.includes('bite')) snaps++;
      if (t !== at) continue;
      assert.equal(a.state, 'HITSTUN');
      assert.equal(a.currentMove, null);
      assert.equal(b.bodyToss, undefined);
      assert.ok(b.stunFrames <= 4);
    }
    assert.equal(snaps, 0);
    assert.equal(a.health, a.maxHealth - 60);
    assert.equal(b.health, b.maxHealth - 120);
    assert.deepEqual([a.state, b.state], ['IDLE', 'IDLE']);
  }
  const { state, a, b, grab, step, projectile } = match();
  a.health = 60;
  for (let t = 0; t <= 30; t++) {
    if (t === 30) projectile();
    step(t ? empty : grab);
  }
  assert.deepEqual(state.lastRoundOutcome, { kind: 'KO', winner: 1 });
  assert.equal(b.state, 'VICTORY');
  assert.equal(b.bodyToss, undefined);
});

test('A finishing grab plays all three bites before the fall, victory and next round', () => {
  for (const id of roster) for (const face of faces) for (const wins of [0, 1]) for (const wall of [false, true]) {
    const { state, a, b, grab, step } = match(face, 78, id);
    if (wall) {
      b.x = face > 0 ? ARENA_RIGHT : ARENA_LEFT;
      a.x = b.x - face * 78;
    }
    state.p1Rounds = wins;
    b.health = 120;
    const snaps: number[] = [];
    let t = 0;
    for (; t < 400 && state.phase !== 'INTRO' && state.phase !== 'MATCH_OVER'; t++) {
      step(t ? empty : grab);
      if (t < 3 || !state.lastRoundOutcome) continue; // Cleared for the next round.
      assert.deepEqual(state.lastRoundOutcome, { kind: 'KO', winner: 0 });
      assert.equal(b.health, 0);
      if (state.audioEvents.includes('bite')) snaps.push(a.stateFrame);
      // The KO freezes for 14 ticks in place of the usual five.
      assert.equal(a.state, t < 78 ? 'ATTACK' : 'VICTORY');
      assert.equal(b.state, t < 78 ? 'HITSTUN' : 'KNOCKDOWN');
      assert.equal(!!b.bodyToss, t < 78);
      assert.ok(b.x >= ARENA_LEFT - 1e-9 && b.x <= ARENA_RIGHT + 1e-9);
    }
    assert.deepEqual(snaps, bites);
    assert.equal(state.phase, wins ? 'MATCH_OVER' : 'INTRO');
    assert.equal(b.y, GROUND_Y);
    assert.equal(a.currentMove, null);
  }
});

test('Time running out mid-hold separates the pair for either result', () => {
  for (const at of [12, 25, 62]) for (const ahead of [true, false]) {
    const { state, a, b, grab, step } = match(1, 78, 'lorena');
    if (!ahead) a.health = 100;
    let snaps = 0;
    for (let t = 0; t < 400 && state.phase !== 'INTRO'; t++) {
      if (t === at) Object.assign(state, { timerSeconds: 1, timerSubFrame: 59 });
      step(t ? empty : grab);
      if (t < at || !state.lastRoundOutcome) continue;
      if (t > at && state.audioEvents.includes('bite')) snaps++;
      assert.deepEqual(state.lastRoundOutcome, { kind: 'TIME_OVER', winner: ahead ? 0 : 1 });
      assert.deepEqual([a.state, b.state], ahead ? ['VICTORY', 'DEFEAT'] : ['DEFEAT', 'VICTORY']);
      assert.equal(b.bodyToss, undefined);
      assert.equal(a.currentMove, null);
    }
    assert.equal(snaps, 0);
    assert.equal(state.phase, 'INTRO');
  }
});

test('CPU Damian grabs a guarding opponent up close on either side and in both player slots', () => {
  for (const face of faces) for (const slot of [0, 1] as const) {
    let grabs = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const { state, a, b, forward, step } = match(face, 78, 'soy', slot);
      const cpu = new CpuController(slot);
      cpu.reset(seed * 7919); // Neighboring seeds make the same choices.
      for (let t = 0; t < 24 && a.animId !== 'biteGrab'; t++) step(cpu.sampleInput(state), { ...forward, down: true });
      if (a.animId !== 'biteGrab') continue;
      grabs++;
      for (let t = 0; t < 3; t++) step(cpu.sampleInput(state), { ...forward, down: true });
      assert.equal(b.health, b.maxHealth - 120);
    }
    // An occasional choice, so the CPU keeps mixing in its strikes and motion throws.
    assert.ok(grabs > 0 && grabs < 100, `${grabs} of 200`);
  }
});
