import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { hasCrouchingHurtbox } from './combatHelpers';
import { GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();

function setup(facing: number) {
  const state = createMatchState('lorena', 'damian', 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(state, empty, empty);
  const [p, opponent] = state.fighters;
  p.x = 480 - facing * 160;
  opponent.x = 480 + facing * 160;
  const tick = (down: boolean) => stepMatch(state, { ...empty, down }, empty);
  return { state, p, tick };
}

test('Lorena shares six crouch drawings in both directions and holds a separate breathing loop', () => {
  for (const id of ['crouchDown', 'crouchUp', 'crouchIdle'] as const) {
    const meta = animationFor('lorena', id);
    const hold = id === 'crouchIdle';
    const name = hold ? 'crouch-v3' : 'crouch-down-v3';
    const png = readFileSync(`public/assets/animations/lorena/${name}.png`);
    assert.deepEqual([meta.frameCount, meta.frameDuration, meta.loop], hold ? [12, 6, true] : [6, 1, false]);
    assert.deepEqual([meta.footPivotX, meta.footPivotY], [96, 184]);
    assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
    assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  }
});

test('Lorena lowers and rises in six ticks with no drift or change to hurtbox timing', () => {
  for (const facing of [1, -1]) {
    const { p, tick } = setup(facing);
    const start = p.x;
    for (let i = 0; i < 6 + 144 + 6; i++) {
      const down = i < 150;
      tick(down);
      assert.equal(p.animId, i < 6 ? 'crouchDown' : down ? 'crouchIdle' : 'crouchUp');
      assert.equal(p.animFrame, i < 6 ? i : down ? Math.floor((i - 6) / 6) % 12 : i - 150);
      assert.equal(hasCrouchingHurtbox(p), down);
      assert.equal(p.facing, facing);
      assert.equal(p.x, start);
      assert.equal(p.y, GROUND_Y);
    }
    tick(false);
    assert.equal(p.animId, 'idle');
    assert.equal(p.animFrame, 0);
  }
});

test('Releasing or pressing Down at any depth keeps the visible cell, even on repeated reversals', () => {
  for (const facing of [1, -1]) {
    for (const down of [true, false]) {
      for (let frame = 0; frame < 6; frame++) {
        const { p, tick } = setup(facing);
        if (!down) for (let i = 0; i < 7; i++) tick(true);
        for (let i = 0; i <= frame; i++) tick(down);
        assert.equal(p.animFrame, frame);
        tick(!down);
        assert.equal(p.animFrame, 5 - frame);
        tick(down);
        assert.equal(p.animFrame, frame);
        for (let i = 0; i < 6; i++) {
          tick(!down);
          assert.equal(p.animId, down ? 'crouchUp' : 'crouchDown');
          assert.equal(p.animFrame, Math.min(5, 5 - frame + i));
        }
        tick(!down);
        assert.equal(p.animId, down ? 'idle' : 'crouchIdle');
      }
    }
  }
});

test('Hitstop freezes a partial crouch and the player can attack as soon as it ends', () => {
  const { p, state, tick } = setup(1);
  for (let i = 0; i < 3; i++) tick(true);
  state.hitstopFrames = 2;
  tick(false);
  tick(false);
  assert.equal(p.animFrame, 2);
  stepMatch(state, { ...empty, down: true, a1L: true }, empty);
  assert.equal(p.animId, 'crouchAttack1');
  assert.equal(p.animFrame, 0);
});
