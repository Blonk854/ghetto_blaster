import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s forward jumping heavy punch fits three wide drawings on the Jumping Fist clock', () => {
  const meta = animationFor('damian', 'forwardAirAttack1H');
  const png = readFileSync('public/assets/animations/damian/forward-jumping-heavy-punch.png');
  const move = CHARACTERS.damian.moves.airA1;
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(meta.footPivotX, 128);
  assert.equal(meta.footPivotY, animationFor('damian', 'airAttack1H').footPivotY);
  assert.deepEqual(meta.frameDurations, [move.startup, move.active, move.recovery]);
  assert.equal(frameAtTick(meta, 4), 0);
  assert.equal(frameAtTick(meta, 5), 1);
  assert.equal(frameAtTick(meta, 12), 1);
  assert.equal(frameAtTick(meta, 13), 2);
});
