import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import type { CharacterId } from '../types';
import { frameAtTick, getWorldBox } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s Siberian Splash shares the forward punch pivot and holds its second pose', () => {
  const meta = animationFor('damian', 'siberianSplash');
  const punch = animationFor('damian', 'forwardAirAttack1H');
  const png = readFileSync('public/assets/animations/damian/siberian-splash.png');
  assert.equal(meta.frameCount, 2);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], punch[key]);
  }
  assert.deepEqual(meta.frameDurations, [5, 17]);
  assert.equal(frameAtTick(meta, 4), 0);
  assert.equal(frameAtTick(meta, 5), 1);
  assert.equal(frameAtTick(meta, 21), 1);
});

const empty = createEmptyInput();
const splash = { ...empty, down: true, a1H: true };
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

test('Airborne down + L beats the travel variant and preserves each jump arc and landing', () => {
  for (const face of faces) for (const travel of [-1, 0, 1]) for (const press of [6, 13, 30]) {
    const { a, b, forward, step } = match(face, 360);
    const plain = match(face, 360);
    const jump = { ...empty, up: true, left: travel * face < 0, right: travel * face > 0 };
    for (let t = 0; t <= 40; t++) {
      step(!t ? jump : t === press ? { ...forward, down: true, a1H: true } : { ...empty, a1H: t > press });
      plain.step(!t ? jump : empty);
      assert.deepEqual([a.x, a.y, a.vx, a.vy], [plain.a.x, plain.a.y, plain.a.vx, plain.a.vy]);
      if (t >= press && t < press + 22 && t < 35) {
        assert.equal(a.animId, 'siberianSplash');
        assert.equal(a.animFrame, t < press + 5 ? 0 : 1);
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
  const grounded = match(1, 140);
  grounded.step(splash);
  assert.equal(grounded.a.animId, 'crouchAttack1H');
});

test('The chest hits once, beats low guard and freezes in place on hit or standing block', () => {
  for (const face of faces) for (const id of roster) for (const result of ['hit', 'low', 'block', 'air']) {
    const air = result === 'air';
    const block = result === 'block';
    const { a, b, state, forward, jump, step } = match(face, air ? 150 : 190, id);
    const press = air ? 8 : 13;
    let contact = -1;
    for (let t = 0; t <= 40; t++) {
      const guard = result === 'low' ? { ...forward, down: true } : block && t >= 22 && t <= 28 ? forward : empty;
      step(!t ? jump : t === press ? splash : empty, air && t === 5 ? { ...empty, up: true } : guard);
      if (!state.hitstopFrames) continue;
      assert.equal(contact, -1);
      contact = t;
      assert.ok(t >= press + 5 && t < press + 22);
      if (air) assert.equal(t, press + 5);
      assert.equal(b.state, block ? 'BLOCK_STAND' : air ? 'KNOCKDOWN' : 'HITSTUN');
      assert.equal(state.hitstopFrames, block ? 4 : 6);
      const flare = state.hitsparks.find(p => p.kind === 'flare')!;
      const box = getWorldBox(a, a.currentMove!.hitbox);
      assert.ok(flare.x >= box.left && flare.x <= box.right);
      assert.ok(flare.y >= box.top && flare.y <= box.bottom);
      const { x, y } = a;
      for (let pause = state.hitstopFrames; pause > 0; pause--) {
        step(empty, forward);
        assert.deepEqual([a.x, a.y, a.stateFrame, a.animFrame], [x, y, t - press, 1]);
      }
    }
    assert.ok(contact > 0);
    assert.equal(a.state, 'IDLE');
    assert.equal(b.health, b.maxHealth - (block ? 0 : 83));
  }
});

test('A cross-up uses the new guard side in both player slots, even on the tick the fighters pass', () => {
  for (const face of faces) for (const slot of [0, 1]) for (const guard of ['new', 'old', 'same tick']) {
    const { a, b, state, forward, back, jump, step } = match(face, 80, 'soy', slot);
    const press = guard === 'same tick' ? 6 : 5;
    const block = guard !== 'old';
    for (let t = 0; t <= 40; t++) {
      const oldX = a.x;
      step(!t ? jump : t === press ? splash : empty, t === 26 ? block ? back : forward : empty);
      assert.ok(Math.abs(a.x - oldX) < 10);
      if (t === 25 && guard === 'same tick') assert.ok((b.x - a.x) * face > 0);
      if (t === 26) {
        assert.ok((b.x - a.x) * face < 0);
        assert.equal(b.state, block ? 'BLOCK_STAND' : 'HITSTUN');
        assert.equal(state.audioEvents.includes('perfectBlock'), block);
        assert.ok(b.vx * face < 0);
        assert.equal(state.hitstopFrames, block ? 4 : 6);
        while (state.hitstopFrames) {
          step(empty, forward);
          assert.equal(a.facing, face);
          assert.equal(b.facing, face);
        }
      }
      if (t >= 35) {
        assert.equal(a.facing, -face);
        assert.ok((a.x - b.x) * face >= 68);
      }
    }
    assert.equal(b.health, b.maxHealth - (block ? 0 : 83));
  }
});

test('A cornered opponent keeps the original guard side regardless of player order', () => {
  for (const face of faces) for (const slot of [0, 1]) for (const id of roster) {
    const { a, b, state, forward, jump, step } = match(face, 80, id, slot);
    const wall = face === 1 ? ARENA_RIGHT : ARENA_LEFT;
    b.x = wall;
    a.x = wall - 80 * face;
    let blocks = 0;
    for (let t = 0; t <= 40; t++) {
      step(!t ? jump : t === 6 ? splash : empty, t >= 10 && t < 28 ? forward : empty);
      assert.equal(b.x, wall);
      assert.ok((b.x - a.x) * face > 0);
      if (state.hitstopFrames) {
        assert.equal(b.state, 'BLOCK_STAND');
        blocks++;
        while (state.hitstopFrames) step();
      }
    }
    assert.equal(blocks, 1);
    assert.equal(b.health, b.maxHealth);
  }
});

test('Only ticks 5 through 21 can hit and the attack ends before touchdown collision', () => {
  for (const [press, vulnerable, hit] of [[13, 34, true], [12, 34, false], [14, 35, false]] as const) {
    const { state, b, jump, step } = match(1, 192);
    step(jump);
    b.invulnFrames = vulnerable;
    for (let t = 1; t <= 40; t++) {
      step(t === press ? splash : empty);
      if (state.hitstopFrames) {
        assert.equal(t, 34);
        while (state.hitstopFrames) step();
      }
    }
    assert.equal(b.health, b.maxHealth - (hit ? 83 : 0));
  }
});

test('A projectile interrupts the dive and an airborne finish settles before the next round', () => {
  for (const result of ['projectile', 'KO', 'TIME_DRAW']) {
    const { state, a, b, jump, step } = match(1, 195);
    if (result === 'KO') b.health = 83;
    for (let t = 0; t <= 18; t++) step(!t ? jump : t === 13 ? splash : empty);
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
    for (let t = 19; t <= 26; t++) step();
    if (result === 'projectile') {
      assert.equal(a.state, 'KNOCKDOWN');
      assert.equal(a.currentMove, null);
      assert.equal(b.health, b.maxHealth);
      continue;
    }
    assert.equal(state.lastRoundOutcome?.kind, result);
    assert.ok(a.y < GROUND_Y);
    for (let i = 0; i < 44; i++) step();
    assert.equal(a.y, GROUND_Y);
    assert.equal(a.state, result === 'KO' ? 'VICTORY' : 'DEFEAT');
    for (let i = 0; i < 88; i++) step();
    assert.equal(state.phase, 'INTRO');
    assert.equal(state.fighters[0].currentMove, null);
  }
});

test('CPU Damian uses a body splash at a shorter range than the flying punch', () => {
  for (const face of faces) {
    const { state, a, b, step } = match(face, 190);
    const cpu = new CpuController(0);
    cpu.reset(8);
    for (let i = 0; i < 40 && b.health === b.maxHealth; i++) step(cpu.sampleInput(state));
    assert.equal(a.animId, 'siberianSplash');
    assert.equal(b.health, b.maxHealth - 83);
  }
});
