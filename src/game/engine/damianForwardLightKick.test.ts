import assert from 'node:assert/strict';
import test from 'node:test';
import { animationFor } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';

test('Damian’s forward light kick fits the jump sheet and holds the tuck for four ticks', () => {
  const kick = animationFor('damian', 'forwardAttack2L');
  const jump = animationFor('damian', 'neutralJump');
  assert.equal(kick.id, 'forwardAttack2L');
  assert.equal(kick.loop, false);
  assert.equal(kick.frameCount, 3);
  for (const key of ['frameCount', 'frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(kick[key], jump[key]);
  }
  assert.deepEqual(kick.frameDurations, [8, 4, 8]);
  assert.deepEqual(jump.frameDurations, [15, 6, 14]);
  for (let tick = 0; tick < 20; tick++) {
    assert.equal(frameAtTick(kick, tick), tick < 8 ? 0 : tick < 12 ? 1 : 2);
  }
});
