import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createMatchCamera, stepMatchCamera } from './camera';
import { GROUND_Y, STAGE_HEIGHT } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const clips = [
  { id: 'victory', file: 'victory', round: 1, ticks: [12, 12, 8, 12, 8, 24], reach: 233 },
  { id: 'victory2', file: 'victory-2', round: 2, ticks: [12, 36], reach: 202 },
] as const;

for (const { id, file, round, ticks, reach } of clips) {
  const frames = ticks.flatMap((n, i) => Array(n).fill(i));

  test(`Damian ${id} fits all frames above the shared ground line`, () => {
    const meta = animationFor('damian', id);
    const png = readFileSync(`public/assets/animations/damian/${file}.png`);
    assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * ticks.length);
    assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
    assert.deepEqual([meta.footPivotX, meta.footPivotY], [96, 240]);
    assert.equal(meta.frameCount, ticks.length);
    assert.deepEqual(meta.frameDurations, ticks);
    assert.equal(meta.loop, false);
  });

  for (const slot of [0, 1] as const) {
    for (const finish of ['KO', 'TIME_OVER'] as const) {
      test(`Damian P${slot + 1} holds ${id} below the HUD through a ${finish} match win`, () => {
        const state = createMatchState(slot ? 'soy' : 'damian', slot ? 'damian' : 'soy', 'medium');
        state.roundNumber = round;
        for (let t = 0; t < 96; t++) stepMatch(state, empty, empty);
        const winner = state.fighters[slot];
        if (slot) state.p2Rounds = 1;
        else state.p1Rounds = 1;
        state.fighters[1 - slot].health = finish === 'KO' ? 0 : 1;
        state.timerSeconds = 1;
        state.timerSubFrame = 59;
        const camera = createMatchCamera(state);
        stepMatch(state, empty, empty);
        assert.equal(state.lastRoundOutcome?.kind, finish);
        while (state.hitstopFrames) stepMatch(state, empty, empty);
        const x = winner.x;
        for (let t = 0; t < 175; t++) {
          stepMatchCamera(camera, state);
          assert.equal(winner.animId, id);
          assert.equal(winner.animFrame, frames[t] ?? ticks.length - 1);
          assert.equal(winner.x, x);
          if (winner.animFrame % 2 === 1) {
            const poseTop = winner.y - reach * CHARACTERS.damian.spriteScale;
            assert.ok(STAGE_HEIGHT / 2 + (poseTop - camera.y) * camera.zoom > 96);
            assert.ok(STAGE_HEIGHT / 2 + (winner.y - camera.y) * camera.zoom < STAGE_HEIGHT);
          }
          stepMatch(state, empty, empty);
        }
        assert.equal(state.winnerSlot, slot);
      });
    }
  }

  test(`Damian lands before playing ${id} after an airborne win`, () => {
    const state = createMatchState('damian', 'soy', 'medium');
    state.roundNumber = round;
    for (let t = 0; t < 96; t++) stepMatch(state, empty, empty);
    const [winner, loser] = state.fighters;
    state.p1Rounds = 1;
    loser.health = 1;
    state.timerSeconds = 1;
    state.timerSubFrame = 59;
    stepMatch(state, { ...empty, up: true, right: true }, empty);
    assert.ok(winner.y < GROUND_Y);
    for (let t = 0; t < 60 && winner.y < GROUND_Y; t++) {
      assert.equal(winner.animId, 'neutralJump');
      stepMatch(state, empty, empty);
    }
    const plant = winner.x;
    const landing = [0, 1, 1, 2, 2];
    for (let t = 0; t < landing.length + frames.length; t++) {
      assert.equal(winner.y, GROUND_Y);
      assert.equal(winner.x, plant);
      assert.equal(winner.animId, t < landing.length ? 'jumpLand' : id);
      assert.equal(winner.animFrame, t < landing.length ? landing[t] : frames[t - landing.length]);
      stepMatch(state, empty, empty);
    }
  });
}
