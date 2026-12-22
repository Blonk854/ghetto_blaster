import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s forward light punch previews four poses on the standing jab clock', () => {
  const meta = animationFor('damian', 'forwardAttack1L');
  const png = readFileSync('public/assets/animations/damian/forward-light-punch.png');
  assert.equal(meta.frameCount, 4);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.deepEqual([meta.footPivotX, meta.footPivotY], [96, 224]);
  assert.deepEqual(meta.frameDurations, [4, 3, 3, 7]);
  assert.equal(frameAtTick(meta, 6), 1);
  assert.equal(frameAtTick(meta, 7), 2);
  assert.equal(frameAtTick(meta, 9), 2);
  assert.equal(frameAtTick(meta, 10), 3);
  assert.equal(frameAtTick(meta, 17), 3);
});
