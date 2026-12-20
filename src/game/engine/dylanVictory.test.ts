import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createMatchCamera, stepMatchCamera } from './camera';
import { GROUND_Y, STAGE_HEIGHT } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';
import { createVictorySequence, stepVictorySequence } from './victorySequences';

const empty = createEmptyInput();
const clips = [
  ['victory', 'victory', [5, 6, 6, 5, 4, 3, 19]],
  ['victoryIntro', 'victory-intro', [5, 5, 5, 8, 4, 4, 5]],
  ['victoryAction', 'victory-action', [6, 6, 5, 7, 6, 6]],
  ['victoryHold', 'victory-hold', [3, 3, 4, 3, 3, 38]],
] as const;
const [raise, kick, sweep, point] = clips.map(([, , ticks]) =>
  ticks.flatMap((n, i) => Array(n).fill(i)));

test('Dylan victory sheets fit their registered bounds and use the same ground line', () => {
  for (const [id, file, ticks] of clips) {
    const meta = animationFor('dylan', id);
    const png = readFileSync('public/assets/animations/dylan/' + file + '.png');
    assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * ticks.length);
    assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
    assert.deepEqual([meta.footPivotX, meta.footPivotY], [128, 224]);
    assert.equal(meta.frameCount, ticks.length);
    assert.deepEqual(meta.frameDurations, ticks);
    assert.equal(meta.loop, id === 'victoryHold');
  }
});

test('Dylan results play the kick and sweep once, then loop only the buckle glint', () => {
  const seq = createVictorySequence('dylan');
  const cues: [number, string][] = [];
  for (const [t, frame] of [...kick, ...sweep, ...point, ...point].entries()) {
    assert.equal(seq.animId, t < 36 ? 'victoryIntro' : t < 72 ? 'victoryAction' : 'victoryHold');
    assert.equal(seq.animFrame, frame);
    for (const cue of stepVictorySequence(seq, 360, 300)) cues.push([t, cue]);
  }
  assert.equal(seq.stateId, 'BUCKLE_POINT');
  assert.deepEqual(cues, [[14, 'swingHeavy'], [50, 'swingLight'], [72, 'victory']]);
});

for (const slot of [0, 1] as const) {
  for (const finish of ['KO', 'TIME_OVER'] as const) {
    test(`Dylan P${slot + 1} holds the fist below the HUD through a ${finish} match win`, () => {
      const state = createMatchState(slot ? 'damian' : 'dylan', slot ? 'dylan' : 'damian', 'medium');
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
        assert.equal(winner.animId, 'victory');
        assert.equal(winner.animFrame, raise[t] ?? 6);
        assert.equal(winner.x, x);
        if (winner.animFrame === 6) {
          const fistTop = winner.y - 196 * CHARACTERS.dylan.spriteScale;
          assert.ok(STAGE_HEIGHT / 2 + (fistTop - camera.y) * camera.zoom > 96);
        }
        stepMatch(state, empty, empty);
      }
      assert.equal(state.winnerSlot, slot);
    });
  }
}

test('Dylan plants both feet before celebrating a round won in the air', () => {
  const state = createMatchState('dylan', 'damian', 'medium');
  for (let t = 0; t < 96; t++) stepMatch(state, empty, empty);
  const [winner, loser] = state.fighters;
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
  for (let t = 0; t < 3 + raise.length; t++) {
    assert.equal(winner.y, GROUND_Y);
    assert.equal(winner.x, plant);
    assert.equal(winner.animId, t < 3 ? 'jumpLand' : 'victory');
    assert.equal(winner.animFrame, t < 3 ? 0 : raise[t - 3]);
    stepMatch(state, empty, empty);
  }
});
