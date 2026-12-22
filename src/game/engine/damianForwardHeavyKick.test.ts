import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s forward heavy kick previews six poses and lands in a crouch', () => {
  const meta = animationFor('damian', 'forwardAttack2H');
  const png = readFileSync('public/assets/animations/damian/forward-heavy-kick.png');
  assert.equal(meta.frameCount, 6);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.deepEqual([meta.footPivotX, meta.footPivotY], [128, 240]);
  assert.deepEqual(meta.frameDurations, [5, 5, 5, 5, 6, 14]);
  const starts = [0, 5, 10, 15, 20, 26];
  starts.forEach((tick, i) => {
    assert.equal(frameAtTick(meta, tick), i);
    if (i) assert.equal(frameAtTick(meta, tick - 1), i - 1);
  });
  assert.equal(frameAtTick(meta, 40), 5);
});
