import assert from 'node:assert/strict';
import test from 'node:test';
import { CrowdTracker } from './crowd';
import { createMatchState, stepMatch } from './engine/simulation';
import { createEmptyInput } from './engine/inputs';

test('a clash draws attention to the actual collision and armour gets a gasp', () => {
  const state = createMatchState('soy', 'damian', 'medium');
  state.phase = 'FIGHTING';
  const tracker = new CrowdTracker();
  tracker.observe(state, 0);
  state.audioEvents = ['projectileClash'];
  state.strikeSources = [{ collision: 'energyClash', x: 240 }];
  assert.deepEqual(tracker.observe(state, 1), { cue: 'cheer', position: 0.25 });
  assert.equal(tracker.observe(state, 1), undefined);
  state.audioEvents = ['armor'];
  state.fighters[1].health -= 12;
  assert.equal(tracker.observe(state, 2)?.cue, 'gasp');
});

test('a throw builds from catch to slam even if the renderer skips the landing tick', () => {
  const state = createMatchState('lorena', 'damian', 'medium');
  const audio = new CrowdTracker();
  const visual = new CrowdTracker();
  const sound = [], gestures = [];
  const idle = createEmptyInput();
  for (let i = 0; i < 96; i++) stepMatch(state, idle, idle);
  state.fighters[0].x = 435;
  state.fighters[1].x = 515;
  for (let t = 0; t < 90; t++) {
    stepMatch(state, { ...idle, right: t === 21, a1M: t === 21 }, idle);
    const cue = audio.observe(state);
    if (cue) sound.push(cue.cue);
    if (state.audioEvents.includes('slam')) continue;
    const frame = visual.observe(state);
    if (frame) gestures.push(frame.cue);
  }
  assert.deepEqual(sound, ['gasp', 'roar']);
  assert.deepEqual(gestures, sound);
});

test('chip, a counter, low health and a draw give distinct responses', () => {
  const state = createMatchState('lorena', 'damian', 'medium');
  const tracker = new CrowdTracker();
  const [a, b] = state.fighters;
  state.phase = 'FIGHTING';
  a.comboCount = 4;
  tracker.observe(state, 0);
  b.state = 'BLOCK_STAND';
  b.health -= 10;
  assert.equal(tracker.observe(state, 1), undefined);
  a.health -= 30;
  assert.equal(tracker.observe(state, 2)?.cue, 'glance');
  a.health = 75;
  assert.equal(tracker.observe(state, 3)?.cue, 'roar');
  state.phase = 'ROUND_END';
  state.lastRoundOutcome = { kind: 'TIME_DRAW' };
  assert.equal(tracker.observe(state, 4)?.cue, 'draw');
  state.phase = 'MATCH_OVER';
  assert.equal(tracker.observe(state, 5), undefined);
});
