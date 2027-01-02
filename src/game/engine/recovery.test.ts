import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import type { CharacterId, InputState } from '../types';
import { beginMove } from './commandParser';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const idle = createEmptyInput();
const sweep = { ...idle, down: true, a2H: true };
const quick = { ...idle, a1L: true };
const delay = { ...idle, a2L: true };
const retreat = { ...quick, right: true };
const roster = ['soy', 'dylan', 'lorena', 'damian'] as const;

function fight(id: CharacterId, side = 1, gap = 105) {
  const s = createMatchState('lorena', id, 'medium');
  const [a, b] = s.fighters;
  function step(defense = idle, attack = idle) { stepMatch(s, attack, defense); }
  for (let t = 0; t < ROUND_INTRO_FRAMES; t++) step();
  a.x = 480 - side * gap / 2;
  b.x = 480 + side * gap / 2;
  a.facing = side === 1 ? 1 : -1;
  b.facing = side === 1 ? -1 : 1;
  return { s, a, b, step };
}

function runSweep(id: CharacterId, key: InputState, offset = 0, side = 1) {
  const { s, b, step } = fight(id, side);
  let impact = -1, rise = -1, free = -1, plants = 0;
  const poses: number[] = [];
  let start = 0;
  for (let t = 0; t < 145; t++) {
    step(t === offset ? key : idle, t === 0 ? sweep : idle);
    if (s.audioEvents.includes('bodyFall')) {
      assert.equal(impact, -1);
      impact = t;
      start = b.x;
    }
    if (s.audioEvents.includes('getUp')) {
      assert.equal(rise, -1);
      rise = t;
    }
    if (s.audioEvents.includes('footPlant')) plants++;
    if (b.state === 'WAKEUP') poses.push(b.animFrame);
    if (rise >= 0 && b.state !== 'WAKEUP') {
      free = t;
      break;
    }
  }
  assert.ok(impact > 0 && rise > impact);
  assert.equal(free - rise, 15);
  assert.equal(plants, 1);
  assert.equal(b.state, 'IDLE');
  assert.equal(b.recovery, undefined);
  assert.equal(b.y, GROUND_Y);
  return { impact, free, poses, travel: b.x - start, notice: b.defenseFeedback?.kind };
}

test('timing choices preserve every wake-up pose and plant on all four fighters in either direction', () => {
  for (const id of roster) for (const side of [1, -1]) {
    const base = runSweep(id, idle, 0, side);
    const back = { ...quick, left: side < 0, right: side > 0 };
    for (const [key, shift, notice] of [
      [quick, -8, 'quickRise'], [back, 0, 'backRise'], [delay, 12, 'delayedRise'],
    ] as const) {
      const result = runSweep(id, key, base.impact + 2, side);
      assert.equal(result.free - base.free, shift, id);
      assert.equal(result.notice, notice);
      assert.deepEqual(result.poses, base.poses);
      assert.ok(Math.abs(result.travel - (key === back ? 72 * side : 0)) < 1e-6);
    }
  }
});

test('five early and seven late ticks are inclusive for painted falls and airborne landings', () => {
  for (const id of roster) {
    const base = runSweep(id, idle);
    for (const delta of [-6, -5, 0, 7, 8]) {
      const result = runSweep(id, quick, base.impact + delta);
      assert.equal(result.free - base.free, delta < -5 || delta > 7 ? 0 : -8, id + ' ' + delta);
    }
  }
});

test('a held key cannot select recovery, the first valid tap wins and it does not buffer a kick', () => {
  const { b, step } = fight('lorena');
  step(idle, sweep);
  for (let i = 0; i < 80 && b.recovery?.impact === undefined; i++) {
    step(b.state === 'KNOCKDOWN' ? quick : idle);
  }
  assert.ok(b.recovery?.impact);
  assert.equal(b.recovery.choice, undefined);
  step(delay);
  assert.equal(b.recovery.choice, 'delayedRise');
  assert.equal(b.inputBuffer.normal, null);
  assert.equal(b.kickMashCount, 0);
  step(retreat);
  assert.equal(b.recovery.choice, 'delayedRise');
});

test('back rise stops at either wall without moving the other fighter', () => {
  for (const side of [1, -1]) {
    const { a, b, step } = fight('dylan', side);
    const wall = side > 0 ? ARENA_RIGHT : ARENA_LEFT;
    b.x = wall - 18 * side;
    a.x = b.x - 105 * side;
    const start = a.x;
    step(idle, sweep);
    for (let t = 0; t < 90; t++) {
      step(b.recovery?.impact === b.stateFrame ? { ...quick, left: side < 0, right: side > 0 } : idle);
      assert.ok(b.x >= ARENA_LEFT && b.x <= ARENA_RIGHT);
    }
    assert.ok(Math.abs(b.x - wall) < 1e-6);
    assert.equal(a.x, start);
  }
});

test('throws force their regular recovery and lethal strikes never grant a wake-up choice', () => {
  for (const ko of [false, true]) {
    const { s, b, step } = fight('dylan', 1, 78);
    if (ko) b.health = 1;
    step(idle, ko ? sweep : { ...idle, right: true, a1M: true });
    let slammed = false, woke = false;
    for (let i = 0; i < 105; i++) {
      step(b.state === 'KNOCKDOWN' && i % 2 === 0 ? retreat : idle);
      assert.equal(b.recovery, undefined);
      assert.equal(b.defenseFeedback, undefined);
      if (s.audioEvents.includes('slam')) slammed = true;
      if (b.state === 'WAKEUP') woke = true;
    }
    assert.equal(slammed, !ko);
    assert.equal(woke, !ko);
    assert.equal(b.health === 0, ko);
  }
});

test('the last locked frame is protected and first-frame timing matters for strikes and projectiles', () => {
  for (const shot of [true, false]) for (const guard of ['none', 'held', 'timed']) {
    const { s, a, b, step } = fight('dylan');
    Object.assign(b, { state: 'KNOCKDOWN', animId: 'knockdown', stunFrames: 1 });
    const back = { ...idle, right: true };
    for (let i = 0; i <= 13; i++) step(guard === 'held' || (guard === 'timed' && i === 13) ? back : idle);
    if (shot) {
      s.projectiles.push({
        id: 1, ownerSlot: 0, x: b.x, y: GROUND_Y - 90, vx: 1, radius: 15, damage: 70,
        chipDamage: 5, hitstun: 18, blockstun: 12, color: '#fff', coreColor: '#fff', framesLeft: 5,
      });
    } else {
      const punch = CHARACTERS.lorena.moves.a1M;
      beginMove(s, a, punch);
      a.stateFrame = punch.startup - 1;
    }
    const input = guard === 'none' ? idle : back;
    step(input);
    assert.equal(b.state, 'WAKEUP');
    assert.equal(b.health, b.maxHealth);
    assert.equal(s.hitstopFrames, 0);
    step(input);
    assert.equal(b.state, guard === 'none' ? 'HITSTUN' : 'BLOCK_STAND');
    assert.equal(s.audioEvents.includes('perfectBlock'), guard === 'timed');
  }
});

test('a buffered special starts on the first free frame even after a side switch while down', () => {
  for (const crossed of [false, true]) {
    const { a, b, step } = fight('soy');
    Object.assign(b, { state: 'KNOCKDOWN', animId: 'knockdown', stunFrames: 1 });
    if (crossed) a.x = b.x + 105;
    for (let i = 0; i <= 10; i++) step();
    const forward = { ...idle, left: !crossed, right: crossed };
    step(forward);
    step({ ...idle, down: true });
    step({ ...forward, down: true, a1H: true });
    step();
    assert.equal(b.state, 'WAKEUP');
    step();
    assert.equal(b.currentMove?.id, 'special3');
    assert.equal(b.facing, crossed ? 1 : -1);
    assert.equal(b.stateFrame, 0);
    assert.equal(b.defenseFeedback?.kind, 'reversal');
  }
});

test('CPU varies its rise with room and never retreats into the wall', () => {
  const { s, a, b } = fight('dylan');
  Object.assign(b, { state: 'KNOCKDOWN', stateFrame: 12, recovery: { impact: 9 } });
  for (const corner of [true, false]) {
    b.x = corner ? ARENA_RIGHT : 500;
    a.x = b.x - 104;
    const choices = new Set();
    for (let i = 1; i <= 100; i++) {
      const cpu = new CpuController();
      cpu.reset(i * 7919);
      const input = cpu.sampleInput(s);
      choices.add(input.a2L ? 'delay' : input.right ? 'back' : input.a1L ? 'quick' : 'normal');
    }
    assert.equal(choices.has('back'), !corner);
    assert.equal(choices.size, corner ? 3 : 4);
  }
});
