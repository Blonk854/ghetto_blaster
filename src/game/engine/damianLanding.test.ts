import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createEmptyInput } from './inputs';
import { createMatchState, GROUND_Y, stepMatch } from './simulation';

const empty = createEmptyInput();

test('Damian lands on the idle pivot with three painted cells in five ticks', () => {
  const meta = animationFor('damian', 'jumpLand');
  const idle = animationFor('damian', 'idle');
  const png = readFileSync('public/assets/animations/damian/jump-land.png');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [1, 2, 2]);
  assert.equal(meta.footPivotX, idle.footPivotX);
  assert.equal(meta.footPivotY, idle.footPivotY);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

function launch(facing: 1 | -1, horizontal: number, attack?: 'a1L' | 'a2L') {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * 380 });
  stepMatch(state, { ...empty, up: true, right: horizontal > 0, left: horizontal < 0 }, empty);
  const touchdown = attack ? 36 : 35;
  for (let t = 1; t < touchdown; t++) {
    stepMatch(state, t === 29 && attack ? { ...empty, [attack]: true } : empty, empty);
    assert.ok(a.y < GROUND_Y);
  }
  assert.equal(a.animId, attack === 'a1L' ? 'airAttack1' : attack === 'a2L' ? 'airAttack2' : 'jumpDescent');
  stepMatch(state, empty, empty);
  return state;
}

test('Neutral, forward and backward landings plant both feet and release control on tick five', () => {
  for (const facing of [1, -1] as const) {
    for (const horizontal of [-1, 0, 1]) {
      const state = launch(facing, horizontal);
      const [a] = state.fighters;
      const x = a.x;
      for (const [t, frame] of [0, 1, 1, 2, 2].entries()) {
        assert.equal(a.state, 'LAND');
        assert.equal(a.stateFrame, t);
        assert.equal(a.animId, 'jumpLand');
        assert.equal(a.animFrame, frame);
        assert.equal(a.facing, facing);
        assert.equal(a.x, x);
        assert.equal(a.y, GROUND_Y);
        assert.equal(a.vx, 0);
        assert.equal(a.vy, 0);
        assert.equal(state.audioEvents.filter(event => event === 'land').length, t === 0 ? 1 : 0);
        stepMatch(state, empty, empty);
      }
      assert.equal(a.animId, 'idle');
      assert.equal(a.animFrame, 0);
    }
  }
});

test('Late air attacks transition directly to touchdown and can recover into a held crouch', () => {
  for (const attack of ['a1L', 'a2L'] as const) {
    const state = launch(1, 0, attack);
    const [a] = state.fighters;
    for (const frame of [0, 1, 1, 2, 2]) {
      assert.equal(a.currentMove, null);
      assert.equal(a.animId, 'jumpLand');
      assert.equal(a.animFrame, frame);
      stepMatch(state, { ...empty, down: true }, empty);
    }
    assert.equal(a.animId, 'crouchIdle');
  }
});

test('A jump tapped during the rebound starts as soon as landing recovery ends', () => {
  const state = launch(1, 0);
  const [a] = state.fighters;
  for (let t = 1; t <= 4; t++) stepMatch(state, { ...empty, up: t === 4 }, empty);
  assert.equal(a.animId, 'jumpLand');
  assert.equal(a.animFrame, 2);
  stepMatch(state, empty, empty);
  assert.equal(a.animId, 'jumpAscent');
  assert.equal(a.y, GROUND_Y - 1);
});
