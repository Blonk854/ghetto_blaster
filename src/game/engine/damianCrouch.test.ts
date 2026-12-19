import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { hasCrouchingHurtbox } from './combatHelpers';
import { GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const down = { ...empty, down: true };

function setup(facing = 1) {
  const state = createMatchState('damian', 'soy', 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(state, empty, empty);
  const [p, opponent] = state.fighters;
  p.x = 480 - facing * 160;
  opponent.x = 480 + facing * 160;
  const tick = (held: boolean) => stepMatch(state, held ? down : empty, empty);
  return { state, p, tick };
}

test('Damian shares the two crouch drawings on the idle pivot and holds the second', () => {
  const idle = animationFor('damian', 'idle');
  const png = readFileSync('public/assets/animations/damian/crouch.png');
  for (const id of ['crouchDown', 'crouchIdle', 'crouchUp'] as const) {
    const meta = animationFor('damian', id);
    const hold = id === 'crouchIdle';
    assert.deepEqual([meta.frameCount, meta.sheetOffset ?? 0, meta.loop], hold ? [1, 1, true] : [2, 0, false]);
    assert.deepEqual([meta.footPivotX, meta.footPivotY], [idle.footPivotX, idle.footPivotY]);
    assert.equal(png.readUInt32BE(16), 2 * meta.frameWidth * SPRITE_BAKE_SCALE);
    assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  }
});

test('Damian drops and rises in six ticks, keeping both facings and hurtbox timing', () => {
  for (const facing of [1, -1]) {
    const { p, tick } = setup(facing);
    const start = p.x;
    for (let t = 0; t < 66; t++) {
      tick(t < 60);
      assert.equal(p.animId, t < 6 ? 'crouchDown' : t < 60 ? 'crouchIdle' : 'crouchUp');
      assert.equal(p.animFrame, (t >= 3 && t < 6) || t >= 63 ? 1 : 0);
      assert.equal(hasCrouchingHurtbox(p), t < 60);
      assert.equal(p.facing, facing);
      assert.equal(p.x, start);
      assert.equal(p.y, GROUND_Y);
    }
    tick(false);
    assert.equal(p.animId, 'idle');
    assert.equal(p.animFrame, 0);
  }
});

test('Changing direction at any tick of a crouch keeps the same drawing', () => {
  for (const held of [true, false]) {
    for (let t = 0; t < 6; t++) {
      const { p, tick } = setup();
      if (!held) for (let i = 0; i < 7; i++) tick(true);
      for (let i = 0; i <= t; i++) tick(held);
      const frame = p.animFrame;
      tick(!held);
      assert.equal(p.animId, held ? 'crouchUp' : 'crouchDown');
      assert.equal(p.animFrame, 1 - frame);
      tick(held);
      assert.equal(p.animFrame, frame);
    }
  }
});

test('A crouch freezes during hitstop and can be interrupted by a low attack', () => {
  const { state, p, tick } = setup();
  tick(true);
  tick(true);
  state.hitstopFrames = 2;
  tick(false);
  tick(false);
  assert.equal(p.animId, 'crouchDown');
  assert.equal(p.animFrame, 0);
  stepMatch(state, { ...down, a1L: true }, empty);
  assert.equal(p.animId, 'crouchAttack1');
  assert.equal(p.animFrame, 0);
});
