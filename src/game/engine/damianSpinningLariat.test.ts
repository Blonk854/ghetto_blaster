import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, DAMIAN_CLOTHESLINE_CELLS, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s Spinning Lariat holds guard then plays seven turn poses', () => {
  const meta = animationFor('damian', 'spinningLariat');
  const atlas = readFileSync('public/assets/animations/damian/spinning-lariat.png');
  assert.equal(meta.frameCount, 8);
  assert.equal(atlas.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(atlas.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.deepEqual([meta.footPivotX, meta.footPivotY], [128, 208]);
  assert.equal(meta.loop, false);
  for (let tick = 0; tick < 27; tick++) {
    assert.equal(frameAtTick(meta, tick), tick < 6 ? 0 : 1 + Math.floor((tick - 6) / 3));
  }
  assert.equal(frameAtTick(meta, 27), 7);
});

test('Spinning Clothesline adds the last Lariat turn without restarting guard', () => {
  const lariat = animationFor('damian', 'spinningLariat');
  const clothesline = animationFor('damian', 'spinningClothesline');
  assert.equal(clothesline.id, 'spinningClothesline');
  assert.equal(clothesline.frameCount, 12);
  assert.equal(clothesline.loop, false);
  for (let tick = 0; tick < 39; tick++) {
    const frame = frameAtTick(clothesline, tick);
    const source = frameAtTick(lariat, tick < 27 ? tick : tick - 12);
    assert.equal(frame, tick < 27 ? source : source + 4);
    assert.equal(DAMIAN_CLOTHESLINE_CELLS[frame], source);
  }
  assert.equal(frameAtTick(clothesline, 39), 11);
});
