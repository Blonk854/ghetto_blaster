import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { COMBO_FRAMES, comboMilestone, criticalPulse, registerComboHit } from '../matchFeedback';
import { beginMove } from './commandParser';
import { ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const idle = createEmptyInput();

function ready() {
  const s = createMatchState('lorena', 'damian', 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(s, idle, idle);
  s.fighters[0].x = 823;
  s.fighters[1].x = 904;
  return s;
}

test('each clean hit updates damage once, with a stable timestamp and timer through hitstop', () => {
  const s = ready();
  const [a, b] = s.fighters;
  let lastHit = 0;
  const levels = [];
  const hits = [];
  let cancel = -1;
  for (let t = 0; t < 150; t++) {
    const input = { ...idle, a1L: t === 0, a1M: a.comboCount === 1 && a.moveHasHit && !s.hitstopFrames };
    if (a.comboCount === 2) {
      if (cancel < 0) cancel = t;
      input.down = t - cancel < 2;
      input.left = t > cancel && t - cancel <= 2;
      input.a2H = t - cancel === 2;
    }
    const hp = b.health;
    const timer = a.comboTimer;
    const frozen = s.hitstopFrames > 0;
    stepMatch(s, input, idle);
    if (frozen) assert.equal(a.comboTimer, timer);
    if (hp !== b.health) {
      lastHit = s.frameCount;
      assert.equal(a.comboTimer, COMBO_FRAMES);
      levels.push(comboMilestone(a.comboCount));
      hits.push([hp - b.health, a.comboFeedback?.scale, a.comboFeedback?.technique]);
    }
    if (a.comboCount) {
      assert.equal(a.comboFeedback?.hitFrame, lastHit);
      assert.equal(a.comboFeedback?.damage, b.maxHealth - b.health);
    }
  }
  assert.deepEqual(levels, [0, 2, 3, 3, 5, 5, 5, 8]);
  assert.deepEqual(hits, [
    [38, 100, undefined], [60, 90, 'chain'], ...Array(6).fill([18, 80, 'specialCancel']),
  ]);
  assert.equal(a.comboFeedback, undefined);
});

test('chip damage never adds to or refreshes a clean combo', () => {
  const s = ready();
  const [a, b] = s.fighters;
  registerComboHit(a, 40, s.frameCount);
  registerComboHit(a, 60, s.frameCount);
  beginMove(s, a, CHARACTERS.lorena.moves.special2);
  for (let i = 0; i < 30 && b.health === b.maxHealth; i++) {
    stepMatch(s, idle, { ...idle, right: true });
  }
  assert.ok(s.audioEvents.includes('block'));
  assert.ok(b.health < b.maxHealth);
  assert.equal(a.comboFeedback?.damage, 100);
  assert.ok(a.comboTimer > 0 && a.comboTimer < COMBO_FRAMES);
});

test('both HUD sides pulse on the warning and finish the second beat through hitstop', () => {
  const s = ready();
  for (const f of s.fighters) f.health = 1;
  for (let i = 0; i < 6; i++) {
    stepMatch(s, idle, idle);
    for (const f of s.fighters) assert.equal(criticalPulse(f, s.frameCount), 0);
  }
  stepMatch(s, idle, idle);
  assert.ok(s.audioEvents.includes('criticalHealth'));
  for (const f of s.fighters) assert.equal(criticalPulse(f, s.frameCount), 1);
  s.hitstopFrames = 26;
  for (let i = 1; i <= 26; i++) {
    stepMatch(s, idle, idle);
    assert.ok(!s.audioEvents.includes('criticalHealth'));
    for (const f of s.fighters) {
      const pulse = criticalPulse(f, s.frameCount);
      if (i === 12) assert.ok(pulse < 0.01);
      if (i === 13) assert.ok(pulse > 0.8);
      if (i === 26) assert.equal(pulse, 0);
    }
  }
});
