import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { CHARACTERS } from '../characters';
import { ATOMIC_DROP, atomicDropHeight, atomicDropPose } from '../damianThrows';
import type { CharacterId, MoveButton } from '../types';
import { createMatchCamera, stepMatchCamera } from './camera';
import { frameAtTick } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s Atomic Drop plays all twelve poses once on the Spinning Piledriver pivot', () => {
  const meta = animationFor('damian', 'atomicDrop');
  const piledriver = animationFor('damian', 'special3');
  const png = readFileSync('public/assets/animations/damian/atomic-drop.png');
  assert.equal(meta.frameCount, 12);
  assert.equal(meta.loop, false);
  const starts = [0, 6, 11, 15, 21, 26, 31, 35, 39, 43, 49, 53];
  for (const [i, tick] of starts.entries()) {
    assert.equal(frameAtTick(meta, tick), i);
    assert.equal(frameAtTick(meta, (starts[i + 1] ?? 58) - 1), i);
  }
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], piledriver[key]);
  }
});

const empty = createEmptyInput();
const roster = ['soy', 'damian', 'lorena', 'dylan'] as const;
const faces = [1, -1] as const;
const halfCircle = [4, 1, 2, 3, 6];

function match(face: 1 | -1 = 1, distance = 84, id: CharacterId = 'soy', slot = 0) {
  const state = slot ? createMatchState(id, 'damian', 'hard') : createMatchState('damian', id, 'hard');
  state.phase = 'FIGHTING';
  const a = state.fighters[slot];
  const b = state.fighters[1 - slot];
  Object.assign(a, { x: 480, state: 'IDLE', animId: 'idle', facing: face });
  Object.assign(b, { x: 480 + face * distance, state: 'IDLE', animId: 'idle', facing: -face });
  const forward = { ...empty, left: face < 0, right: face > 0 };
  function step(attack = empty, defense = empty) {
    if (slot) stepMatch(state, defense, attack);
    else stepMatch(state, attack, defense);
  }
  function roll(directions: readonly number[] = halfCircle, button: MoveButton = 'a2M', defense = empty) {
    directions.forEach((d, i) => {
      const side = ([3, 6].includes(d) ? 1 : [1, 4].includes(d) ? -1 : 0) * face;
      step({
        ...empty, down: d <= 3, left: side < 0, right: side > 0, [button]: i === directions.length - 1,
      }, defense);
    });
  }
  /** Place the fighters after the motion, so the walk back does not change the spacing under test. */
  function throwFrom(gap: number) {
    roll();
    b.x = a.x + face * gap;
  }
  return { state, a, b, forward, step, roll, throwFrom };
}

test('A full half-circle forward with U or I throws. Partial and older motions keep the other moves', () => {
  for (const face of faces) {
    for (const [directions, button, anim] of [
      [halfCircle, 'a2L', 'atomicDrop'],
      [halfCircle, 'a2M', 'atomicDrop'],
      [[4, 4, 4, 1, 1, 2, 2, 3, 3, 6, 6], 'a2M', 'atomicDrop'],
      [[...halfCircle, 5], 'a2M', 'atomicDrop'],
      [halfCircle, 'a2H', 'spinningClothesline'],
      [halfCircle, 'a1M', 'special1'],
      [[2, 3, 6], 'a2L', 'spinningLariat'],
      [[2, 3, 6], 'a2M', 'spinningLariat'],
      // Walking back into the roll, or skipping the back diagonal, is still the Lariat.
      [[4, 4, 4, 4, 2, 3, 6], 'a2M', 'spinningLariat'],
      [[4, 5, 2, 3, 6], 'a2M', 'spinningLariat'],
      [[4, 1, ...Array(18).fill(2), 3, 6], 'a2M', 'spinningLariat'],
      // Dockside Slam wins when the stick has already rolled back again.
      [[2, 1, 4], 'a2M', 'special2'],
      [[6, 3, 2, 1, 4], 'a2M', 'special2'],
      [[...halfCircle, 3, 2, 1, 4], 'a2M', 'special2'],
    ] as const) {
      const { a, roll } = match(face, 200);
      roll(directions, button);
      assert.equal(a.animId, anim, `${directions} ${button}`);
    }
    const plain = match(face, 78);
    plain.step({ ...plain.forward, a2M: true });
    assert.equal(plain.a.animId, 'grounder');
  }
});

test('Every catch tick deals 180 once, follows the painted holds and lands both fighters in front', () => {
  // The reviewed timing.
  assert.deepEqual(ATOMIC_DROP, { scoop: 15, lift: 21, launch: 31, dive: 39, impact: 43, rebound: 49, end: 58 });
  const meta = animationFor('damian', 'atomicDrop');
  for (const id of roster) for (const face of faces) for (const slot of [0, 1]) for (const caught of [11, 12, 13, 14]) {
    const { state, a, b, step, throwFrom } = match(face, 84, id, slot);
    throwFrom(84);
    if (caught > 11) b.invulnFrames = caught;
    const start = b.x;
    const lands: number[] = [];
    for (let t = 1; t <= 110; t++) {
      step();
      const tick = t < caught ? t : Math.max(caught, t - 10);
      assert.equal(b.health, b.maxHealth - (tick < caught ? 0 : 180));
      assert.equal(!!b.bodyToss, tick >= caught && tick < 43);
      if (t === caught) assert.equal(state.hitstopFrames, 10);
      if (tick < 58) {
        assert.equal(a.stateFrame, tick);
        assert.equal(a.animId, 'atomicDrop');
        assert.equal(a.animFrame, frameAtTick(meta, tick));
        if (tick >= caught) assert.equal(a.y, GROUND_Y - atomicDropHeight(tick));
      } else {
        assert.equal(a.state, tick < 63 ? 'LAND' : 'IDLE');
        assert.equal(a.y, GROUND_Y);
      }
      assert.equal(a.facing, face);
      assert.ok((b.x - a.x) * face > 0);
      if (tick >= caught) assert.equal(b.state, tick < 75 ? 'KNOCKDOWN' : tick < 90 ? 'WAKEUP' : 'IDLE');
      if (tick >= 43) assert.equal(b.y, GROUND_Y);
      if (state.audioEvents.includes('land')) lands.push(tick);
    }
    assert.deepEqual(lands, [43, 58]);
    assert.ok((b.x - start) * face > 190, `carried ${(b.x - start) * face}`);
    assert.ok(Math.abs((b.x - a.x) * face - 205) < 1e-9);
    assert.equal(a.moveHitCount, 1);
  }
});

test('The belt stays in the painted hands through the lift, leap and dive', () => {
  const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
  // Clasped hands in the 2× cells, relative to the pivot at (256, 480).
  for (const [tick, x, height, tolerance] of [
    [22, 5, 423, 6], [25, 5, 423, 8], [27, 34, 389, 10], [32, 140, 208, 24], [34, 140, 208, 12],
    [36, 179, 253, 42], [42, 179, 41, 24],
  ]) {
    const pose = atomicDropPose(tick);
    const above = pose.height - atomicDropHeight(tick);
    assert.ok(Math.abs(pose.x - x * scale) < 25, `${tick}: ${pose.x}`);
    assert.ok(Math.abs(above - height * scale) < tolerance, `${tick}: ${above}`);
  }
  // One leap and one hop, both back on the floor by the impact and the landing.
  assert.deepEqual([30, 43, 48, 58].map(atomicDropHeight), [0, 0, 0, 0]);
  assert.equal(Math.max(...Array.from({ length: 58 }, (_, t) => atomicDropHeight(t))), 120);
  for (let tick = 32; tick < 43; tick++) {
    assert.ok(atomicDropPose(tick).x > atomicDropPose(tick - 1).x);
    if (tick > 36) assert.ok(atomicDropPose(tick).height < atomicDropPose(tick - 1).height);
  }
});

test('Damian steps up to 30 pixels into the grab and stops against the opponent', () => {
  for (const face of faces) {
    for (const [gap, caught] of [[74, true], [100, true], [114, true], [116, false], [150, false]] as const) {
      const { a, b, step, throwFrom } = match(face);
      throwFrom(gap);
      const start = a.x;
      for (let t = 1; t <= 11; t++) step();
      assert.equal(b.health < b.maxHealth, caught, `${gap}`);
      const travel = (a.x - start) * face;
      assert.ok(Math.abs(travel - Math.min(30, gap - 68)) < 1e-9, `${gap}: ${travel}`);
    }
  }
});

test('The carry fits at either wall and drives a cornered opponent no farther than the corner', () => {
  for (const id of roster) for (const face of faces) for (const cornered of ['damian', 'opponent', 'near']) {
    const { state, a, b, step, roll } = match(face, 84, id);
    roll();
    if (cornered === 'damian') {
      a.x = face > 0 ? ARENA_LEFT : ARENA_RIGHT;
      b.x = a.x + face * 84;
    } else {
      b.x = (face > 0 ? ARENA_RIGHT : ARENA_LEFT) - face * (cornered === 'near' ? 100 : 0);
      a.x = b.x - face * 84;
    }
    const camera = createMatchCamera(state);
    let x = a.x;
    for (let t = 1; t <= 90; t++) {
      step();
      stepMatchCamera(camera, state);
      for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
      assert.ok((b.x - a.x) * face > 0);
      assert.ok(Math.abs(a.x - x) < 70, `${a.x - x} on ${a.stateFrame}`);
      x = a.x;
      if (b.bodyToss && a.stateFrame >= 21) {
        const top = GROUND_Y - atomicDropPose(a.stateFrame).height - 45;
        assert.ok(270 + (top - camera.y) * camera.zoom > 55);
      }
    }
    assert.equal(b.health, b.maxHealth - 180);
    // A small gap at the wall keeps his head in view.
    const gap = Math.abs(b.x - (face > 0 ? ARENA_RIGHT : ARENA_LEFT));
    if (cornered !== 'damian') assert.ok(gap > 30 && gap < 60, `${gap}`);
  }
});

test('Guard loses to the throw. A miss leaves Damian open until tick 43', () => {
  for (const face of faces) {
    for (const down of [false, true]) {
      const { b, forward, step, throwFrom } = match(face);
      throwFrom(80);
      for (let t = 1; t <= 11; t++) step(empty, { ...forward, down });
      assert.equal(b.health, b.maxHealth - 180);
    }
    for (const escape of ['jump', 'range', 'HITSTUN', 'BLOCK_STAND', 'WAKEUP', 'invulnerable']) {
      const { a, b, forward, step, throwFrom } = match(face);
      throwFrom(escape === 'range' ? 160 : 84);
      if (escape === escape.toUpperCase()) Object.assign(b, { state: escape, stunFrames: 40 });
      if (escape === 'invulnerable') b.invulnFrames = 30;
      for (let t = 1; t <= 43; t++) {
        if (escape === 'WAKEUP') b.stateFrame = 0;
        step({ ...forward, a2M: true }, { ...empty, up: escape === 'jump' && t === 7 });
        assert.equal(b.health, b.maxHealth, escape);
        assert.equal(b.bodyToss, undefined);
        assert.equal(a.state === 'ATTACK', t < 43);
        assert.equal(a.animId === 'atomicDrop', t < 15);
        assert.equal(a.y, GROUND_Y);
      }
    }
  }
});

test('A half-circle buffered in a normal’s hitstop cannot cancel the recovery', () => {
  const { state, a, roll, step } = match(1, 80);
  step({ ...empty, a1H: true });
  for (let i = 0; i < 13; i++) step();
  assert.ok(a.moveHasHit && state.hitstopFrames > 0);
  roll();
  assert.equal(a.inputBuffer.special?.moveId, 'atomicDrop');
  while (state.hitstopFrames > 0) step();
  for (let t = 14; t < 38; t++) {
    step();
    assert.equal(a.animId, 'attack1H');
  }
  step();
  assert.equal(a.state, 'IDLE');
});

test('A projectile breaks the throw on the ground, in the leap or in the hop and both recover', () => {
  for (const id of ['soy', 'lorena'] as const) for (const face of faces) for (const at of [24, 34, 44, 50, 56, 62]) {
    const { state, a, b, step, throwFrom } = match(face, 84, id);
    throwFrom(84);
    for (let t = 1; t <= 190; t++) {
      if (t === at) {
        state.projectiles.push({
          id: state.nextEntityId++, ownerSlot: b.slot, x: a.x + 4 * face, y: a.y - 80, vx: -4 * face, radius: 24,
          damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8, color: '#fff', coreColor: '#fff', framesLeft: 5,
        });
      }
      step();
      if (t === at) assert.equal(a.currentMove, null, `${at}`);
      for (const f of [a, b]) assert.ok(f.x >= ARENA_LEFT && f.x <= ARENA_RIGHT && f.y <= GROUND_Y);
    }
    assert.equal(a.health, a.maxHealth - 60);
    assert.equal(b.health, b.maxHealth - 180);
    assert.equal(b.bodyToss, undefined);
    assert.deepEqual([a.state, b.state, a.y, b.y], ['IDLE', 'IDLE', GROUND_Y, GROUND_Y]);
  }
});

test('After a finishing drop Damian rebounds to his feet before he celebrates', () => {
  for (const id of roster) for (const face of faces) for (const slot of [0, 1] as const) for (const wins of [0, 1]) {
    for (const wall of [false, true]) {
      const { state, a, b, step, roll } = match(face, 84, id, slot);
      if (slot) state.p2Rounds = wins;
      else state.p1Rounds = wins;
      b.health = 180;
      roll();
      b.x = wall ? (face > 0 ? ARENA_RIGHT : ARENA_LEFT) : a.x + face * 84;
      a.x = b.x - face * 84;
      for (let t = 1; t < 400 && !['INTRO', 'MATCH_OVER'].includes(state.phase); t++) {
        step();
        if (t < 11 || !state.lastRoundOutcome) continue;
        assert.deepEqual(state.lastRoundOutcome, { kind: 'KO', winner: slot });
        const tick = Math.max(11, t - 14);
        assert.equal(a.state, tick < 58 ? 'ATTACK' : 'VICTORY');
        assert.equal(!!b.bodyToss, tick < 43);
        assert.equal(b.state, 'KNOCKDOWN');
        for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
      }
      assert.deepEqual([a.y, b.y], [GROUND_Y, GROUND_Y]);
      assert.equal(state.phase, wins ? 'MATCH_OVER' : 'INTRO');
      assert.equal(a.currentMove, null);
    }
  }
});

test('Time running out mid-throw lands both fighters for either result', () => {
  for (const id of roster) for (const at of [24, 36, 45, 51, 62]) for (const ahead of [true, false]) {
    const { state, a, b, step, throwFrom } = match(1, 84, id);
    if (!ahead) a.health = 100;
    throwFrom(84);
    for (let t = 1; t < 400 && state.phase !== 'INTRO'; t++) {
      if (t === at) Object.assign(state, { timerSeconds: 1, timerSubFrame: 59 });
      step();
      if (t < at || !state.lastRoundOutcome) continue;
      assert.deepEqual(state.lastRoundOutcome, { kind: 'TIME_OVER', winner: ahead ? 0 : 1 });
      assert.deepEqual([a.state, b.state], ahead ? ['VICTORY', 'DEFEAT'] : ['DEFEAT', 'VICTORY']);
      assert.equal(b.bodyToss, undefined);
      if (t > at + 60) assert.deepEqual([a.y, b.y], [GROUND_Y, GROUND_Y]);
    }
    assert.equal(state.phase, 'INTRO');
  }
});

test('CPU Damian rolls the full half-circle on either side and still uses his other motion throws', () => {
  for (const face of faces) {
    const picks: Record<string, number> = {};
    for (let seed = 1; seed <= 200; seed++) {
      const { state, a, b, step } = match(face, 80);
      const cpu = new CpuController(0);
      cpu.reset(seed * 7919); // Neighboring seeds make the same choices.
      let before = b.health;
      for (let t = 0; t < 45 && !a.currentMove?.isSpecial; t++) {
        step(cpu.sampleInput(state));
        before = b.health;
      }
      if (!a.currentMove?.isSpecial) continue;
      picks[a.animId] = (picks[a.animId] ?? 0) + 1;
      if (a.animId !== 'atomicDrop') continue;
      // He only commits in range, so the throw connects unless an earlier hit moved the opponent.
      for (let t = 0; t < 12; t++) step(cpu.sampleInput(state));
      if (before === b.maxHealth) assert.equal(b.health, before - 180);
    }
    for (const anim of ['atomicDrop', 'special2', 'special3']) assert.ok(picks[anim] > 5, JSON.stringify(picks));
  }
});
