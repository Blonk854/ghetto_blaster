import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { CHARACTERS } from '../characters';
import { AIR_TOSS, airTossPose, airTossTurn } from '../damianThrows';
import type { CharacterId } from '../types';
import { createMatchCamera, stepMatchCamera } from './camera';
import { frameAtTick } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s Aerial Shoulder Toss plays catch, lift and toss on the Atomic Drop pivot', () => {
  const meta = animationFor('damian', 'aerialShoulderToss');
  const drop = animationFor('damian', 'atomicDrop');
  const png = readFileSync('public/assets/animations/damian/aerial-shoulder-toss.png');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.deepEqual([0, 4, 5, 9, 10, 16].map(t => frameAtTick(meta, t)), [0, 0, 1, 1, 2, 2]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], drop[key]);
  }
});

const empty = createEmptyInput();
const jump = { ...empty, up: true };
const roster = ['soy', 'damian', 'lorena', 'dylan'] as const;
const faces = [1, -1] as const;
const PRESS = 9;

function match(face: 1 | -1 = 1, distance = 80, id: CharacterId = 'soy', slot = 0) {
  const state = slot ? createMatchState(id, 'damian', 'hard') : createMatchState('damian', id, 'hard');
  state.phase = 'FIGHTING';
  const a = state.fighters[slot];
  const b = state.fighters[1 - slot];
  Object.assign(a, { x: 480, state: 'IDLE', animId: 'idle', facing: face });
  Object.assign(b, { x: 480 + face * distance, state: 'IDLE', animId: 'idle', facing: -face });
  const forward = { ...empty, left: face < 0, right: face > 0 };
  const back = { ...empty, left: face > 0, right: face < 0 };
  const grab = { ...forward, a1M: true };
  function step(attack = empty, defense = empty) {
    if (slot) stepMatch(state, defense, attack);
    else stepMatch(state, attack, defense);
  }
  /** Both jump straight up. Damian presses near the top. */
  function rise(press = PRESS) {
    for (let t = 0; t < press; t++) step(t ? empty : jump, t ? empty : jump);
    step(grab);
  }
  /** Start in the air at chosen heights, as if part way down a jump. */
  function hang(height: number, other = height, vy = 6) {
    Object.assign(a, { y: GROUND_Y - height, vy, state: 'JUMP', animId: 'jumpDescent' });
    Object.assign(b, { y: GROUND_Y - other, vy, state: 'JUMP', animId: 'neutralJump' });
  }
  return { state, a, b, forward, back, grab, step, rise, hang };
}

test('Only toward + K near an airborne opponent catches. Every other air attack is unchanged', () => {
  for (const face of faces) {
    const { forward, back, grab } = match(face);
    for (const [distance, gap, input, anim] of [
      [80, 0, grab, 'aerialShoulderToss'],
      [80, 90, grab, 'aerialShoulderToss'],
      [80, -90, grab, 'aerialShoulderToss'],
      [100, 0, grab, 'airAttack1M'],
      [-60, 0, grab, 'airAttack1M'],
      [80, 125, grab, 'airAttack1M'],
      [80, 0, { ...empty, a1M: true }, 'airAttack1M'],
      [80, 0, { ...back, a1M: true }, 'airAttack1M'],
      [80, 0, { ...grab, down: true }, 'jumpHeadbutt'],
      [80, 0, { ...forward, a1L: true }, 'airAttack1'],
      [80, 0, { ...forward, a2M: true }, 'airAttack2M'],
    ] as const) {
      const { a, step, hang } = match(face, distance);
      hang(130, 130 + gap, 0);
      step(input);
      assert.equal(a.animId, anim, `${distance} ${gap}`);
    }
    const grounded = match(face);
    Object.assign(grounded.a, { y: GROUND_Y - 60, vy: 3, state: 'JUMP', animId: 'jumpDescent' });
    grounded.step(grab);
    assert.equal(grounded.a.animId, 'airAttack1M');
    const standing = match(face);
    standing.step(grab);
    assert.equal(standing.a.animId, 'faceGrab');
  }
});

test('Every catch tick deals 120 once and throws the opponent over Damian’s head to land behind him', () => {
  // The reviewed timing.
  assert.deepEqual(AIR_TOSS, { lift: 8, release: 13, end: 20 });
  for (const id of roster) for (const face of faces) for (const slot of [0, 1]) for (const caught of [3, 4, 5, 6]) {
    const { state, a, b, step, rise } = match(face, 80, id, slot);
    rise();
    if (caught > 3) b.invulnFrames = caught;
    let landed = 0;
    let previous = b.x;
    for (let t = 1; t <= 100; t++) {
      step();
      const tick = t < caught ? t : Math.max(caught, t - 8);
      assert.equal(b.health, b.maxHealth - (tick < caught ? 0 : 120));
      if (t === caught) assert.equal(state.hitstopFrames, 8);
      if (tick < 20) {
        assert.equal(a.stateFrame, tick);
        assert.equal(a.animId, 'aerialShoulderToss');
        assert.equal(a.animFrame, tick < 8 ? 0 : tick < 13 ? 1 : 2);
        assert.equal(a.facing, face);
        assert.ok(a.y < GROUND_Y);
      } else {
        assert.notEqual(a.state, 'ATTACK');
        assert.equal(a.facing, -face);
      }
      if (tick < caught || landed) continue;
      const side = (b.x - a.x) * face;
      assert.ok(tick < 13 ? side > 0 : side < 0);
      if (tick === 13) previous = b.x;
      if (tick > 13 && b.bodyToss) {
        assert.ok((b.x - previous) * face < 0);
        const turn = airTossTurn(b);
        assert.ok(turn <= 0 && turn >= -54);
        previous = b.x;
      }
      if (!b.bodyToss) {
        landed = tick;
        assert.equal(b.y, GROUND_Y);
        assert.ok(state.audioEvents.includes('land'));
      }
    }
    assert.ok(landed > 26 && landed < 40, `${landed}`);
    assert.ok((a.x - b.x) * face > 150);
    assert.equal(a.moveHitCount, 1);
    assert.equal(a.state, 'IDLE');
    assert.equal(b.state, 'IDLE');
  }
});

test('A catch near the top keeps Damian’s jump arc and lands him on the usual tick', () => {
  for (const face of faces) for (const travel of [0, 1]) {
    const { state, a, forward, step, grab } = match(face, travel ? 110 : 80);
    const plain = match(face, 400);
    const launch = { ...(travel ? forward : empty), up: true };
    for (let t = 0; t <= 40; t++) {
      step(!t ? launch : t === 10 ? grab : empty, t ? empty : jump);
      while (state.hitstopFrames) step();
      plain.step(t ? empty : launch);
      assert.ok(Math.abs(a.y - plain.a.y) < 1e-9);
      assert.equal(a.state === 'LAND', plain.a.state === 'LAND');
    }
    assert.ok(a.moveHasHit);
  }
});

test('A low catch rises just enough to finish the toss before landing', () => {
  for (const id of roster) for (const height of [30, 45, 60, 90]) for (const vy of [2, 6, 10]) {
    const { state, a, b, grab, step, hang } = match(1, 78, id);
    hang(height + 3 * (vy + 2), height + 60, vy);
    step(grab);
    assert.equal(a.animId, 'aerialShoulderToss');
    let top = GROUND_Y;
    for (let t = 0; t < 120; t++) {
      step();
      if (!a.moveHasHit) continue;
      if (a.state === 'ATTACK') assert.ok(a.y < GROUND_Y);
      top = Math.min(top, a.y);
      if (b.bodyToss) assert.ok(b.y < GROUND_Y);
    }
    if (!a.moveHasHit) continue; // He landed before the reach connected.
    assert.ok(GROUND_Y - top < 130);
    assert.equal(b.health, b.maxHealth - 120);
    assert.ok(b.x < a.x);
    assert.deepEqual([a.state, b.state], ['IDLE', 'IDLE']);
    assert.equal(state.projectiles.length, 0);
  }
  const { a, b, grab, step, hang } = match(1, 78);
  hang(60, 60, 4);
  step(grab);
  for (let t = 0; t < 20; t++) step();
  assert.ok(a.moveHasHit && b.bodyToss);
});

test('The belt follows the painted hands from the catch to the overhead release', () => {
  const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
  // Clasped hands in the 2× cells, relative to the pivot at (256, 480). The artwork reaches left.
  for (const [tick, x, height] of [[7, 141, 210], [9, 170, 285], [11, 170, 285], [13, -50, 398]]) {
    const pose = airTossPose(tick);
    assert.ok(Math.abs(pose.x - x * scale) < 14, `${tick}: ${pose.x}`);
    assert.ok(Math.abs(pose.height - height * scale) < 13, `${tick}: ${pose.height}`);
  }
});

test('The toss makes room at a wall, switches sides and stays below the health bars', () => {
  for (const id of roster) for (const face of faces) for (const cornered of ['damian', 'opponent']) {
    const { state, a, b, step, rise } = match(face, 80, id);
    if (cornered === 'opponent') {
      b.x = face > 0 ? ARENA_RIGHT : ARENA_LEFT;
      a.x = b.x - face * 80;
    } else {
      a.x = face > 0 ? ARENA_LEFT : ARENA_RIGHT;
      b.x = a.x + face * 80;
    }
    const camera = createMatchCamera(state);
    rise();
    for (let t = 0; t < 70; t++) {
      step();
      stepMatchCamera(camera, state);
      for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
      if (b.bodyToss && a.state === 'ATTACK' && a.stateFrame >= 9 && a.stateFrame <= 13) {
        const top = a.y - airTossPose(a.stateFrame).height - 50;
        assert.ok(270 + (top - camera.y) * camera.zoom > 55, `${270 + (top - camera.y) * camera.zoom}`);
      }
    }
    assert.ok((a.x - b.x) * face >= 74);
    assert.equal(b.health, b.maxHealth - 120);
  }
});

test('A missed catch does no damage and falls back into the same jump', () => {
  for (const face of faces) for (const escape of ['invulnerable', 'landed', 'range', 'HITSTUN', 'KNOCKDOWN']) {
    const { a, b, step, rise } = match(face);
    const plain = match(face, 400);
    for (let t = 0; t <= PRESS; t++) plain.step(t ? empty : jump);
    rise();
    assert.equal(a.animId, 'aerialShoulderToss');
    if (escape === 'invulnerable') b.invulnFrames = 20;
    if (escape === 'landed') Object.assign(b, { y: GROUND_Y, vy: 0, state: 'IDLE' });
    if (escape === 'range') b.x += 30 * face;
    if (escape === escape.toUpperCase()) Object.assign(b, { state: escape, stunFrames: 60 });
    for (let t = 1; t <= 40; t++) {
      step();
      plain.step();
      assert.equal(b.health, b.maxHealth, escape);
      assert.equal(b.bodyToss, undefined);
      assert.ok(Math.abs(a.y - plain.a.y) < 1e-9);
      assert.equal(a.state === 'ATTACK', t < 13);
      assert.notEqual(a.animId === 'aerialShoulderToss', t >= 7);
      if (a.y < GROUND_Y) assert.notEqual(a.animId, 'idle');
    }
  }
});

test('Two Damians reaching together resolve to a single toss', () => {
  const { a, b, grab, back, step } = match(1, 80, 'damian');
  for (let t = 0; t <= 140; t++) {
    step(!t ? jump : t === PRESS ? grab : empty, !t ? jump : t === PRESS ? { ...back, a1M: true } : empty);
  }
  assert.equal(a.maxHealth - a.health + b.maxHealth - b.health, 120);
  assert.deepEqual([a.state, b.state], ['IDLE', 'IDLE']);
});

test('A projectile breaks the hold, and one after the release cannot stop the flight', () => {
  for (const id of ['soy', 'lorena'] as const) for (const face of faces) for (const at of [12, 17, 20, 23, 27]) {
    const { state, a, b, step, rise } = match(face, 80, id);
    rise();
    for (let t = 1; t <= 170; t++) {
      if (t === at) {
        state.projectiles.push({
          id: state.nextEntityId++, ownerSlot: b.slot, x: a.x + 4 * face, y: a.y - 80, vx: -4 * face, radius: 16,
          damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8, color: '#fff', coreColor: '#fff', framesLeft: 5,
        });
      }
      step();
      if (t === at) {
        assert.equal(a.state, 'KNOCKDOWN');
        assert.equal(a.currentMove, null);
      }
      for (const f of [a, b]) assert.ok(f.x >= ARENA_LEFT && f.x <= ARENA_RIGHT && f.y <= GROUND_Y);
    }
    assert.equal(a.health, a.maxHealth - 60);
    assert.equal(b.health, b.maxHealth - 120);
    assert.equal(b.bodyToss, undefined);
    assert.deepEqual([a.state, b.state], ['IDLE', 'IDLE']);
  }
});

test('A finishing toss flies to the landing before Damian celebrates', () => {
  for (const id of roster) for (const face of faces) for (const slot of [0, 1] as const) for (const wins of [0, 1]) {
    for (const wall of [false, true]) {
      const { state, a, b, step, rise } = match(face, 80, id, slot);
      if (wall) {
        a.x = face > 0 ? ARENA_LEFT : ARENA_RIGHT;
        b.x = a.x + face * 80;
      }
      if (slot) state.p2Rounds = wins;
      else state.p1Rounds = wins;
      b.health = 120;
      rise();
      let flew = 0;
      for (let t = 1; t < 400 && !['INTRO', 'MATCH_OVER'].includes(state.phase); t++) {
        step();
        if (t < 3 || !state.lastRoundOutcome) continue;
        assert.deepEqual(state.lastRoundOutcome, { kind: 'KO', winner: slot });
        assert.equal(b.state, 'KNOCKDOWN');
        assert.equal(a.state === 'VICTORY', !b.bodyToss);
        if (b.bodyToss?.flight) flew++;
        for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
      }
      assert.ok(flew > 12);
      assert.deepEqual([a.y, b.y], [GROUND_Y, GROUND_Y]);
      assert.equal(state.phase, wins ? 'MATCH_OVER' : 'INTRO');
      assert.equal(a.currentMove, null);
    }
  }
});

test('Time running out mid-toss lands both fighters for either result', () => {
  for (const id of roster) for (const at of [12, 18, 22, 30]) for (const ahead of [true, false]) {
    const { state, a, b, step, rise } = match(1, 80, id);
    if (!ahead) a.health = 100;
    rise();
    for (let t = 1; t < 400 && state.phase !== 'INTRO'; t++) {
      if (t === at) Object.assign(state, { timerSeconds: 1, timerSubFrame: 59 });
      step();
      if (t < at || !state.lastRoundOutcome) continue;
      assert.deepEqual(state.lastRoundOutcome, { kind: 'TIME_OVER', winner: ahead ? 0 : 1 });
      assert.deepEqual([a.state, b.state], ahead ? ['VICTORY', 'DEFEAT'] : ['DEFEAT', 'VICTORY']);
      assert.equal(b.bodyToss, undefined);
      if (t > at + 70) assert.deepEqual([a.y, b.y], [GROUND_Y, GROUND_Y]);
    }
    assert.equal(state.phase, 'INTRO');
  }
});

test('CPU Damian sometimes waits for an approaching jumper and catches them', () => {
  for (const face of faces) {
    let tosses = 0;
    let headbutts = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const { state, a, b, forward, back, step } = match(face, 190);
      const cpu = new CpuController(0);
      cpu.reset(seed * 7919); // Neighboring seeds make the same choices.
      // Both jump toward each other. The CPU takes over after takeoff.
      step({ ...forward, up: true }, { ...back, up: true });
      let anim = '';
      for (let t = 0; t < 60 && !b.bodyToss; t++) {
        step(cpu.sampleInput(state));
        if (!anim && a.state === 'ATTACK' && a.y < GROUND_Y) anim = a.animId;
        if (anim && a.y === GROUND_Y) break;
      }
      if (anim === 'jumpHeadbutt') headbutts++;
      if (anim !== 'aerialShoulderToss') continue;
      tosses++;
      assert.ok(b.bodyToss, 'He only reaches when the catch will connect.');
    }
    assert.ok(tosses > 5 && tosses < 60, `${tosses} tosses`);
    assert.ok(headbutts > tosses, `${headbutts} headbutts`);
  }
});
