import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';

test('Damian’s Knee Drop holds one painted pose on the jump pivot', () => {
  const meta = animationFor('damian', 'kneeDrop');
  const jump = animationFor('damian', 'neutralJump');
  const png = readFileSync('public/assets/animations/damian/knee-drop.png');
  assert.equal(meta.frameCount, 1);
  assert.equal(meta.loop, false);
  assert.equal(frameTicks(meta, 0), 14);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], jump[key]);
  }
});
