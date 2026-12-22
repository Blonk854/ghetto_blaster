import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s Siberian Splash shares the forward punch pivot and holds its second pose', () => {
  const meta = animationFor('damian', 'siberianSplash');
  const punch = animationFor('damian', 'forwardAirAttack1H');
  const png = readFileSync('public/assets/animations/damian/siberian-splash.png');
  assert.equal(meta.frameCount, 2);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], punch[key]);
  }
  assert.deepEqual(meta.frameDurations, [5, 17]);
  assert.equal(frameAtTick(meta, 4), 0);
  assert.equal(frameAtTick(meta, 5), 1);
  assert.equal(frameAtTick(meta, 21), 1);
});
