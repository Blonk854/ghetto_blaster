import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createMatchCamera, stepMatchCamera } from './camera';
import { STAGE_HEIGHT } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';
import { createVictorySequence, stepVictorySequence } from './victorySequences';

function expectedCell(tick: number) {
  return [20, 24, 29, 34].filter(end => tick >= end).length;
}

test('Soy results play the five victory cells once and keep the fist raised', () => {
  const png = readFileSync('public/assets/animations/soy/victory.png');
  const meta = animationFor('soy', 'victory');
  assert.equal(meta.frameCount, 5);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.deepEqual(meta.frameDurations, [20, 4, 5, 5, 120]);

  const seq = createVictorySequence('soy');
  const cues = [];
  for (let t = 0; t < 180; t++) {
    const clip = animationFor('soy', seq.animId);
    assert.equal(seq.animId, t < 24 ? 'victoryIntro' : t < 34 ? 'victoryAction' : 'victoryHold');
    assert.equal(clip.sheetOffset! + seq.animFrame, expectedCell(t));
    assert.equal(clip.footPivotY, meta.footPivotY);
    cues.push(...stepVictorySequence(seq));
  }
  assert.deepEqual(cues, ['swingHeavy', 'victory']);
});

for (const slot of [0, 1] as const) {
  for (const finish of ['KO', 'TIME_OVER'] as const) {
    test(`Soy P${slot + 1} ${finish} plays the full raise and keeps it below the HUD`, () => {
      const state = createMatchState(slot === 0 ? 'soy' : 'damian', slot === 1 ? 'soy' : 'damian', 'medium');
      const winner = state.fighters[slot];
      state.phase = 'FIGHTING';
      if (slot === 0) state.p1Rounds = 1;
      else state.p2Rounds = 1;
      state.fighters.forEach(f => {
        f.state = 'IDLE';
        f.animId = 'idle';
        f.invulnFrames = 0;
      });
      state.fighters[1 - slot].health = finish === 'KO' ? 0 : 1;
      state.timerSeconds = 1;
      state.timerSubFrame = 59;
      const input = createEmptyInput();
      const camera = createMatchCamera(state);
      stepMatch(state, input, input);
      assert.equal(state.lastRoundOutcome?.kind, finish);
      while (state.hitstopFrames > 0) stepMatch(state, input, input);
      for (let t = 0; t < 170; t++) {
        stepMatchCamera(camera, state);
        const hold = winner.animId === 'victoryHold';
        assert.equal(hold ? 4 + winner.animFrame : winner.animFrame, expectedCell(t));
        if (t >= 34) {
          const fistY = STAGE_HEIGHT / 2 + (winner.y - 320 - camera.y) * camera.zoom;
          assert.ok(fistY > 96);
        }
        stepMatch(state, input, input);
      }
      assert.equal(state.winnerSlot, slot);
      assert.equal(winner.animId, 'victoryHold');
    });
  }
}
