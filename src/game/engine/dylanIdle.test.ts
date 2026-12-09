import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

function readPngDims(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('Dylan idle metadata matches 2x PNG atlas without altering other fighters', () => {
  const meta = animationFor('dylan', 'idle');
  assert.equal(meta.frameCount, 4);
  assert.equal(meta.frameDuration, 7);
  assert.equal(meta.loop, true);
  assert.equal(meta.frameWidth, 192);
  assert.equal(meta.frameHeight, 200);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 184);

  const png = readPngDims('public/assets/animations/dylan/idle.png');
  assert.equal(png.width, 192 * SPRITE_BAKE_SCALE * 4);
  assert.equal(png.height, 200 * SPRITE_BAKE_SCALE);

  // Other characters keep their existing idle configurations
  assert.equal(animationFor('soy', 'idle').frameCount, 4);
  assert.equal(animationFor('lorena', 'idle').frameCount, 4);
  assert.equal(animationFor('damian', 'idle').frameCount, 6);
});

test('Dylan enters FIGHTING in idle, loops all 4 frames smoothly in both facings, and recovers to idle after walking and crouching', () => {
  const empty = createEmptyInput();
  const state = createMatchState('dylan', 'soy', 'medium');
  const [dylan, soy] = state.fighters;

  for (let t = 0; t < ROUND_INTRO_FRAMES + 2; t++) {
    stepMatch(state, empty, empty);
    if (String(state.phase) === 'FIGHTING') break;
  }

  assert.equal(String(state.phase), 'FIGHTING');
  assert.equal(String(dylan.state), 'IDLE');
  assert.equal(String(dylan.animId), 'idle');
  assert.equal(dylan.facing, 1);

  const seenFacingRight: number[] = [];
  for (let t = 0; t < 40; t++) {
    seenFacingRight.push(dylan.animFrame);
    assert.equal(String(dylan.animId), 'idle');
    assert.ok(dylan.animFrame >= 0 && dylan.animFrame < 4);
    stepMatch(state, empty, empty);
  }
  assert.deepEqual([...new Set(seenFacingRight)].sort((a, b) => a - b), [0, 1, 2, 3]);
  // Verify loop wrapped back to 0 after reaching frame 3
  assert.ok(seenFacingRight.slice(28).includes(0), 'expected 4-frame idle to wrap back to frame 0');

  // Walk forward then crouch, then return to neutral and confirm recovery to idle
  for (let t = 0; t < 12; t++) stepMatch(state, { ...empty, right: true }, empty);
  assert.equal(String(dylan.state), 'WALK_FWD');
  for (let t = 0; t < 8; t++) stepMatch(state, { ...empty, down: true }, empty);
  for (let t = 0; t < 10; t++) stepMatch(state, empty, empty);
  assert.equal(String(dylan.state), 'IDLE');
  assert.equal(String(dylan.animId), 'idle');

  // Crossover to left-facing (-1) and verify idle still cycles [0..3]
  dylan.x = soy.x + 120;
  soy.x = 500;
  for (let t = 0; t < 2; t++) stepMatch(state, empty, empty);
  assert.equal(dylan.facing, -1);

  const seenFacingLeft = new Set<number>();
  for (let t = 0; t < 35; t++) {
    assert.equal(String(dylan.animId), 'idle');
    assert.ok(dylan.animFrame >= 0 && dylan.animFrame < 4);
    seenFacingLeft.add(dylan.animFrame);
    stepMatch(state, empty, empty);
  }
  assert.deepEqual([...seenFacingLeft].sort((a, b) => a - b), [0, 1, 2, 3]);
});
