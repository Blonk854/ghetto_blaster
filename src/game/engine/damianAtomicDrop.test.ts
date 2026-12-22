import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s Atomic Drop plays all twelve poses once on the Spinning Piledriver pivot', () => {
  const meta = animationFor('damian', 'atomicDrop');
  const piledriver = animationFor('damian', 'special3');
  const png = readFileSync('public/assets/animations/damian/atomic-drop.png');
  assert.equal(meta.frameCount, 12);
  assert.equal(meta.loop, false);
  const starts = [0, 6, 11, 15, 21, 26, 31, 35, 39, 43, 49, 53];
  for (const [i, tick] of starts.entries()) {
    assert.equal(frameAtTick(meta, tick), i);
    assert.equal(frameAtTick(meta, (starts[i + 1] ?? 58) - 1), i);
  }
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], piledriver[key]);
  }
});
