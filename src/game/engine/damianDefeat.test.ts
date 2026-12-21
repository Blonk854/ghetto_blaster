import assert from 'node:assert/strict';
import test from 'node:test';
import { animationFor } from '../sprites/spriteMetadata';
import { createMatchCamera, stepMatchCamera } from './camera';
import { GROUND_Y, ROUND_END_FRAMES, ROUND_INTRO_FRAMES, STAGE_WIDTH } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();

test('Damian holds the single Time Over pose at the opening Victory 2 pivot', () => {
  const meta = animationFor('damian', 'defeat');
  const stance = animationFor('damian', 'victory2');
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], stance[key]);
  }
  assert.equal(meta.frameCount, 1);
  assert.equal(meta.loop, false);
});

for (const slot of [0, 1] as const) {
  for (const draw of [false, true]) {
    test(`Damian P${slot + 1} plants his feet and holds the stance after a time ${draw ? 'draw' : 'loss'}`, () => {
      const state = createMatchState(slot ? 'dylan' : 'damian', slot ? 'damian' : 'dylan', 'medium');
      for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(state, empty, empty);
      const damian = state.fighters[slot];
      damian.x = slot ? 740 : 220;
      state.fighters[1 - slot].x = STAGE_WIDTH - damian.x;
      state.roundNumber = 4;
      state.p1Rounds = state.p2Rounds = 1;
      state.timerSeconds = 1;
      state.timerSubFrame = 59;
      if (!draw) damian.health = 1;
      const walk = { ...empty, left: slot === 1, right: slot === 0 };
      stepMatch(state, slot ? empty : walk, slot ? walk : empty);
      assert.equal(state.lastRoundOutcome?.kind, draw ? 'TIME_DRAW' : 'TIME_OVER');
      const plant = damian.x;
      const camera = createMatchCamera(state);
      for (let t = 0; t < ROUND_END_FRAMES + 60; t++) {
        stepMatchCamera(camera, state);
        const screenX = STAGE_WIDTH / 2 + (plant - camera.x) * camera.zoom;
        const margin = 86 * camera.zoom;
        assert.ok(screenX >= margin && screenX <= STAGE_WIDTH - margin);
        assert.equal(damian.state, 'DEFEAT');
        assert.equal(damian.animId, 'defeat');
        assert.equal(damian.animFrame, 0);
        assert.equal(damian.x, plant);
        assert.equal(damian.y, GROUND_Y);
        assert.equal(damian.vx, 0);
        stepMatch(state, empty, empty);
      }
      assert.equal(state.phase, 'MATCH_OVER');
    });
  }
}

test('Damian finishes landing before holding his Time Over pose', () => {
  const state = createMatchState('damian', 'lorena', 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(state, empty, empty);
  const damian = state.fighters[0];
  damian.health = 1;
  state.timerSeconds = 1;
  state.timerSubFrame = 59;
  stepMatch(state, { ...empty, up: true, right: true }, empty);
  assert.ok(damian.y < GROUND_Y);
  for (let t = 0; t < 60 && damian.y < GROUND_Y; t++) {
    assert.equal(damian.animId, 'neutralJump');
    stepMatch(state, empty, empty);
  }
  const plant = damian.x;
  const landing = [0, 1, 1, 2, 2];
  for (let t = 0; t < landing.length + 48; t++) {
    assert.equal(damian.x, plant);
    assert.equal(damian.y, GROUND_Y);
    assert.equal(damian.animId, t < landing.length ? 'jumpLand' : 'defeat');
    assert.equal(damian.animFrame, landing[t] ?? 0);
    stepMatch(state, empty, empty);
  }
});
