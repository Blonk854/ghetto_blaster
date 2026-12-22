import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s Bite Grab shares the Dockside Slam pivot and plays reach, open jaw, bite once', () => {
  const meta = animationFor('damian', 'biteGrab');
  const slam = animationFor('damian', 'special2');
  const png = readFileSync('public/assets/animations/damian/bite-grab.png');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.deepEqual([0, 9, 10, 17, 18, 27].map(t => frameAtTick(meta, t)), [0, 0, 1, 1, 2, 2]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], slam[key]);
  }
});
