import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s Suplex plays all seven poses once on the Spinning Piledriver pivot', () => {
  const meta = animationFor('damian', 'suplex');
  const piledriver = animationFor('damian', 'special3');
  const png = readFileSync('public/assets/animations/damian/suplex.png');
  assert.equal(meta.frameCount, 7);
  assert.equal(meta.loop, false);
  assert.deepEqual([0, 6, 12, 17, 21, 27, 34, 39].map(t => frameAtTick(meta, t)), [0, 1, 2, 3, 4, 5, 6, 6]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], piledriver[key]);
  }
});
