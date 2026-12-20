import assert from 'node:assert/strict';
import test from 'node:test';
import { createMatchState } from '../../engine/simulation';
import type { MatchState } from '../../types';
import { createCrowdAnimator } from './spectatorAnimation';

function audience() {
  const animate = createCrowdAnimator(Array.from({ length: 8 }, () => ({
    offset: 0, period: 400, pace: 5,
    idle: [0, 1, 2, 1], watch: [0], notice: [3, 3], cheer: [4, 5, 4],
  })));
  return (match: MatchState, tick: number) => {
    const frames: number[] = [];
    animate(tick, match, (_, row, frame) => { frames[row] = frame; });
    return frames;
  };
}

test('workers finish an existing gesture before responding to a hit, even across a pause', () => {
  const frames = audience();
  const match = createMatchState('lorena', 'damian', 'medium');
  frames(match, 0);
  match.fighters[1].health -= 100;
  frames(match, 1);
  assert.equal(frames(match, 12)[0], 2);
  const reaction = frames(match, 20);
  assert.equal(reaction[0], 4);
  assert.deepEqual(frames(match, 20), reaction);
  assert.ok(reaction.includes(0), 'only part of the crowd should respond');
  assert.ok(frames(match, 40).every(frame => frame === 0));
});

test('a finish draws in the whole crew at staggered times and resets on the next round', () => {
  const frames = audience();
  const match = createMatchState('lorena', 'damian', 'medium');
  const other = createMatchState('lorena', 'damian', 'medium');
  frames(match, 39);
  match.phase = 'ROUND_END';
  const starts = new Map<number, number>();
  for (let t = 40; t < 80; t++) {
    frames(match, t).forEach((frame, row) => {
      if (frame === 4 && !starts.has(row)) starts.set(row, t);
    });
    assert.ok(frames(other, t).every(frame => frame === 0));
  }
  assert.equal(starts.size, 8);
  assert.ok(new Set(starts.values()).size > 1);
  match.roundNumber++;
  match.phase = 'INTRO';
  assert.ok(frames(match, 80).every(frame => frame === 0));
});
