import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { COUNTER_FRAMES, registerComboHit } from '../matchFeedback';
import type { CharacterId, MatchState } from '../types';
import { beginMove } from './commandParser';
import { ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const idle = createEmptyInput();

function fight(left: CharacterId, right: CharacterId, gap = 110) {
  const s = createMatchState(left, right, 'medium');
  advance(s, ROUND_INTRO_FRAMES);
  s.fighters[0].x = 480 - gap / 2;
  s.fighters[1].x = 480 + gap / 2;
  return s;
}

function advance(s: MatchState, ticks: number) {
  for (let i = 0; i < ticks; i++) stepMatch(s, idle, idle);
}

test('startup and recovery bonuses exclude both ends of the active window and the first free frame', () => {
  const jab = CHARACTERS.soy.moves.a1L;
  const heavy = CHARACTERS.damian.moves.a1H;
  const recovery = heavy.startup + heavy.active;
  const end = recovery + heavy.recovery;
  for (const [tick, kind, damage, extraStun] of [
    [heavy.startup - 1, 'counter', 46, 2],
    [heavy.startup, undefined, 42, 0],
    [recovery - 1, undefined, 42, 0],
    [recovery, 'punish', 50, 4],
    [end - 1, 'punish', 50, 4],
    [end, undefined, 42, 0],
  ] as const) {
    const s = fight('soy', 'damian');
    const [a, b] = s.fighters;
    beginMove(s, a, jab);
    beginMove(s, b, heavy);
    a.stateFrame = jab.startup - 1;
    b.stateFrame = tick - 1;
    stepMatch(s, idle, idle);
    assert.equal(a.counterFeedback?.kind, kind, `tick ${tick}`);
    assert.equal(b.maxHealth - b.health, damage);
    assert.equal(b.stunFrames, jab.hitstun + extraStun);
    assert.equal(s.hitstopFrames, jab.hitstop);
    assert.equal(a.comboFeedback?.damage, damage);
    assert.equal(b.currentMove, null);
  }
  assert.equal(jab.damage, 42);
  assert.equal(jab.hitstun, 13);
});

test('a long kick punishes a missed jab from either side and the notice expires independently', () => {
  for (const mirror of [false, true]) {
    const s = mirror ? fight('dylan', 'soy', 157) : fight('soy', 'dylan', 157);
    const [jabber, kicker] = mirror ? [...s.fighters].reverse() : s.fighters;
    const jab = { ...idle, a1L: true };
    const kick = { ...idle, a2H: true };
    stepMatch(s, mirror ? kick : jab, mirror ? jab : kick);
    advance(s, CHARACTERS.dylan.moves.a2H.startup);
    assert.equal(kicker.health, kicker.maxHealth);
    assert.equal(jabber.maxHealth - jabber.health, 137);
    assert.equal(jabber.stunFrames, 30);
    assert.deepEqual(kicker.counterFeedback, { kind: 'punish', hitFrame: s.frameCount });
    advance(s, COUNTER_FRAMES - 1);
    assert.ok(kicker.counterFeedback);
    stepMatch(s, idle, idle);
    assert.equal(kicker.counterFeedback, undefined);
  }
});

test('only the interrupting kick in a flurry gets extra damage and stun', () => {
  const s = fight('lorena', 'damian', 90);
  const [a, b] = s.fighters;
  registerComboHit(a, 40, s.frameCount);
  beginMove(s, a, CHARACTERS.lorena.moves.special2);
  beginMove(s, b, CHARACTERS.damian.moves.a1H);
  advance(s, 5);
  assert.equal(b.stunFrames, 18);
  assert.equal(a.comboCount, 1, 'the counter starts a new string');
  assert.ok(!s.audioEvents.includes('combo2'));
  const first = s.frameCount;
  advance(s, 9);
  assert.equal(b.stunFrames, 16);
  advance(s, 27);
  assert.equal(a.comboCount, 5);
  assert.equal(a.comboFeedback?.damage, 26 + 4 * 24);
  assert.deepEqual(a.counterFeedback, { kind: 'counter', hitFrame: first });
});

test('projectiles read vulnerability on arrival and bonus damage can finish a round', () => {
  const s = fight('soy', 'dylan', 310);
  const [a, b] = s.fighters;
  b.health = b.trailingHealth = 90;
  beginMove(s, a, CHARACTERS.soy.moves.special1);
  advance(s, 17);
  assert.equal(s.projectiles.length, 1);
  beginMove(s, b, CHARACTERS.dylan.moves.a2H);
  advance(s, 11);
  assert.equal(a.counterFeedback?.kind, 'counter');
  assert.equal(a.comboFeedback?.damage, 90);
  assert.equal(b.health, 0);
  assert.deepEqual(s.lastRoundOutcome, { kind: 'KO', winner: 0 });
});

test('special landing recovery is punishable, ordinary jump landing is not', () => {
  for (const special of [true, false]) {
    const s = fight('dylan', 'soy', 300);
    const [a, b] = s.fighters;
    if (special) {
      const uppercut = CHARACTERS.soy.moves.special3;
      assert.ok(uppercut);
      beginMove(s, b, uppercut);
    } else {
      stepMatch(s, idle, { ...idle, up: true });
    }
    for (let i = 0; i < 90 && b.state !== 'LAND'; i++) stepMatch(s, idle, idle);
    assert.equal(b.state, 'LAND');
    a.x = b.x - 94;
    beginMove(s, a, CHARACTERS.dylan.moves.a1L);
    advance(s, CHARACTERS.dylan.moves.a1L.startup);
    assert.equal(b.maxHealth - b.health, special ? 48 : 40);
    assert.equal(a.counterFeedback?.kind, special ? 'punish' : undefined);
  }
});

test('a command grab catching startup keeps its scripted damage and hold timing', () => {
  const s = fight('damian', 'dylan', 100);
  const [a, b] = s.fighters;
  const grab = CHARACTERS.damian.moves.special3;
  assert.ok(grab?.isCommandGrab);
  beginMove(s, a, grab);
  beginMove(s, b, CHARACTERS.dylan.moves.a1H);
  advance(s, grab.startup);
  assert.equal(b.maxHealth - b.health, grab.damage);
  assert.ok(b.bodyToss);
  assert.equal(a.counterFeedback, undefined);
});

test('a knockdown earns counter damage without lengthening the knockdown', () => {
  const s = fight('damian', 'soy', 90);
  const [a, b] = s.fighters;
  const heavy = CHARACTERS.damian.moves.a1H;
  beginMove(s, a, heavy);
  advance(s, heavy.startup - 1);
  stepMatch(s, idle, { ...idle, a1L: true });
  assert.equal(a.counterFeedback?.kind, 'counter');
  assert.equal(b.maxHealth - b.health, 152);
  assert.equal(b.state, 'KNOCKDOWN');
  assert.equal(b.stunFrames, 32);
});

test('a blocked strike does not award counter damage or a notice', () => {
  const s = fight('soy', 'damian');
  const [a, b] = s.fighters;
  const punch = CHARACTERS.soy.moves.a1M;
  beginMove(s, a, punch);
  for (let t = 0; t < punch.startup; t++) stepMatch(s, idle, { ...idle, right: true });
  assert.equal(b.state, 'BLOCK_STAND');
  assert.equal(b.maxHealth - b.health, punch.chipDamage);
  assert.equal(b.stunFrames, punch.blockstun);
  assert.equal(a.counterFeedback, undefined);
});
