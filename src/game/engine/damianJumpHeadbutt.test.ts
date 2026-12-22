import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';

test('Damian’s Jump Headbutt holds one painted pose on the jump pivot', () => {
  const meta = animationFor('damian', 'jumpHeadbutt');
  const jump = animationFor('damian', 'neutralJump');
  const png = readFileSync('public/assets/animations/damian/jump-headbutt.png');
  assert.equal(meta.frameCount, 1);
  assert.equal(meta.loop, false);
  assert.equal(frameTicks(meta, 0), 12);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], jump[key]);
  }
});
