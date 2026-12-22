import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const right = { ...empty, right: true };
const left = { ...empty, left: true };

function match() {
  const state = createMatchState('damian', 'soy', 'medium');
  for (let t = 0; t < ROUND_INTRO_FRAMES; t++) stepMatch(state, empty, empty);
  return state;
}

test('Both Damian walks share four drawings on the idle pivot', () => {
  const idle = animationFor('damian', 'idle');
  const meta = animationFor('damian', 'walkForward');
  const png = readFileSync('public/assets/animations/damian/walk-forward.png');
  assert.deepEqual([meta.frameCount, meta.frameDuration, meta.loop], [4, 9, true]);
  assert.deepEqual([meta.footPivotX, meta.footPivotY], [idle.footPivotX, idle.footPivotY]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.deepEqual(animationFor('damian', 'walkBackward'), {
    ...meta, id: 'walkBackward', frameDuration: 11,
  });
});

test('Damian walks toward either side, sounds both heel strikes and stops in guard', () => {
  for (const facing of [1, -1] as const) {
    const state = match();
    const [p, q] = state.fighters;
    p.x = 480 - facing * 200;
    q.x = 480 + facing * 200;
    p.facing = facing;
    const start = p.x;
    const steps = [];
    for (let tick = 1; tick <= 72; tick++) {
      stepMatch(state, facing === 1 ? right : left, empty);
      assert.equal(p.animId, 'walkForward');
      assert.equal(p.animFrame, Math.floor(tick / 9) % 4);
      assert.ok(Math.abs(p.x - start - facing * 2.65 * tick) < 1e-8);
      assert.equal(p.y, GROUND_Y);
      if (state.audioEvents.includes('step')) steps.push(tick);
    }
    assert.deepEqual(steps, [18, 36, 54, 72]);
    stepMatch(state, empty, empty);
    assert.equal(p.animId, 'idle');
    assert.equal(p.animFrame, 0);
  }
});

test('Forward steps slow against an opponent and yield to a chop or retreat', () => {
  const state = match();
  const [p, q] = state.fighters;
  q.x = p.x + (CHARACTERS.damian.pushWidth + CHARACTERS.soy.pushWidth) / 2;
  for (let tick = 1; tick <= 36; tick++) {
    stepMatch(state, right, empty);
    assert.equal(p.animFrame, Math.floor(tick / 18));
    assert.equal(state.audioEvents.includes('step'), tick === 36);
  }
  stepMatch(state, left, empty);
  assert.equal(p.animId, 'walkBackward');
  assert.equal(p.animFrame, 0);
  stepMatch(state, right, empty);
  assert.equal(p.animId, 'walkForward');
  assert.equal(p.animFrame, 0);
  stepMatch(state, { ...right, a1L: true }, empty);
  assert.equal(p.animId, 'forwardAttack1L');
  assert.ok(!state.audioEvents.includes('step'));
});

test('Damian retreats facing the opponent and sounds steps on the reversed contacts', () => {
  for (const facing of [1, -1] as const) {
    const state = match();
    const [p, q] = state.fighters;
    p.x = 480 - facing * 100;
    q.x = 480 + facing * 100;
    p.facing = facing;
    const start = p.x;
    const steps = [];
    for (let tick = 1; tick <= 88; tick++) {
      stepMatch(state, facing === 1 ? left : right, empty);
      assert.equal(p.animId, 'walkBackward');
      assert.equal(p.animFrame, Math.floor(tick / 11) % 4);
      assert.equal(p.facing, facing);
      assert.ok(Math.abs(p.x - start + facing * 2.15 * tick) < 1e-8);
      assert.equal(p.y, GROUND_Y);
      if (state.audioEvents.includes('step')) steps.push(tick);
    }
    assert.deepEqual(steps, [11, 33, 55, 77]);
    stepMatch(state, empty, empty);
    assert.equal(p.animId, 'idle');
    assert.equal(p.animFrame, 0);
  }
});

test('Damian stops stepping at either wall and can immediately walk forward', () => {
  for (const facing of [1, -1] as const) {
    const state = match();
    const [p, q] = state.fighters;
    const wall = facing === 1 ? ARENA_LEFT : ARENA_RIGHT;
    p.x = wall + facing * 10;
    p.facing = facing;
    q.x = 480;
    for (let t = 1; t <= 50; t++) {
      stepMatch(state, facing === 1 ? left : right, empty);
      assert.ok(!state.audioEvents.includes('step'));
      if (t >= 6) {
        assert.equal(p.x, wall);
        assert.equal(p.animId, 'idle');
      }
    }
    stepMatch(state, facing === 1 ? right : left, empty);
    assert.equal(p.animId, 'walkForward');
    assert.equal(p.animFrame, 0);
  }
});
