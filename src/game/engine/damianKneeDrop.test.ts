import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import type { CharacterId } from '../types';
import { getWorldBox } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s Knee Drop holds one painted pose on the jump pivot', () => {
  const meta = animationFor('damian', 'kneeDrop');
  const jump = animationFor('damian', 'neutralJump');
  const png = readFileSync('public/assets/animations/damian/knee-drop.png');
  assert.equal(meta.frameCount, 1);
  assert.equal(meta.loop, false);
  assert.equal(frameTicks(meta, 0), 14);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], jump[key]);
  }
});

const empty = createEmptyInput();
const drop = { ...empty, down: true, a2H: true };
const roster = ['soy', 'damian', 'lorena', 'dylan'] as const;
const faces = [1, -1] as const;

function match(face: 1 | -1, distance: number, id: CharacterId = 'soy', slot = 0) {
  const state = slot ? createMatchState(id, 'damian', 'hard') : createMatchState('damian', id, 'hard');
  state.phase = 'FIGHTING';
  const a = state.fighters[slot];
  const b = state.fighters[1 - slot];
  Object.assign(a, { x: 480, state: 'IDLE', animId: 'idle', facing: face });
  Object.assign(b, { x: 480 + face * distance, state: 'IDLE', animId: 'idle', facing: -face });
  const forward = { ...empty, left: face < 0, right: face > 0 };
  const back = { ...empty, left: face > 0, right: face < 0 };
  const jump = { ...forward, up: true };
  function step(attack = empty, defense = empty) {
    if (slot) stepMatch(state, defense, attack);
    else stepMatch(state, attack, defense);
  }
  return { state, a, b, forward, back, jump, step };
}

test('Down + O requires descent and leaves heavy kicks and the other air commands intact', () => {
  for (const face of faces) {
    const grounded = match(face, 200);
    grounded.step(drop);
    assert.equal(grounded.a.animId, 'crouchAttack2');
    for (const [press, input, anim] of [
      [8, drop, 'airAttack2H'],
      [18, drop, 'airAttack2H'],
      [19, drop, 'kneeDrop'],
      [21, { ...empty, a2H: true }, 'airAttack2H'],
      [21, { ...empty, a1H: true, down: true }, 'siberianSplash'],
      [21, { ...empty, a1M: true, down: true }, 'jumpHeadbutt'],
    ] as const) {
      const { a, jump, step } = match(face, 260);
      for (let t = 0; t < press; t++) step(t ? empty : jump);
      step(input);
      assert.equal(a.animId, anim);
    }
  }
});

test('The 14-tick pose keeps jump momentum, expires on landing and cannot repeat', () => {
  for (const face of faces) for (const travel of [-1, 0, 1]) for (const press of [19, 21, 32]) {
    const { a, b, forward, step } = match(face, 320);
    const plain = match(face, 320);
    const launch = { ...empty, up: true, left: travel * face < 0, right: travel * face > 0 };
    for (let t = 0; t <= 40; t++) {
      step(!t ? launch : t === press ? { ...forward, down: true, a2H: true } : { ...empty, a2H: t > press });
      plain.step(t ? empty : launch);
      assert.deepEqual([a.x, a.y, a.vx, a.vy], [plain.a.x, plain.a.y, plain.a.vx, plain.a.vy]);
      if (t >= press && t < press + 14 && t < 35) {
        assert.equal(a.animId, 'kneeDrop');
        assert.equal(a.animFrame, 0);
      } else {
        assert.equal(a.animId, plain.a.animId);
      }
      if (t >= 35) {
        assert.equal(a.currentMove, null);
        assert.equal(a.state, t < 40 ? 'LAND' : 'IDLE');
      }
    }
    assert.equal(b.health, b.maxHealth);
  }
});

test('The leading knee beats low guard, respects high guard and knocks down jumpers', () => {
  for (const face of faces) for (const slot of [0, 1]) for (const id of roster) {
    for (const result of ['hit', 'low', 'block', 'air', 'corner']) {
      const { a, b, state, forward, jump, step } = match(face, 150, id, slot);
      if (result === 'corner') {
        b.x = face > 0 ? ARENA_RIGHT : ARENA_LEFT;
        a.x = b.x - face * 150;
      }
      const block = result === 'block';
      for (let t = 0; t <= 44; t++) {
        const guard = result === 'low' && t <= 28 ? { ...forward, down: true }
          : block && t >= 23 && t <= 28 ? forward : empty;
        step(!t ? jump : t === 21 ? drop : empty, result === 'air' && t === 12 ? { ...empty, up: true } : guard);
        assert.equal(b.health, b.maxHealth - (block || t < 24 ? 0 : 99));
        assert.ok((b.x - a.x) * face > 0);
        if (t === 24) {
          assert.equal(b.state, block ? 'BLOCK_STAND' : result === 'air' ? 'KNOCKDOWN' : 'HITSTUN');
          assert.equal(state.hitstopFrames, block ? 5 : 7);
          const box = getWorldBox(a, a.currentMove!.hitbox);
          const spark = state.hitsparks.find(p => p.kind === 'flare')!;
          assert.ok(spark.x >= box.left && spark.x <= box.right);
          assert.ok(spark.y >= box.top && spark.y <= box.bottom);
          const { x, y } = a;
          while (state.hitstopFrames) {
            step(empty, guard);
            assert.deepEqual([a.x, a.y, a.animId, a.stateFrame], [x, y, 'kneeDrop', 3]);
          }
        }
        if (t === 40) assert.equal(a.state, 'IDLE');
        if (result !== 'air' && t === (block ? 38 : 44)) assert.equal(b.state, 'IDLE');
      }
      assert.equal(a.moveHitCount, 1);
    }
  }
});

test('The knee hits through tick 13 only, with no rear, distant or touchdown contact', () => {
  for (const [press, vulnerable, distance, hit] of [
    [19, 32, 150, true], [19, 33, 150, false], [21, 34, 208, true],
    [32, 0, 150, false], [21, 0, 240, false], [21, 0, -85, false],
  ] as const) {
    const { state, a, b, jump, step } = match(1, Math.abs(distance));
    for (let t = 0; t <= 40; t++) {
      if (t === 1) b.invulnFrames = vulnerable;
      if (t === press && distance < 0) b.x = a.x + distance;
      step(!t ? jump : t === press ? drop : empty);
      if (state.hitstopFrames) {
        assert.equal(a.stateFrame, 13);
        while (state.hitstopFrames) step();
      }
    }
    assert.equal(b.health, b.maxHealth - (hit ? 99 : 0));
    assert.equal(a.currentMove, null);
  }
});

test('A projectile interrupts the knee and an airborne finish settles before the next round', () => {
  for (const result of ['projectile', 'KO', 'TIME_DRAW']) {
    const { state, a, b, jump, step } = match(1, 150);
    if (result === 'KO') b.health = 99;
    for (let t = 0; t <= 21; t++) step(!t ? jump : t === 21 ? drop : empty);
    if (result === 'projectile') {
      state.projectiles.push({
        id: state.nextEntityId++, ownerSlot: 1, x: a.x + 8, y: a.y - 80,
        vx: -4, radius: 14, damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8,
        color: '#fff', coreColor: '#fff', framesLeft: 10,
      });
    } else if (result === 'TIME_DRAW') {
      state.timerSeconds = 1;
      state.timerSubFrame = 59;
    }
    for (let t = 22; t <= 24; t++) step();
    if (result === 'projectile') {
      assert.equal(a.state, 'KNOCKDOWN');
      assert.equal(a.currentMove, null);
      assert.equal(b.health, b.maxHealth);
      continue;
    }
    assert.equal(state.lastRoundOutcome?.kind, result);
    assert.ok(a.y < GROUND_Y);
    for (let i = 0; i < 48; i++) step();
    assert.equal(a.y, GROUND_Y);
    assert.equal(a.state, result === 'KO' ? 'VICTORY' : 'DEFEAT');
    for (let i = 0; i < 88; i++) step();
    assert.equal(state.phase, 'INTRO');
    assert.equal(state.fighters[0].currentMove, null);
  }
});

test('CPU Damian waits for descent before using down + O at short jump range', () => {
  for (const face of faces) {
    const { state, a, b, step } = match(face, 180);
    const cpu = new CpuController(0);
    cpu.reset(8);
    for (let i = 0; i < 40 && b.health === b.maxHealth; i++) step(cpu.sampleInput(state));
    assert.equal(a.animId, 'kneeDrop');
    assert.equal(b.health, b.maxHealth - 99);
  }
});
