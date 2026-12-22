import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s Double Russian Suplex plays the seventeen poses once, including the second lift', () => {
  const meta = animationFor('damian', 'doubleRussianSuplex');
  const png = readFileSync('public/assets/animations/damian/double-russian-suplex.png');
  const starts = [0, 5, 9, 13, 18, 23, 27, 33, 36, 39, 43, 49, 54, 58, 63, 66, 70];
  assert.equal(meta.frameCount, starts.length);
  assert.equal(meta.loop, false);
  for (const [i, tick] of starts.entries()) {
    const next = starts[i + 1] ?? 75;
    assert.equal(frameTicks(meta, i), next - tick);
    assert.equal(frameAtTick(meta, tick), i);
    assert.equal(frameAtTick(meta, next - 1), i);
  }
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(meta.footPivotX, meta.frameWidth / 2);
  assert.equal(meta.frameHeight - meta.footPivotY, 16);
});
