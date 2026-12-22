import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s Spinning Piledriver previews one complete turn before impact and rebound', () => {
  const meta = animationFor('damian', 'special3');
  const atlas = readFileSync('public/assets/animations/damian/spinning-piledriver.png');
  assert.equal(atlas.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(atlas.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(meta.loop, false);
  assert.deepEqual([meta.footPivotX, meta.footPivotY], [128, 240]);
  const starts = [0, 6, 11, 15, 21, 24, 27, 30, 33, 39];
  starts.forEach((tick, i) => {
    assert.equal(frameAtTick(meta, tick), i);
    if (i > 0) assert.equal(frameAtTick(meta, tick - 1), i - 1);
  });
  assert.equal(frameAtTick(meta, 47), 9);
});
