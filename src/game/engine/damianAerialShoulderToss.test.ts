import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s Aerial Shoulder Toss plays catch, lift and toss on the Atomic Drop pivot', () => {
  const meta = animationFor('damian', 'aerialShoulderToss');
  const drop = animationFor('damian', 'atomicDrop');
  const png = readFileSync('public/assets/animations/damian/aerial-shoulder-toss.png');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.deepEqual([0, 4, 5, 9, 10, 16].map(t => frameAtTick(meta, t)), [0, 0, 1, 1, 2, 2]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], drop[key]);
  }
});
