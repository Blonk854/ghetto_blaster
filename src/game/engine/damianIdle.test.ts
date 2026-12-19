import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

test('Damian idle fits the atlas and cycles through three poses in 42 ticks', () => {
  const meta = animationFor('damian', 'idle');
  const png = readFileSync('public/assets/animations/damian/idle.png');
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.deepEqual(Array.from({ length: meta.frameCount }, (_, i) => frameTicks(meta, i)), [14, 7, 14, 7]);
  const state = createMatchState('damian', 'soy', 'medium');
  const [damian] = state.fighters;
  const empty = createEmptyInput();
  for (let tick = 0; tick < ROUND_INTRO_FRAMES; tick++) stepMatch(state, empty, empty);
  const startX = damian.x;
  for (let tick = 0; tick < 84; tick++) {
    assert.equal(damian.animId, 'idle');
    assert.equal(damian.animFrame, [0, 0, 1, 2, 2, 3][Math.floor(tick / 7) % 6]);
    assert.equal(damian.x, startX);
    assert.equal(damian.y, GROUND_Y);
    stepMatch(state, empty, empty);
  }
});

test('Damian can jab from any idle pose and returns to low guard', () => {
  const empty = createEmptyInput();
  for (const offset of [0, 14, 21, 35]) {
    const state = createMatchState('damian', 'soy', 'medium');
    const [damian] = state.fighters;
    for (let t = 0; t < ROUND_INTRO_FRAMES + offset; t++) stepMatch(state, empty, empty);
    stepMatch(state, { ...empty, a1L: true }, empty);
    assert.equal(damian.animId, 'attack1L');
    assert.equal(damian.animFrame, 0);
    for (let t = 0; t < 17; t++) stepMatch(state, empty, empty);
    assert.equal(damian.animId, 'idle');
    assert.equal(damian.animFrame, 0);
  }
});
