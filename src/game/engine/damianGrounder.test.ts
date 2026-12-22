import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s Grounder plays the windup and slam on the Atomic Drop pivot', () => {
  const meta = animationFor('damian', 'grounder');
  const drop = animationFor('damian', 'atomicDrop');
  const png = readFileSync('public/assets/animations/damian/grounder.png');
  assert.equal(meta.frameCount, 2);
  assert.equal(meta.loop, false);
  assert.deepEqual([0, 7, 8, 19].map(t => frameAtTick(meta, t)), [0, 0, 1, 1]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], drop[key]);
  }
});
