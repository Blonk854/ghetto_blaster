import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { CHARACTERS } from '../characters';
import { DOUBLE_SUPLEX, doubleSuplexPose, doubleSuplexSheetTick, downedFrames } from '../damianThrows';
import type { CharacterId, MoveButton } from '../types';
import { createMatchCamera, stepMatchCamera } from './camera';
import { frameAtTick } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s Double Russian Suplex plays the seventeen poses once, including the second lift', () => {
  const meta = animationFor('damian', 'doubleRussianSuplex');
  const png = readFileSync('public/assets/animations/damian/double-russian-suplex.png');
  const starts = [0, 5, 9, 13, 18, 23, 27, 33, 36, 39, 43, 49, 54, 58, 63, 66, 70];
  assert.equal(meta.frameCount, starts.length);
  assert.equal(meta.loop, false);
  for (const [i, tick] of starts.entries()) {
    const next = starts[i + 1] ?? 75;
    assert.equal(frameTicks(meta, i), next - tick);
    assert.equal(frameAtTick(meta, tick), i);
    assert.equal(frameAtTick(meta, next - 1), i);
  }
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(meta.footPivotX, meta.frameWidth / 2);
  assert.equal(meta.frameHeight - meta.footPivotY, 16);
});

const empty = createEmptyInput();
const roster = ['soy', 'damian', 'lorena', 'dylan'] as const;
const faces = [1, -1] as const;
const halfCircle = [4, 1, 2, 3, 6];

function match(face: 1 | -1 = 1, distance = 80, id: CharacterId = 'soy', slot = 0) {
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
  function roll(directions: readonly number[] = halfCircle, button: MoveButton = 'a2H', defense = empty) {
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

test('A full half-circle forward with O throws. The plain roll keeps Spinning Clothesline', () => {
  for (const face of faces) {
    for (const [directions, button, anim] of [
      [halfCircle, 'a2H', 'doubleRussianSuplex'],
      [[4, 4, 1, 1, 2, 2, 3, 3, 6, 6], 'a2H', 'doubleRussianSuplex'],
      [[...halfCircle, 5], 'a2H', 'doubleRussianSuplex'],
      [halfCircle, 'a2M', 'atomicDrop'],
      [halfCircle, 'a2L', 'atomicDrop'],
      [[2, 3, 6], 'a2H', 'spinningClothesline'],
      [[4, 4, 4, 4, 2, 3, 6], 'a2H', 'spinningClothesline'],
      [[4, 1, ...Array(18).fill(2), 3, 6], 'a2H', 'spinningClothesline'],
      [[...halfCircle, 3, 2, 1, 4], 'a2H', 'special2'],
    ] as const) {
      const { a, roll } = match(face, 200);
      roll(directions, button);
      assert.equal(a.animId, anim, `${directions} ${button}`);
    }
    const plain = match(face, 78);
    plain.step({ ...plain.forward, a2H: true });
    assert.equal(plain.a.animId, 'forwardAttack2H');
  }
});

test('One catch deals 230 once and lands both slams on schedule for every opponent', () => {
  // The reviewed timing.
  assert.deepEqual(DOUBLE_SUPLEX, { turn: 16, lift: 25, arch: 30, slam: 34, pickup: 50, leap: 56, impact: 65, end: 82 });
  const meta = animationFor('damian', 'doubleRussianSuplex');
  for (const id of roster) for (const face of faces) for (const slot of [0, 1]) for (const caught of [13, 14, 15]) {
    const { state, a, b, step, throwFrom } = match(face, 80, id, slot);
    throwFrom(80);
    // Leave room for the full travel.
    a.x -= 200 * face;
    b.x -= 200 * face;
    if (caught > 13) b.invulnFrames = caught;
    const start = b.x;
    const lands: number[] = [];
    const slams: number[] = [];
    let floor = 0;
    for (let t = 1; t <= 135; t++) {
      step();
      const tick = t < caught ? t : Math.max(caught, t - 12);
      assert.equal(b.health, b.maxHealth - (tick < caught ? 0 : 230));
      assert.equal(!!b.bodyToss, tick >= caught && tick < 65);
      if (t === caught) assert.equal(state.hitstopFrames, 12);
      if (tick < 82) {
        assert.equal(a.stateFrame, tick);
        assert.equal(a.animId, 'doubleRussianSuplex');
        assert.equal(a.animFrame, frameAtTick(meta, doubleSuplexSheetTick(tick)));
      } else assert.equal(a.state, tick < 87 ? 'LAND' : 'IDLE');
      // The painted cells turn on their own. Damian never flips or leaves the floor.
      assert.equal(a.facing, face);
      assert.equal(a.y, GROUND_Y);
      const side = (b.x - a.x) * face;
      if (tick >= 20 && tick < 27 || tick >= 47 && tick < 56) assert.ok(side < 0, `${tick}: ${side}`);
      if (tick < 16 || tick >= 30 && tick < 44 || tick >= 56) assert.ok(side > 0, `${tick}: ${side}`);
      if (tick >= caught) assert.equal(b.state, tick < 97 ? 'KNOCKDOWN' : tick < 112 ? 'WAKEUP' : 'IDLE');
      if (tick >= 65) assert.equal(b.y, GROUND_Y);
      // Between the throws the opponent lies still while Damian rolls over them.
      if (tick === 34) floor = b.x;
      if (tick > 34 && tick <= 50) assert.ok(Math.abs(b.x - floor) < 1e-6, `${tick}`);
      if (state.audioEvents.includes('land')) lands.push(tick);
      if (state.audioEvents.includes('slam')) slams.push(tick);
    }
    assert.deepEqual(lands, [34, 65, 82]);
    assert.deepEqual(slams, [34, 65]);
    assert.ok((b.x - start) * face > 330, `${(b.x - start) * face}`);
    assert.ok(Math.abs((b.x - a.x) * face - 177) < 1e-9);
    assert.equal(a.moveHitCount, 1);
  }
});

test('The painted poses follow the catch and then play once in order', () => {
  const meta = animationFor('damian', 'doubleRussianSuplex');
  const cells = Array.from({ length: 82 }, (_, t) => frameAtTick(meta, doubleSuplexSheetTick(t)));
  assert.deepEqual([...new Set(cells)], Array.from({ length: 17 }, (_, i) => i));
  for (let t = 1; t < 82; t++) assert.ok(cells[t] >= cells[t - 1] && cells[t] - cells[t - 1] < 2);
  assert.deepEqual([15, 16, 20, 25, 30, 34, 50, 56, 65].map(t => cells[t]), [1, 2, 3, 4, 5, 6, 10, 11, 13]);
  assert.equal(doubleSuplexSheetTick(81), 74);
});

test('The belt stays in the painted hands through both lifts and slams', () => {
  const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
  // Clasped hands in the 2× cells, relative to the pivot at (240, 512).
  for (const [tick, x, height, near, tolerance] of [
    [27, -47, 287, 14, 12], [30, 164, 309, 22, 12], [31, 164, 309, 6, 20],
    [56, 163, 404, 22, 10], [58, 163, 404, 6, 10], [61, 140, 217, 14, 20],
  ]) {
    const pose = doubleSuplexPose(tick, 1);
    // An upright opponent is measured from the feet. The waist sits about 107 units higher.
    const belt = pose.height + (pose.kind === 'up' ? 107 : 0);
    assert.ok(Math.abs(pose.x - x * scale) < near, `${tick}: ${pose.x}`);
    assert.ok(Math.abs(belt - height * scale) < tolerance, `${tick}: ${belt}`);
  }
  for (const id of roster) {
    for (const frame of downedFrames[id]) assert.ok(frame < animationFor(id, 'knockdown').frameCount);
  }
  assert.deepEqual([33, 34, 49, 50, 53, 56].map(t => doubleSuplexPose(t, 1).kind), ['tipped', 'down', 'down', 'tipped', 'up', 'tipped']);
});

test('Both throws fit at either wall and stay below the health bars', () => {
  for (const id of roster) for (const face of faces) for (const cornered of ['damian', 'opponent', 'near']) {
    const { state, a, b, step, roll } = match(face, 80, id);
    roll();
    if (cornered === 'damian') {
      a.x = face > 0 ? ARENA_LEFT : ARENA_RIGHT;
      b.x = a.x + face * 80;
    } else {
      b.x = (face > 0 ? ARENA_RIGHT : ARENA_LEFT) - face * (cornered === 'near' ? 150 : 0);
      a.x = b.x - face * 80;
    }
    const camera = createMatchCamera(state);
    let last = a.x;
    for (let t = 1; t <= 110; t++) {
      step();
      stepMatchCamera(camera, state);
      for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9, `${id} ${cornered} ${f.x}`);
      assert.ok(Math.abs(a.x - last) < 145, `${a.x - last} on ${a.stateFrame}`);
      last = a.x;
      if (b.bodyToss && a.stateFrame >= 27) {
        const pose = doubleSuplexPose(a.stateFrame, face);
        const top = GROUND_Y - pose.height - (pose.kind === 'up' ? 215 : 60);
        assert.ok(270 + (top - camera.y) * camera.zoom > 50, `${a.stateFrame}`);
      }
    }
    assert.ok((b.x - a.x) * face > 100);
    assert.equal(b.health, b.maxHealth - 230);
    const gap = Math.abs(b.x - (face > 0 ? ARENA_RIGHT : ARENA_LEFT));
    if (cornered !== 'damian') assert.ok(gap > 30 && gap < 80, `${gap}`);
  }
});

test('Guard loses to the throw. It has the shortest reach and a miss leaves Damian open until tick 52', () => {
  for (const face of faces) {
    for (const down of [false, true]) {
      const { b, forward, step, throwFrom } = match(face);
      throwFrom(74);
      // Holding away from the start walks out of reach. Guarding as he grabs does not help.
      for (let t = 1; t <= 13; t++) step(empty, t > 10 ? { ...forward, down } : empty);
      assert.equal(b.health, b.maxHealth - 230);
    }
    const retreat = match(face);
    retreat.throwFrom(74);
    for (let t = 1; t <= 20; t++) retreat.step(empty, retreat.forward);
    assert.equal(retreat.b.health, retreat.b.maxHealth);
    for (const escape of ['jump', 'range', 'HITSTUN', 'BLOCK_STAND', 'WAKEUP', 'invulnerable']) {
      const { a, b, forward, step, throwFrom } = match(face);
      throwFrom(escape === 'range' ? 86 : 80);
      const start = a.x;
      if (escape === escape.toUpperCase()) Object.assign(b, { state: escape, stunFrames: 40 });
      if (escape === 'invulnerable') b.invulnFrames = 30;
      for (let t = 1; t <= 52; t++) {
        if (escape === 'WAKEUP') b.stateFrame = 0;
        step({ ...forward, a2H: true }, { ...empty, up: escape === 'jump' && t === 9 });
        assert.equal(b.health, b.maxHealth, escape);
        assert.equal(b.bodyToss, undefined);
        assert.equal(a.state === 'ATTACK', t < 52);
        assert.equal(a.animId === 'doubleRussianSuplex', t < 16);
        if (t < 52) assert.equal(a.x, start);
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
  assert.equal(a.inputBuffer.special?.moveId, 'doubleRussianSuplex');
  while (state.hitstopFrames > 0) step();
  for (let t = 14; t < 38; t++) {
    step();
    assert.equal(a.animId, 'attack1H');
  }
  step();
  assert.equal(a.state, 'IDLE');
});

test('A projectile breaks either throw or the moment between them and both recover', () => {
  for (const id of ['soy', 'lorena'] as const) for (const face of faces) for (const at of [30, 44, 50, 57, 66, 72, 85]) {
    const { state, a, b, step, throwFrom } = match(face, 80, id);
    throwFrom(80);
    for (let t = 1; t <= 220; t++) {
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
    assert.equal(b.health, b.maxHealth - 230);
    assert.equal(b.bodyToss, undefined);
    assert.deepEqual([a.state, b.state, a.y, b.y], ['IDLE', 'IDLE', GROUND_Y, GROUND_Y]);
  }
});

test('A finishing catch still plays both slams and the handstand before the celebration', () => {
  for (const id of roster) for (const face of faces) for (const slot of [0, 1] as const) for (const wins of [0, 1]) {
    for (const wall of [false, true]) {
      const { state, a, b, step, roll } = match(face, 80, id, slot);
      if (slot) state.p2Rounds = wins;
      else state.p1Rounds = wins;
      b.health = 230;
      roll();
      b.x = wall ? (face > 0 ? ARENA_RIGHT : ARENA_LEFT) : a.x + face * 80;
      a.x = b.x - face * 80;
      const lands: number[] = [];
      for (let t = 1; t < 400 && !['INTRO', 'MATCH_OVER'].includes(state.phase); t++) {
        step();
        if (t < 13 || !state.lastRoundOutcome) continue;
        assert.deepEqual(state.lastRoundOutcome, { kind: 'KO', winner: slot });
        const tick = Math.max(13, t - 14);
        if (tick <= 82 && state.audioEvents.includes('land')) lands.push(tick);
        assert.equal(a.state, tick < 82 ? 'ATTACK' : 'VICTORY', `${tick}`);
        assert.equal(!!b.bodyToss, tick < 65);
        assert.equal(b.state, 'KNOCKDOWN');
        for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
      }
      assert.deepEqual(lands.slice(0, 2), [34, 65]);
      assert.deepEqual([a.y, b.y], [GROUND_Y, GROUND_Y]);
      assert.equal(state.phase, wins ? 'MATCH_OVER' : 'INTRO');
      assert.equal(a.currentMove, null);
    }
  }
});

test('Time running out mid-throw lands both fighters for either result', () => {
  for (const id of roster) for (const at of [28, 44, 52, 64, 74, 90]) for (const ahead of [true, false]) {
    const { state, a, b, step, throwFrom } = match(1, 80, id);
    if (!ahead) a.health = 100;
    throwFrom(80);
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

test('CPU Damian saves the double suplex for point-blank range and keeps all four motion throws', () => {
  for (const face of faces) for (const distance of [76, 98]) {
    const picks: Record<string, number> = {};
    for (let seed = 1; seed <= 300; seed++) {
      const { state, a, step } = match(face, distance);
      const cpu = new CpuController(0);
      cpu.reset(seed * 7919); // Neighboring seeds make the same choices.
      for (let t = 0; t < 45 && !a.currentMove; t++) step(cpu.sampleInput(state));
      if (a.currentMove?.isSpecial) picks[a.animId] = (picks[a.animId] ?? 0) + 1;
    }
    assert.equal((picks.doubleRussianSuplex ?? 0) > 5, distance === 76, JSON.stringify(picks));
    for (const anim of ['atomicDrop', 'special2']) assert.ok(picks[anim] > 5, JSON.stringify(picks));
    if (distance === 76) assert.ok(picks.special3 > 5, JSON.stringify(picks));
  }
});
