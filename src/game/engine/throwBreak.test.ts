import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { atomicDrop, doubleRussianSuplex } from '../damianThrows';
import { dylanThrow } from '../dylanThrows';
import type { CharacterId } from '../types';
import { beginMove } from './commandParser';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const idle = createEmptyInput();
const reach = { ...idle, right: true, a1M: true };
const tech = { ...idle, left: true, a1M: true };
const heavy = { ...idle, right: true, a1H: true };
const roster = ['soy', 'dylan', 'lorena', 'damian'] as const;

function fight(attacker: CharacterId, defender: CharacterId, slot: 0 | 1 = 0) {
  const s = slot ? createMatchState(defender, attacker, 'medium') : createMatchState(attacker, defender, 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(s, idle, idle);
  const a = s.fighters[slot], b = s.fighters[1 - slot];
  a.x = 441;
  b.x = 519;
  a.facing = 1;
  b.facing = -1;
  const step = (attack = idle, defense = idle) => slot ? stepMatch(s, defense, attack) : stepMatch(s, attack, defense);
  const advance = (n: number) => { for (let i = 0; i < n; i++) step(); };
  return { s, a, b, step, advance };
}

test('all ground throws can be teched on contact or through the fifth frozen frame, even at one HP', () => {
  for (const id of roster) for (const slot of [0, 1] as const) for (const delay of [0, 1, 5]) {
    const { s, a, b, step, advance } = fight(id, 'soy', slot);
    b.health = b.trailingHealth = 1;
    step(reach);
    const startup = a.currentMove!.startup;
    advance(startup + delay - 1);
    if (delay) {
      assert.ok(s.throwWindow);
      assert.equal(a.comboCount, 0);
      assert.equal(b.health, 1);
    }
    step(idle, delay === 1 ? heavy : tech);
    assert.equal(s.phase, 'FIGHTING');
    assert.equal(s.throwWindow, undefined);
    assert.equal(b.health, 1);
    assert.equal(b.defenseFeedback?.kind, 'throwTech');
    assert.ok(s.audioEvents.includes('throwBreak'));
    assert.ok(s.effects.some(fx => fx.kind === 'throwBreak'));
    for (const f of s.fighters) {
      assert.equal(f.state, 'THROW_BREAK');
      assert.equal(f.bodyToss, undefined);
      assert.equal(f.pendingFall, undefined);
      assert.equal(f.currentMove, null);
      assert.equal(f.inputBuffer.normal, null);
      assert.equal(f.comboCount, 0);
      assert.equal(f.y, GROUND_Y);
    }
    advance(s.hitstopFrames + 9);
    assert.deepEqual([a.state, b.state], ['THROW_BREAK', 'THROW_BREAK']);
    step();
    assert.deepEqual([a.state, b.state], ['IDLE', 'IDLE']);
    assert.equal(b.x - a.x, 152);
    assert.equal(s.groundImpacts.length, 0);
    assert.equal(s.roundHistory.length, 0);
  }
});

test('the sixth frame is too late and holding an old punch, a diagonal or a neutral punch cannot tech', () => {
  for (const input of [idle, tech, { ...tech, down: true }, { ...idle, a1M: true }]) {
    const { s, a, b, step, advance } = fight('dylan', 'soy');
    step(reach);
    advance(2);
    if (input === tech) b.prevInput = { ...tech };
    for (let i = 0; i < 5; i++) step(idle, input);
    step(idle, heavy);
    assert.equal(b.maxHealth - b.health, 115);
    assert.equal(a.comboFeedback?.damage, 115);
    assert.equal(a.comboCount, 1);
    assert.equal(b.defenseFeedback, undefined);
    assert.ok(b.bodyToss);
  }
});

test('simultaneous throws split both fighters at either wall without crossing or granting slot priority', () => {
  for (const wall of [ARENA_LEFT, ARENA_RIGHT]) for (const slot of [0, 1] as const) {
    const { s, a, b, step, advance } = fight('dylan', 'damian', slot);
    a.x = wall === ARENA_LEFT ? wall : wall - 78;
    b.x = a.x + 78;
    step(reach, tech);
    advance(2);
    assert.equal(s.audioEvents.filter(cue => cue === 'throwBreak').length, 1);
    for (const f of s.fighters) {
      assert.equal(f.defenseFeedback?.kind, 'throwTech');
      assert.equal(f.health, f.maxHealth);
    }
    for (let i = 0; i < 15; i++) {
      step();
      assert.ok(a.x >= ARENA_LEFT && a.x < b.x && b.x <= ARENA_RIGHT);
    }
    assert.equal(b.x - a.x, 152);
  }
});

test('late escapes keep the damage, cancel remaining hold events and give six frames of advantage', () => {
  for (const [grab, end, damage] of [
    [heavy, 54, 120], [reach, 20, 95], [tech, 19, 110],
  ] as const) for (const slot of [0, 1] as const) for (const tick of [12, end - 1, end]) {
    const { s, a, b, step, advance } = fight('damian', 'lorena', slot);
    step(grab);
    const move = a.currentMove!;
    advance(tick + move.hitstop - 1);
    step(idle, tech);
    assert.equal(b.maxHealth - b.health, damage);
    assert.equal(a.comboFeedback?.damage ?? 0, tick < 45 ? damage : 0);
    if (tick === end) {
      assert.equal(b.defenseFeedback, undefined);
      assert.equal(a.state, 'ATTACK');
      continue;
    }
    assert.equal(b.defenseFeedback?.kind, 'grabEscape');
    assert.equal(b.bodyToss, undefined);
    assert.equal(b.pendingFall, undefined);
    assert.equal(b.y, GROUND_Y);
    advance(s.hitstopFrames + 8);
    assert.deepEqual([a.state, b.state], ['THROW_BREAK', 'IDLE']);
    assert.equal(a.stunFrames, 6);
    for (let i = 0; i < 65; i++) {
      step();
      assert.ok(!s.audioEvents.some(cue => ['land', 'bite', 'hitLight', 'slam'].includes(cue)));
    }
    assert.equal(a.state, 'IDLE');
    assert.equal(s.groundImpacts.length, 0);
    assert.equal(b.maxHealth - b.health, damage);
  }
});

test('motion grabs and air throws bypass both escape windows', () => {
  const moves = CHARACTERS.damian.moves;
  for (const move of [moves.special2, moves.special3, atomicDrop, doubleRussianSuplex, dylanThrow('a1M', true)]) {
    assert.ok(move?.isCommandGrab);
    const { s, a, b, advance, step } = fight(move.isAirGrab ? 'dylan' : 'damian', 'soy');
    if (move.isAirGrab) {
      a.y = b.y = GROUND_Y - 110;
      b.state = 'JUMP';
    }
    beginMove(s, a, move);
    advance(move.startup);
    assert.equal(s.throwWindow, undefined, move.name);
    assert.equal(b.maxHealth - b.health, move.damage, move.name);
    step(idle, tech);
    assert.equal(b.defenseFeedback, undefined);
  }
});

test('a whiffed throw in recovery cannot tech the punish', () => {
  const { s, a, b, step, advance } = fight('soy', 'dylan');
  beginMove(s, b, dylanThrow('a1M', false));
  b.stateFrame = 4;
  step(reach);
  advance(2);
  assert.equal(s.throwWindow, undefined);
  assert.equal(a.comboCount, 1);
  step(idle, tech);
  assert.equal(b.maxHealth - b.health, 120);
  assert.equal(b.defenseFeedback, undefined);
});

test('a projectile interrupting the catch resolves both hits and leaves no escape window', () => {
  const { s, a, b, step, advance } = fight('damian', 'soy');
  step(heavy);
  advance(2);
  a.health = b.health = 1;
  s.projectiles.push({
    id: 1, ownerSlot: 1, x: a.x, y: GROUND_Y - 90, vx: -1, radius: 10,
    damage: 60, chipDamage: 5, hitstun: 16, blockstun: 12, framesLeft: 3,
    color: '#fff', coreColor: '#fff',
  });
  step();
  assert.equal(s.throwWindow, undefined);
  assert.equal(b.bodyToss, undefined);
  assert.deepEqual(s.roundHistory, [{ kind: 'DOUBLE_KO' }]);
  assert.deepEqual([a.health, b.health], [0, 0]);
});

test('a last-second throw resolves KO before timeout, while a tech preserves the draw', () => {
  for (const escape of [true, false]) {
    const { s, a, b, step, advance } = fight('soy', 'dylan');
    a.health = b.health = 1;
    step(reach);
    step();
    s.timerSeconds = 1;
    s.timerSubFrame = 59;
    advance(5);
    assert.equal(s.phase, 'FIGHTING');
    step(idle, escape ? tech : idle);
    assert.deepEqual(s.roundHistory, [escape ? { kind: 'TIME_DRAW' } : { kind: 'KO', winner: 0 }]);
    assert.equal(a.comboCount, escape ? 0 : 1);
    if (!escape) assert.equal(a.comboFeedback?.damage, 1);
  }
});

test('CPU attempts use a fresh throw input, with one chance per catch scaled by difficulty', () => {
  const { s, step, advance } = fight('dylan', 'soy');
  step(reach);
  advance(2);
  const counts = [];
  for (const difficulty of ['easy', 'medium', 'hard'] as const) {
    let successes = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const cpu = new CpuController();
      cpu.reset(seed * 7919);
      const state = { ...s, difficulty };
      for (let i = 1; i <= 5; i++) {
        const input = cpu.sampleInput(state);
        if (input.a1M) {
          assert.equal(i, 5);
          assert.ok(input.left);
          successes++;
        }
        state.frameCount++;
      }
    }
    counts.push(successes);
  }
  assert.ok(0 < counts[0] && counts[0] < counts[1] && counts[1] < counts[2] && counts[2] < 80);
});
