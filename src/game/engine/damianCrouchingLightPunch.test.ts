import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { hasCrouchingHurtbox } from './combatHelpers';
import { createEmptyInput } from './inputs';
import { createMatchState, GROUND_Y, stepMatch } from './simulation';

const empty = createEmptyInput();
const down = { ...empty, down: true };
const jab = { ...down, a1L: true };

function setup(facing: 1 | -1, distance: number) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'CROUCH', animId: 'crouchIdle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
  return { state, a, b };
}

test('Crouch Poke uses three cells on the crouch pivot with the existing move timing', () => {
  const meta = animationFor('damian', 'crouchAttack1');
  const idle = animationFor('damian', 'crouchIdle');
  const move = CHARACTERS.damian.moves.crouchA1;
  const png = readFileSync('public/assets/animations/damian/crouching-light-punch.png');
  assert.deepEqual(meta.frameDurations, [move.startup, move.active, move.recovery]);
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.equal(meta.footPivotX, idle.footPivotX);
  assert.equal(meta.footPivotY, idle.footPivotY);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('The kneeling jab holds contact in hitstop, respects both guards and returns to crouch', () => {
  for (const facing of [1, -1] as const) {
    for (const result of ['hit', 'stand', 'crouch', 'miss']) {
      const { state, a, b } = setup(facing, result === 'miss' ? 165 : 130);
      const guard = { ...empty, down: result === 'crouch', right: facing === 1, left: facing === -1 };
      const blocked = result === 'stand' || result === 'crouch';
      stepMatch(state, jab, empty);
      for (let t = 0; t < 19; t++) {
        assert.equal(a.animId, 'crouchAttack1');
        assert.equal(a.stateFrame, t);
        assert.equal(a.animFrame, t < 7 ? 0 : t < 11 ? 1 : 2);
        assert.equal(hasCrouchingHurtbox(a), true);
        assert.equal(a.x, 480);
        assert.equal(a.y, GROUND_Y);
        assert.equal(b.health, b.maxHealth - (t >= 7 && result === 'hit' ? 56 : 0));
        if (t === 7) {
          assert.equal(b.state, result === 'hit' ? 'HITSTUN' : result === 'stand' ? 'BLOCK_STAND' :
            result === 'crouch' ? 'BLOCK_CROUCH' : 'IDLE');
          assert.equal(state.hitstopFrames, blocked ? 3 : result === 'hit' ? 4 : 0);
          if (result !== 'miss') {
            const flare = state.hitsparks.find(p => p.kind === 'flare');
            const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
            assert.equal(flare?.x, a.x + facing * 191 * scale);
            assert.equal(flare?.y, a.y - 192 * scale);
          }
          for (let pause = state.hitstopFrames; pause > 0; pause--) {
            stepMatch(state, down, empty);
            assert.equal(a.animFrame, 1);
            assert.equal(a.stateFrame, 7);
          }
        }
        stepMatch(state, down, blocked && t === 6 ? guard : empty);
      }
      assert.equal(a.state, 'CROUCH');
      assert.equal(a.animId, 'crouchIdle');
    }
  }
});

test('A faster crouching jab interrupts Damian before his arm extends', () => {
  const { state, a, b } = setup(1, 90);
  Object.assign(b, { state: 'CROUCH', animId: 'crouchIdle' });
  stepMatch(state, jab, jab);
  for (let tick = 1; tick <= 7; tick++) stepMatch(state, down, down);
  assert.equal(a.state, 'HITSTUN');
  assert.notEqual(a.animId, 'crouchAttack1');
  assert.equal(b.health, b.maxHealth);
});
