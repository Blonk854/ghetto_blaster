import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';
import type { CharacterId, MoveButton } from '../types';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, createMatchState, stepMatch } from './simulation';
import { CpuController } from './cpu';
import { createMatchCamera, stepMatchCamera } from './camera';

test('Damian’s Spinning Piledriver previews one complete turn before impact and rebound', () => {
  const meta = animationFor('damian', 'special3');
  const atlas = readFileSync('public/assets/animations/damian/spinning-piledriver.png');
  assert.equal(atlas.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(atlas.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(meta.loop, false);
  assert.deepEqual([meta.footPivotX, meta.footPivotY], [128, 240]);
  const starts = [0, 6, 11, 15, 21, 24, 27, 30, 33, 39];
  starts.forEach((tick, i) => {
    assert.equal(frameAtTick(meta, tick), i);
    if (i > 0) assert.equal(frameAtTick(meta, tick - 1), i - 1);
  });
  assert.equal(frameAtTick(meta, 47), 9);
});

const idle = createEmptyInput();
const roster = ['soy', 'damian', 'lorena', 'dylan'] as const;
const halfCircle = [6, 3, 2, 1, 4];

function setup(id: CharacterId = 'soy', face: 1 | -1 = 1, distance = 85, corner = false) {
  const state = createMatchState('damian', id, 'hard');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  const x = corner ? (face === 1 ? ARENA_RIGHT : ARENA_LEFT) : 480;
  Object.assign(a, { state: 'IDLE', animId: 'idle', x: x - distance * face, facing: face });
  Object.assign(b, { state: 'IDLE', animId: 'idle', x, facing: -face });
  function motion(button: MoveButton = 'a1L', sequence = halfCircle) {
    sequence.forEach((d, i) => {
      const side = ([6, 3].includes(d) ? 1 : [1, 4].includes(d) ? -1 : 0) * face;
      stepMatch(state, {
        ...idle, down: d <= 3, left: side < 0, right: side > 0, [button]: i === sequence.length - 1,
      }, idle);
    });
  }
  return { state, a, b, motion };
}

test('Half-circle back wins over an older Barge and preserves the two quarter-circles', () => {
  for (const face of [1, -1] as const) {
    for (const button of ['a1L', 'a1M', 'a1H'] as const) {
      const { a, motion } = setup('dylan', face);
      motion(button, [2, 3, ...halfCircle]);
      assert.equal(a.currentMove?.name, 'Spinning Piledriver');
    }
    const barge = setup('soy', face);
    barge.motion('a1H', [2, 3, 6]);
    assert.equal(barge.a.animId, 'special1');
    const dockside = setup('soy', face);
    dockside.motion('a2L');
    assert.equal(dockside.a.animId, 'special2');
    for (const partial of [[6, 2, 1, 4], [6, 3, 2, 4], [6, ...Array(16).fill(3), 3, 2, 1, 4]]) {
      const plain = setup('lorena', face);
      plain.motion('a1M', partial);
      assert.equal(plain.a.animId, 'attack1M');
    }
  }
});

test('First and last catch ticks hold all fighters through two rotations and one seated impact', () => {
  for (const id of roster) for (const face of [1, -1] as const) for (const catchTick of [11, 14]) {
    const { state, a, b, motion } = setup(id, face, 84, true);
    motion();
    b.invulnFrames = catchTick;
    const camera = createMatchCamera(state);
    const guard = { ...idle, down: true, right: face === 1, left: face === -1 };
    let impacts = 0;
    for (let t = 1; t <= 71; t++) {
      stepMatch(state, idle, guard);
      stepMatchCamera(camera, state);
      const tick = t < catchTick ? t : Math.max(catchTick, t - 12);
      assert.equal(b.health, b.maxHealth - (tick >= catchTick ? 210 : 0));
      assert.equal(!!b.bodyToss, tick >= catchTick && tick < 51);
      if (tick < 59) assert.equal(a.stateFrame, tick);
      for (const f of [a, b]) assert.ok(f.x >= ARENA_LEFT && f.x <= ARENA_RIGHT && f.y <= GROUND_Y);
      if (tick >= 21 && tick < 45) {
        const side = Math.floor((tick - 21) / 3) % 4;
        assert.equal(a.animFrame, 4 + side);
        assert.equal(b.x, a.x + [80, 0, -80, 0][side] * face);
        assert.ok(b.y < a.y && a.y < GROUND_Y);
        assert.ok((b.y - 242 - camera.y) * camera.zoom + 270 > 65);
      }
      if (state.audioEvents.includes('land')) {
        impacts++;
        assert.equal(tick, 45);
        assert.equal(a.animFrame, 8);
        assert.equal(a.y, GROUND_Y);
        assert.equal(b.y, GROUND_Y);
      }
    }
    assert.equal(impacts, 1);
    assert.equal(a.state, 'IDLE');
    assert.equal(b.state, 'KNOCKDOWN');
    for (let i = 0; i < 40; i++) stepMatch(state, idle, idle);
    assert.equal(b.state, 'IDLE');
  }
});

test('A miss stops at the reach and keeps 32 recovery ticks. Jump, stun and guard stun evade the throw', () => {
  for (const reason of ['distance', 'jump', 'hitstun', 'blockstun', 'invulnerable']) {
    const { state, a, b, motion } = setup('soy', 1, reason === 'distance' ? 118 : 80);
    motion();
    if (reason === 'hitstun') Object.assign(b, { state: 'HITSTUN', stunFrames: 20 });
    if (reason === 'blockstun') Object.assign(b, { state: 'BLOCK_STAND', stunFrames: 20 });
    if (reason === 'invulnerable') b.invulnFrames = 15;
    for (let t = 1; t <= 47; t++) {
      stepMatch(state, { ...idle, a1L: true }, { ...idle, up: reason === 'jump' && t === 5 });
      assert.equal(a.state, t < 47 ? 'ATTACK' : 'IDLE');
      assert.equal(a.animId, t < 15 ? 'special3' : 'idle');
      assert.equal(b.health, b.maxHealth);
      assert.equal(b.bodyToss, undefined);
    }
  }
});

test('A finishing catch releases before victory, including on match point', () => {
  for (const id of roster) for (const wins of [0, 1]) {
    const { state, a, b, motion } = setup(id, -1, 85, true);
    state.p1Rounds = wins;
    b.health = 210;
    motion();
    let impacts = 0;
    for (let i = 0; i < 65; i++) {
      stepMatch(state, idle, idle);
      if (state.audioEvents.includes('land')) impacts++;
      if (i < 64) assert.equal(a.state, 'ATTACK');
    }
    assert.equal(impacts, 1);
    assert.equal(b.health, 0);
    assert.equal(b.y, GROUND_Y);
    assert.equal(b.bodyToss, undefined);
    assert.equal(a.state, 'VICTORY');
    for (let i = 0; i < 76; i++) stepMatch(state, idle, idle);
    assert.equal(state.phase, wins ? 'MATCH_OVER' : 'INTRO');
    assert.ok(state.fighters.every(f => !f.bodyToss));
  }
});

test('An incoming projectile drops both fighters out of the spin without another hit', () => {
  const { state, a, b, motion } = setup();
  motion();
  for (let i = 0; i < 38; i++) stepMatch(state, idle, idle);
  assert.ok(b.bodyToss && b.y < GROUND_Y);
  state.projectiles.push({
    id: state.nextEntityId++, ownerSlot: 1, x: a.x + 4, y: a.y - 80, vx: -4, radius: 16,
    damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8, color: '#fff', coreColor: '#fff', framesLeft: 5,
  });
  stepMatch(state, idle, idle);
  assert.equal(a.state, 'KNOCKDOWN');
  assert.equal(b.bodyToss, undefined);
  for (let i = 0; i < 100; i++) stepMatch(state, idle, idle);
  assert.equal(b.health, b.maxHealth - 210);
  assert.equal(a.health, a.maxHealth - 60);
  assert.equal(b.state, 'IDLE');
  assert.equal(a.state, 'IDLE');
});

test('A half-circle buffered in a normal’s hitstop cannot cancel the recovery', () => {
  const { state, a, motion } = setup();
  stepMatch(state, { ...idle, a1H: true }, idle);
  for (let i = 0; i < 13; i++) stepMatch(state, idle, idle);
  assert.ok(a.moveHasHit && state.hitstopFrames > 0);
  motion();
  assert.equal(a.inputBuffer.special?.moveId, 'special3');
  while (state.hitstopFrames > 0) stepMatch(state, idle, idle);
  for (let i = 14; i < 38; i++) {
    stepMatch(state, idle, idle);
    assert.equal(a.animId, 'attack1H');
  }
  stepMatch(state, idle, idle);
  assert.equal(a.state, 'IDLE');
});

test('Timeout during the lift clears the grip and lands both fighters before the next round', () => {
  const { state, a, b, motion } = setup('lorena');
  motion();
  for (let i = 0; i < 40; i++) stepMatch(state, idle, idle);
  assert.ok(b.bodyToss && a.y < GROUND_Y);
  state.timerSeconds = 1;
  state.timerSubFrame = 59;
  stepMatch(state, idle, idle);
  assert.equal(state.lastRoundOutcome?.kind, 'TIME_OVER');
  assert.equal(b.bodyToss, undefined);
  for (let i = 0; i < 80; i++) stepMatch(state, idle, idle);
  assert.equal(a.y, GROUND_Y);
  assert.equal(b.y, GROUND_Y);
  for (let i = 0; i < 40; i++) stepMatch(state, idle, idle);
  assert.equal(state.phase, 'INTRO');
  assert.ok(state.fighters.every(f => !f.bodyToss && !f.currentMove));
});

test('CPU Damian can execute a half-circle through the player input path on either side', () => {
  for (const face of [1, -1] as const) {
    const { state, a, b } = setup('soy', face, 80);
    const cpu = new CpuController(0);
    cpu.reset(8);
    for (let t = 0; t < 45; t++) stepMatch(state, cpu.sampleInput(state), idle);
    assert.equal(a.animId, 'special3');
    assert.equal(b.health, b.maxHealth - 210);
  }
});
