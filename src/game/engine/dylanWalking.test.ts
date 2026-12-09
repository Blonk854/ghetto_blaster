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

test('Dylan walking metadata matches 2x PNG atlas without altering other fighters', () => {
  for (const id of ['walkForward', 'walkBackward'] as const) {
    const meta = animationFor('dylan', id);
    assert.equal(meta.frameCount, 8);
    assert.equal(meta.frameDuration, 4);
    assert.equal(meta.loop, true);
    assert.equal(meta.frameWidth, 192);
    assert.equal(meta.frameHeight, 200);
    assert.equal(meta.footPivotX, 96);
    assert.equal(meta.footPivotY, 184);
  }

  const png = readPngDims('public/assets/animations/dylan/walking.png');
  assert.equal(png.width, 192 * SPRITE_BAKE_SCALE * 8);
  assert.equal(png.height, 200 * SPRITE_BAKE_SCALE);

  // Other fighters keep their existing walk counts
  assert.equal(animationFor('soy', 'walkForward').frameCount, 5);
  assert.equal(animationFor('lorena', 'walkForward').frameCount, 8);
  assert.equal(animationFor('damian', 'walkForward').frameCount, 6);
});

test('Dylan walks forward and backward cycling all 8 frames in both facings and recovers to idle', () => {
  const empty = createEmptyInput();
  const state = createMatchState('dylan', 'soy', 'medium');
  const [dylan, soy] = state.fighters;

  for (let t = 0; t < ROUND_INTRO_FRAMES + 2; t++) {
    stepMatch(state, empty, empty);
    if (String(state.phase) === 'FIGHTING') break;
  }
  assert.equal(String(state.phase), 'FIGHTING');
  assert.equal(dylan.facing, 1);

  // Keep space from opponent while testing forward/backward walk
  dylan.x = 220;
  soy.x = 760;

  const fwdFrames = new Set<number>();
  for (let t = 0; t < 40; t++) {
    stepMatch(state, { ...empty, right: true }, empty);
    assert.equal(String(dylan.state), 'WALK_FWD');
    assert.equal(String(dylan.animId), 'walkForward');
    assert.ok(dylan.animFrame >= 0 && dylan.animFrame < 8);
    fwdFrames.add(dylan.animFrame);
  }
  assert.deepEqual([...fwdFrames].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);

  const bwdFrames = new Set<number>();
  for (let t = 0; t < 40; t++) {
    stepMatch(state, { ...empty, left: true }, empty);
    assert.equal(String(dylan.state), 'WALK_BACK');
    assert.equal(String(dylan.animId), 'walkBackward');
    assert.ok(dylan.animFrame >= 0 && dylan.animFrame < 8);
    bwdFrames.add(dylan.animFrame);
  }
  assert.deepEqual([...bwdFrames].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);

  // Recover to idle
  stepMatch(state, empty, empty);
  assert.equal(String(dylan.state), 'IDLE');
  assert.equal(String(dylan.animId), 'idle');

  // Crossover to left-facing (-1): left is forward, right is backward
  dylan.x = 740;
  soy.x = 240;
  stepMatch(state, empty, empty);
  assert.equal(dylan.facing, -1);

  const leftFwdFrames = new Set<number>();
  for (let t = 0; t < 40; t++) {
    stepMatch(state, { ...empty, left: true }, empty);
    assert.equal(String(dylan.state), 'WALK_FWD');
    assert.equal(String(dylan.animId), 'walkForward');
    leftFwdFrames.add(dylan.animFrame);
  }
  assert.deepEqual([...leftFwdFrames].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);

  const leftBwdFrames = new Set<number>();
  for (let t = 0; t < 40; t++) {
    stepMatch(state, { ...empty, right: true }, empty);
    assert.equal(String(dylan.state), 'WALK_BACK');
    assert.equal(String(dylan.animId), 'walkBackward');
    leftBwdFrames.add(dylan.animFrame);
  }
  assert.deepEqual([...leftBwdFrames].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);
});
