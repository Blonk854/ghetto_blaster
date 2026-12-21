import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { screenShake } from './screenShake';
import { createVictorySequence, stepVictorySequence } from './victorySequences';

const clips = [
  ['victoryIntro', 'victory-intro', [6, 5, 5, 5, 7, 8]],
  ['victoryAction', 'victory-action', [5, 6, 7, 7, 6, 5]],
  ['victoryHold', 'victory-hold', [8, 8, 42, 5, 12, 45]],
] as const;

test('Damian results sheets have one scale and floor pivot across all 18 poses', () => {
  for (const [id, file, durations] of clips) {
    const meta = animationFor('damian', id);
    const png = readFileSync('public/assets/animations/damian/' + file + '.png');
    assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * durations.length);
    assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
    assert.deepEqual([meta.footPivotX, meta.footPivotY], [96, 224]);
    assert.equal(meta.frameCount, durations.length);
    assert.deepEqual(meta.frameDurations, durations);
    assert.equal(meta.loop, id === 'victoryHold');
  }
});

test('Damian brushes and stomps once, then loops only the crossed-arm flex', () => {
  const seq = createVictorySequence('damian');
  const cues: [number, string][] = [];
  for (const [id, , durations] of [...clips, clips[2]]) {
    for (const [index, duration] of durations.entries()) {
      for (let i = 0; i < duration; i++) {
        assert.equal(seq.animId, id);
        assert.equal(seq.animFrame, index);
        const t = seq.totalFrame;
        const events = stepVictorySequence(seq, 360, 300);
        for (const cue of events) cues.push([t, cue]);
        if (t === 54) {
          assert.equal(seq.animFrame, 3);
          const ring = seq.particles.find(p => p.shape === 'ring');
          assert.ok(ring && Math.abs(ring.x - 239) < 1 && ring.y === 262);
          assert.ok(screenShake.getState().framesLeft > 0);
        }
      }
    }
  }
  assert.deepEqual(cues, [[16, 'swingLight'], [54, 'hitHeavy'], [72, 'victory']]);
  assert.equal(seq.stateId, 'CROSS_ARM_FLEX');
  assert.equal(seq.animFrame, 0);
  assert.equal(seq.totalFrame, 312);
});

test('Replaying during the stomp clears the impact effect and restarts the brush', () => {
  const seq = createVictorySequence('damian');
  for (let t = 0; t < 55; t++) stepVictorySequence(seq, 360, 300);
  assert.ok(seq.particles.length);
  const replay = createVictorySequence('damian');
  assert.equal(replay.stateId, 'SHOULDER_BRUSH');
  assert.equal(replay.animFrame, 0);
  assert.equal(replay.totalFrame, 0);
  assert.equal(replay.particles.length, 0);
  assert.equal(screenShake.getState().framesLeft, 0);
});
