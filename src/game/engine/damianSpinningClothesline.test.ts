import assert from 'node:assert/strict';
import test from 'node:test';
import type { CharacterId } from '../types';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

const empty = createEmptyInput();
const roster = ['soy', 'dylan', 'damian', 'lorena'] as const;

function spin(id: CharacterId = 'soy', face: 1 | -1 = 1, distance = 105, corner = false) {
  const state = createMatchState('damian', id, 'medium');
  const [a, b] = state.fighters;
  state.phase = 'FIGHTING';
  const x = corner ? (face === 1 ? ARENA_RIGHT : ARENA_LEFT) : 480 + distance * face;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing: face, x: x - face * distance });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -face, x });
  const forward = { right: face === 1, left: face === -1 };
  stepMatch(state, { ...empty, down: true }, empty);
  stepMatch(state, { ...empty, down: true, ...forward }, empty);
  stepMatch(state, { ...empty, ...forward, a2H: true }, empty);
  assert.equal(a.currentMove?.name, 'Spinning Clothesline');
  return { state, a, b, guard: { ...empty, ...forward } };
}

test('Two Clothesline hits use separate turns and finish on tick 39 against every fighter', () => {
  for (const id of roster) for (const face of [1, -1] as const) {
    const { state, a, b } = spin(id, face);
    const held = { ...empty, a2H: true };
    for (let tick = 1; tick <= 39; tick++) {
      stepMatch(state, held, empty);
      const hits = tick < 9 ? 0 : tick < 27 ? 1 : 2;
      assert.equal(a.moveHitCount, hits);
      assert.equal(b.health, b.maxHealth - 80 * hits);
      assert.equal(a.state, tick < 39 ? 'ATTACK' : 'IDLE');
      if (tick !== 9 && tick !== 27) continue;
      assert.equal(b.state, tick === 9 ? 'HITSTUN' : 'KNOCKDOWN');
      assert.equal(state.hitstopFrames, tick === 9 ? 6 : 9);
      while (state.hitstopFrames) {
        stepMatch(state, held, empty);
        assert.equal(a.animFrame, tick === 9 ? 2 : 8);
        assert.equal(a.stateFrame, tick);
      }
    }
    assert.equal(a.comboCount, 2);
    assert.ok((b.x - a.x) * face > 105);
  }
});

test('Late contacts wait for the next sweep. Only one finishing hit is possible after a missed opener', () => {
  for (const [firstVulnerable, expected] of [
    [11, [11, 27]], [12, [15, 27]], [18, [21, 27]], [23, [23, 27]],
    [24, [27]], [29, [29]], [30, [33]], [35, [35]], [36, []],
  ] as const) {
    const { state, a, b } = spin();
    b.invulnFrames = firstVulnerable;
    const hits: number[] = [];
    for (let t = 0; t < 60; t++) {
      stepMatch(state, empty, empty);
      if (state.audioEvents.includes('hitHeavy')) {
        hits.push(a.stateFrame);
        if (a.stateFrame >= 27) assert.equal(b.state, 'KNOCKDOWN');
      }
    }
    assert.deepEqual(hits, expected);
    assert.equal(b.health, b.maxHealth - hits.length * 80);
  }
});

test('Both guarded sweeps deal chip once, with extra recovery even after blocking a late first contact', () => {
  for (const face of [1, -1] as const) for (const late of [false, true]) {
    const { state, a, b, guard } = spin('dylan', face, 85, true);
    if (late) b.invulnFrames = 27;
    const blocks: number[] = [];
    for (let tick = 1; tick <= 48; tick++) {
      stepMatch(state, empty, guard);
      if (state.audioEvents.includes('block')) {
        blocks.push(a.stateFrame);
        assert.equal(b.state, 'BLOCK_STAND');
        while (state.hitstopFrames) stepMatch(state, empty, guard);
      }
      assert.equal(a.state, tick < 48 ? 'ATTACK' : 'IDLE');
      if (tick >= 39 && tick < 48) assert.equal(a.animFrame, 0);
    }
    assert.deepEqual(blocks, late ? [27] : [9, 27]);
    assert.equal(b.health, b.maxHealth - 8 * blocks.length);
  }
});

test('An opponent can duck after the first block, avoid the extra turn and punish the recovery', () => {
  const { state, a, b, guard } = spin('dylan', 1, 94);
  for (let tick = 1; tick <= 40; tick++) {
    const input = tick <= 9 ? guard : { ...empty, down: true, a2H: tick === 31 };
    stepMatch(state, empty, input);
    while (state.hitstopFrames) stepMatch(state, empty, input);
  }
  assert.equal(b.health, b.maxHealth - 8);
  assert.equal(a.state, 'KNOCKDOWN');
  assert.ok(a.health < a.maxHealth);
});

test('A miss leaves the guard drawing vulnerable until tick 48, with no projectile armor', () => {
  const { state, a, b } = spin('soy', 1, 230);
  for (let tick = 1; tick <= 48; tick++) {
    stepMatch(state, empty, empty);
    assert.equal(a.state, tick < 48 ? 'ATTACK' : 'IDLE');
    assert.equal(b.health, b.maxHealth);
  }
  const interrupted = spin('soy', -1, 240);
  for (let t = 0; t < 27; t++) stepMatch(interrupted.state, empty, empty);
  interrupted.state.projectiles.push({
    id: interrupted.state.nextEntityId++, ownerSlot: 1, x: interrupted.a.x - 5, y: GROUND_Y - 84, vx: 5,
    radius: 14, damage: 65, chipDamage: 5, hitstun: 12, blockstun: 8, color: '#fff', coreColor: '#fff', framesLeft: 5,
  });
  stepMatch(interrupted.state, empty, empty);
  assert.equal(interrupted.a.state, 'HITSTUN');
  assert.equal(interrupted.a.health, interrupted.a.maxHealth - 65);
});

test('A delayed rear approach is launched away from Damian on the extra turn in either facing', () => {
  for (const face of [1, -1] as const) {
    const { state, a, b } = spin('lorena', face, 225);
    for (let i = 0; i < 24; i++) stepMatch(state, empty, empty);
    b.x = a.x - face * 131;
    for (let i = 0; i < 3; i++) stepMatch(state, empty, empty);
    assert.equal(a.facing, face);
    assert.equal(b.vx, -11 * face);
    assert.equal(b.state, 'KNOCKDOWN');
    assert.equal(b.health, b.maxHealth - 80);
  }
});

test('Either turn can finish a round in the corner without a stray hit after reset', () => {
  for (const id of roster) for (const face of [1, -1] as const) for (const health of [80, 160]) {
    const { state, a, b } = spin(id, face, 101, true);
    b.health = health;
    for (let t = 0; t < 40 && state.phase === 'FIGHTING'; t++) stepMatch(state, empty, empty);
    assert.equal(state.lastRoundOutcome?.kind, 'KO');
    assert.equal(a.moveHitCount, health / 80);
    assert.equal(a.state, 'VICTORY');
    assert.equal(b.health, 0);
    for (let t = 0; t < 140; t++) stepMatch(state, empty, empty);
    assert.equal(state.phase, 'INTRO');
    assert.equal(state.p1Rounds, 1);
    assert.ok(state.fighters.every(f => f.health === f.maxHealth && !f.currentMove));
  }
});

test('Time over ends the spin even while the extra turn is active', () => {
  const { state, a } = spin('dylan', 1, 240);
  for (let t = 0; t < 27; t++) stepMatch(state, empty, empty);
  state.timerSeconds = 1;
  state.timerSubFrame = 59;
  stepMatch(state, empty, empty);
  assert.equal(state.lastRoundOutcome?.kind, 'TIME_DRAW');
  assert.equal(a.animId, 'defeat');
});

test('CPU Damian uses a heavy quarter-circle to catch a grounded walk-in from midrange', () => {
  for (const face of [1, -1] as const) {
    const state = createMatchState('soy', 'damian', 'hard');
    state.phase = 'FIGHTING';
    const [player, cpu] = state.fighters;
    Object.assign(cpu, { state: 'IDLE', animId: 'idle', x: 480, facing: face });
    Object.assign(player, { state: 'WALK_FWD', animId: 'walkForward', x: 480 + face * 195, facing: -face });
    const ai = new CpuController(1);
    ai.reset(8);
    for (let t = 0; t < 30; t++) {
      stepMatch(state, { ...empty, left: face === 1, right: face === -1 }, ai.sampleInput(state));
    }
    assert.equal(cpu.animId, 'spinningClothesline');
    assert.equal(player.health, player.maxHealth - 80);
  }
});
