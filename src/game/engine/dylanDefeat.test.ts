import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y, ROUND_END_FRAMES, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const holds = [9, 6, 4, 3, 3, 4, 9, 7, 12];
const poses = holds.flatMap((ticks, i) => Array(ticks).fill(i));

test('Dylan defeat uses the approved non-looping nine-frame atlas', () => {
  const meta = animationFor('dylan', 'defeat');
  const png = readFileSync('public/assets/animations/dylan/defeat.png');
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * holds.length);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.deepEqual([meta.footPivotX, meta.footPivotY], [112, 184]);
  assert.deepEqual(meta.frameDurations, holds);
  assert.equal(meta.frameCount, holds.length);
  assert.equal(meta.loop, false);
});

for (const slot of [0, 1] as const) {
  for (const draw of [false, true]) {
    test(`Dylan P${slot + 1} plants his feet and holds the bow after a time ${draw ? 'draw' : 'loss'}`, () => {
      const state = createMatchState(slot ? 'damian' : 'dylan', slot ? 'dylan' : 'damian', 'medium');
      for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(state, empty, empty);
      const dylan = state.fighters[slot];
      state.roundNumber = 4;
      state.p1Rounds = state.p2Rounds = 1;
      state.timerSeconds = 1;
      state.timerSubFrame = 59;
      if (!draw) dylan.health = 1;
      const walk = { ...empty, left: slot === 1, right: slot === 0 };
      stepMatch(state, slot ? empty : walk, slot ? walk : empty);
      assert.equal(state.lastRoundOutcome?.kind, draw ? 'TIME_DRAW' : 'TIME_OVER');
      const plant = dylan.x;
      for (let t = 0; t < ROUND_END_FRAMES + 60; t++) {
        assert.equal(dylan.state, 'DEFEAT');
        assert.equal(dylan.animId, 'defeat');
        assert.equal(dylan.animFrame, poses[t] ?? 8);
        assert.equal(dylan.x, plant);
        assert.equal(dylan.y, GROUND_Y);
        assert.equal(dylan.vx, 0);
        stepMatch(state, empty, empty);
      }
      assert.equal(state.phase, 'MATCH_OVER');
    });
  }
}

test('An airborne time loss lands before Dylan drops to one knee', () => {
  const state = createMatchState('dylan', 'lorena', 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(state, empty, empty);
  const dylan = state.fighters[0];
  dylan.health = 1;
  state.timerSeconds = 1;
  state.timerSubFrame = 59;
  stepMatch(state, { ...empty, up: true, right: true }, empty);
  assert.ok(dylan.y < GROUND_Y);
  for (let t = 0; t < 60 && dylan.y < GROUND_Y; t++) {
    assert.equal(dylan.animId, 'neutralJump');
    stepMatch(state, empty, empty);
  }
  const plant = dylan.x;
  for (let t = 0; t < 3 + poses.length; t++) {
    assert.equal(dylan.x, plant);
    assert.equal(dylan.y, GROUND_Y);
    assert.equal(dylan.animId, t < 3 ? 'jumpLand' : 'defeat');
    assert.equal(dylan.animFrame, t < 3 ? 0 : poses[t - 3]);
    stepMatch(state, empty, empty);
  }
});
