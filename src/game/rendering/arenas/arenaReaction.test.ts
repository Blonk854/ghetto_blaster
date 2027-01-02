import assert from 'node:assert/strict';
import test from 'node:test';
import { STAGE_WIDTH } from '../../engine/constants';
import { groundContact } from '../../engine/groundEffects';
import { createMatchState } from '../../engine/simulation';
import { arenaReaction, stagePulse } from './arenaReaction';
import { createCrowdAnimator } from './spectatorAnimation';

function fight() {
  const match = createMatchState('lorena', 'damian', 'medium');
  match.phase = 'FIGHTING';
  arenaReaction(match, 0);
  return match;
}

test('a rapid combo lets a cheer reach its peak, then a finish takes over', () => {
  const match = fight();
  const [attacker, target] = match.fighters;
  for (let hit = 3; hit <= 6; hit++) {
    attacker.comboCount = hit;
    target.health -= 10;
    const t = 1 + (hit - 3) * 6;
    const pulse = stagePulse(match, t)!;
    assert.equal(pulse.bursts.length, 1);
    assert.equal(pulse.bursts[0].age, t - 1);
    assert.deepEqual(stagePulse(match, t), pulse);
  }
  match.phase = 'ROUND_END';
  const finish = stagePulse(match, 20)!;
  assert.deepEqual(finish.bursts.map(b => b.age), [19, 0]);
  assert.equal(finish.light, finish.bursts[0].light);
  assert.equal(arenaReaction(match, 20).reaction?.cue, 'finish');
  assert.ok(stagePulse(match, 100));
  assert.equal(stagePulse(match, 114), undefined);
});

test('both contacts in a double slam send up particles without adding light levels', () => {
  const match = fight();
  groundContact(match, match.fighters[1], 'slam');
  stagePulse(match, 5);
  groundContact(match, match.fighters[1], 'slam');
  stagePulse(match, 36);
  match.audioEvents = [];
  match.groundImpacts[0].age = 10;
  const pulse = stagePulse(match, 46)!;
  assert.deepEqual(pulse.bursts.map(b => b.age), [41, 10]);
  assert.equal(pulse.light, Math.max(...pulse.bursts.map(b => b.light)));
});

test('clashes originate at contact and never leak across matches, rounds or rewinds', () => {
  const match = fight();
  match.strikeSources = [{ collision: 'energyClash', x: 240 }];
  match.audioEvents = ['projectileClash'];
  assert.equal(stagePulse(match, 12)?.bursts[0].position, 240 / STAGE_WIDTH);
  assert.equal(stagePulse(fight(), 12), undefined);
  match.audioEvents = [];
  assert.equal(stagePulse(match, 1), undefined);
  match.fighters[0].health -= 100;
  assert.ok(stagePulse(match, 2));
  match.roundNumber++;
  assert.equal(stagePulse(match, 3), undefined);
});

test('small hits and draws leave the stage quiet', () => {
  const match = fight();
  match.fighters[1].health -= 5;
  assert.equal(stagePulse(match, 1), undefined);
  match.fighters[1].health -= 100;
  assert.ok(stagePulse(match, 2));
  match.phase = 'ROUND_END';
  match.lastRoundOutcome = { kind: 'TIME_DRAW' };
  assert.equal(stagePulse(match, 3), undefined);
  assert.equal(arenaReaction(match, 3).reaction?.cue, 'draw');
});

test('both spectator layers see the same peak and reduced motion hides accents even while paused', () => {
  const match = fight();
  match.fighters[1].x = STAGE_WIDTH / 2;
  const layers = [0, 1].map(() => createCrowdAnimator([{
    x: 836, offset: 0, period: 400, pace: 5, idle: [0], watch: [0], notice: [1], cheer: [2, 3, 2],
  }]));
  const sample = (t: number) => {
    const values: number[] = [];
    for (const layer of layers) layer(t, match, (_, __, ___, accent) => values.push(accent));
    return values;
  };
  match.phase = 'ROUND_END';
  arenaReaction(match, 7, false);
  sample(7);
  const accents = sample(23);
  assert.ok(accents[0] > 0);
  assert.equal(accents[0], accents[1]);
  arenaReaction(match, 23, true);
  assert.deepEqual(sample(23), [0, 0]);
  assert.equal(stagePulse(match, 23), undefined);
});
