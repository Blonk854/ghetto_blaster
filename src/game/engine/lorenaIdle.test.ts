import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

test('Lorena idle keeps the guard pivot and seven-tick poses across five bounces', () => {
  const meta = animationFor('lorena', 'idle');
  const png = readFileSync('public/assets/animations/lorena/idle-v2.png');
  assert.deepEqual([meta.frameWidth, meta.frameHeight, meta.footPivotX, meta.footPivotY], [192, 200, 96, 184]);
  assert.equal(meta.loop, true);
  assert.equal(meta.frameCount, 20);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (let i = 0; i < meta.frameCount; i++) assert.equal(frameTicks(meta, i), 7);
});

test('Lorena loops in place, can jab during the blink and returns to open-eyed guard', () => {
  const empty = createEmptyInput();
  const state = createMatchState('lorena', 'damian', 'medium');
  const [lorena] = state.fighters;
  for (let tick = 0; tick < ROUND_INTRO_FRAMES; tick++) stepMatch(state, empty, empty);
  const startX = lorena.x;
  const loopTicks = 20 * 7;
  const blinkTick = 19 * 7;
  for (let tick = 0; tick < loopTicks + blinkTick; tick++) {
    assert.equal(lorena.animId, 'idle');
    assert.equal(lorena.animFrame, Math.floor(tick / 7) % 20);
    assert.equal(lorena.x, startX);
    assert.equal(lorena.y, GROUND_Y);
    stepMatch(state, empty, empty);
  }
  assert.equal(lorena.animFrame, 19);
  stepMatch(state, { ...empty, a1L: true }, empty);
  assert.equal(lorena.animId, 'attack1L');
  assert.equal(lorena.animFrame, 0);
  for (let tick = 0; tick < 14; tick++) stepMatch(state, empty, empty);
  assert.equal(lorena.animId, 'idle');
  assert.equal(lorena.animFrame, 0);
});
