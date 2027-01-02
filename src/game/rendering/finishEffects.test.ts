import assert from 'node:assert/strict';
import test from 'node:test';
import { createMatchCamera, stepMatchCamera } from '../engine/camera';
import { beginMove, CHARACTERS } from '../engine/commandParser';
import { GROUND_Y, ROUND_INTRO_FRAMES } from '../engine/constants';
import { createEmptyInput } from '../engine/inputs';
import { triggerScreenShakePreset } from '../engine/screenShake';
import { createMatchState, stepMatch } from '../engine/simulation';
import { celebratingFighter, knockoutBeat } from './finishEffects';

const idle = createEmptyInput();

test('a final blow tracks the contact through hitstop and expires on the presentation clock', () => {
  const s = createMatchState('dylan', 'soy', 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(s, idle, idle);
  s.p1Rounds = 1;
  const [a, b] = s.fighters;
  b.health = 1;
  b.x = a.x + 103;
  const camera = createMatchCamera(s);
  beginMove(s, a, CHARACTERS.dylan.moves.a1H);
  for (let i = 0; i < 30 && !s.audioEvents.includes('ko'); i++) {
    stepMatch(s, idle, idle);
    stepMatchCamera(camera, s);
  }
  const spark = s.hitsparks.find(p => p.kind === 'flare')!;
  const focus = { x: spark.x, y: spark.y };
  assert.deepEqual(knockoutBeat(s)?.centers, [focus]);
  for (let age = 0; age < s.shake.totalFrames; age++) {
    const beat = knockoutBeat(s, camera.impact);
    assert.deepEqual(beat, { age, centers: [focus] });
    assert.deepEqual(knockoutBeat(s, camera.impact), beat);
    stepMatchCamera(camera, s);
  }
  assert.ok(s.hitstopFrames);
  assert.equal(knockoutBeat(s, camera.impact), undefined);
});

test('a double suplex KO waits through the catch and first slam, then starts at the second mark', () => {
  const s = createMatchState('damian', 'dylan', 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(s, idle, idle);
  s.p1Rounds = 1;
  const [a, b] = s.fighters;
  a.x = 250;
  b.x = 326;
  b.health = 1;
  beginMove(s, a, CHARACTERS.damian.moves.doubleRussianSuplex!);
  let slams = 0;
  for (let i = 0; i < 130; i++) {
    stepMatch(s, idle, idle);
    if (s.audioEvents.includes('slam')) slams++;
    if (slams < 2) {
      assert.equal(knockoutBeat(s), undefined);
      assert.equal(celebratingFighter(s), undefined);
    } else {
      assert.ok(s.audioEvents.includes('ko'));
      assert.ok(s.phaseFrame > 40);
      assert.deepEqual(knockoutBeat(s), { age: 0, centers: [{ x: s.groundImpacts[0].x, y: GROUND_Y }] });
      return;
    }
  }
  assert.fail('missing final slam');
});

test('double knockouts get two centers and no winner spotlight', () => {
  const s = createMatchState('soy', 'lorena', 'medium');
  s.phase = 'ROUND_END';
  s.lastRoundOutcome = { kind: 'DOUBLE_KO' };
  triggerScreenShakePreset(s.shake, 'ko');
  assert.deepEqual(knockoutBeat(s)?.centers.map(p => p.x), s.fighters.map(f => f.x));
  assert.equal(celebratingFighter(s), undefined);
  s.phase = 'MATCH_OVER';
  s.winnerSlot = 'DRAW';
  assert.equal(knockoutBeat(s), undefined);
  assert.equal(celebratingFighter(s), undefined);
});

test('timeout and match winner lighting follows the grounded winner on either side', () => {
  for (const winner of [0, 1] as const) {
    const s = createMatchState('lorena', 'damian', 'medium');
    const f = s.fighters[winner];
    f.state = 'VICTORY';
    s.phase = 'ROUND_END';
    triggerScreenShakePreset(s.shake, 'ko');
    s.lastRoundOutcome = { kind: 'TIME_DRAW' };
    assert.equal(celebratingFighter(s), undefined);
    assert.equal(knockoutBeat(s), undefined);
    s.lastRoundOutcome = { kind: 'TIME_OVER', winner };
    assert.equal(knockoutBeat(s), undefined);
    f.y = GROUND_Y - 30;
    assert.equal(celebratingFighter(s), undefined);
    f.y = GROUND_Y;
    assert.equal(celebratingFighter(s), f);
    s.phase = 'MATCH_OVER';
    s.winnerSlot = winner;
    assert.equal(celebratingFighter(s), f);
    s.phase = 'INTRO';
    assert.equal(celebratingFighter(s), undefined);
  }
});
