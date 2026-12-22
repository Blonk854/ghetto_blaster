import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s Chest Grab plays a kneeling grip and press on the Dockside Slam pivot', () => {
  const meta = animationFor('damian', 'chestGrab');
  const slam = animationFor('damian', 'special2');
  const png = readFileSync('public/assets/animations/damian/chest-grab.png');
  assert.equal(meta.frameCount, 2);
  assert.equal(meta.loop, false);
  assert.deepEqual([0, 7, 8, 19].map(t => frameAtTick(meta, t)), [0, 0, 1, 1]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], slam[key]);
  }
});
