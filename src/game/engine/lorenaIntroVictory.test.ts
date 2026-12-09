import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';
import { createVictorySequence, stepVictorySequence } from './victorySequences';

function readPngDims(path: string): { width: number; height: number } {
  const buf = fs.readFileSync(path);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('Lorena Intro & Victory metadata match 2x PNG atlases without altering other fighters', () => {
  const specs = [
    { id: 'intro' as const, file: 'public/assets/animations/lorena/intro.png', fc: 6, dur: 8, loop: false },
    { id: 'victory' as const, file: 'public/assets/animations/lorena/victory.png', fc: 8, dur: 6, loop: false },
    { id: 'victoryIntro' as const, file: 'public/assets/animations/lorena/victory-intro.png', fc: 4, dur: 9, loop: false },
    { id: 'victoryAction' as const, file: 'public/assets/animations/lorena/victory-action.png', fc: 4, dur: 9, loop: false },
    { id: 'victoryHold' as const, file: 'public/assets/animations/lorena/victory-hold.png', fc: 2, dur: 12, loop: true },
  ];

  for (const s of specs) {
    const meta = animationFor('lorena', s.id);
    assert.equal(meta.frameCount, s.fc);
    assert.equal(meta.frameWidth, 192);
    assert.equal(meta.frameHeight, 200);
    assert.equal(meta.footPivotX, 96);
    assert.equal(meta.footPivotY, 184);
    assert.equal(meta.frameDuration, s.dur);
    assert.equal(meta.loop, s.loop);

    const png = readPngDims(s.file);
    assert.equal(png.width, 192 * SPRITE_BAKE_SCALE * s.fc);
    assert.equal(png.height, 200 * SPRITE_BAKE_SCALE);
  }

  for (const other of ['soy', 'damian', 'dylan'] as const) {
    assert.equal(animationFor(other, 'victoryIntro').frameCount, 6);
    assert.equal(animationFor(other, 'victoryAction').frameCount, 6);
    assert.equal(animationFor(other, 'victoryHold').frameCount, 6);
  }
});

test('Lorena INTRO phase steps intro frames 0..5 cleanly and transitions to FIGHTING idle', () => {
  const empty = createEmptyInput();
  const state = createMatchState('lorena', 'damian', 'medium');
  const lorena = state.fighters[0];

  assert.equal(String(state.phase), 'INTRO');
  assert.equal(String(lorena.state), 'INTRO');
  assert.equal(String(lorena.animId), 'intro');

  const seen = new Set<number>([lorena.animFrame]);
  for (let t = 0; t < ROUND_INTRO_FRAMES + 2; t++) {
    stepMatch(state, empty, empty);
    if (String(state.phase) === 'INTRO') {
      assert.equal(String(lorena.animId), 'intro');
      assert.ok(lorena.animFrame >= 0 && lorena.animFrame < 6);
      seen.add(lorena.animFrame);
    } else if (String(state.phase) === 'FIGHTING') {
      assert.equal(String(lorena.state), 'IDLE');
      assert.equal(String(lorena.animId), 'idle');
      break;
    }
  }

  assert.equal(String(state.phase), 'FIGHTING');
  assert.deepEqual([...seen].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5]);
});

test('Lorena KO match win plays victory frames 0..7 and transitions to looping victoryHold', () => {
  const empty = createEmptyInput();
  const state = createMatchState('lorena', 'damian', 'medium');
  state.phase = 'FIGHTING';
  state.p1Rounds = 1;
  state.fighters.forEach((f) => {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  });
  const [lorena, damian] = state.fighters;
  lorena.x = 600;
  damian.x = 670;
  lorena.facing = 1;
  damian.facing = -1;
  damian.health = 5;

  stepMatch(state, { ...empty, a1H: true }, empty);

  const vicFrames = new Set<number>();
  const holdFrames = new Set<number>();
  let enteredHold = false;

  for (let t = 0; t < 200; t++) {
    stepMatch(state, empty, empty);
    if ((String(state.phase) === 'ROUND_END' || String(state.phase) === 'MATCH_OVER') && String(lorena.state) === 'VICTORY') {
      if (String(lorena.animId) === 'victory') {
        assert.ok(lorena.animFrame >= 0 && lorena.animFrame < 8);
        vicFrames.add(lorena.animFrame);
      } else if (String(lorena.animId) === 'victoryHold') {
        enteredHold = true;
        assert.ok(lorena.animFrame >= 0 && lorena.animFrame < 2);
        holdFrames.add(lorena.animFrame);
      }
    }
  }

  assert.equal(String(state.phase), 'MATCH_OVER');
  assert.equal(state.winnerSlot, 0);
  assert.deepEqual([...vicFrames].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(enteredHold, true, 'expected victory to transition into victoryHold on MATCH_OVER');
  assert.deepEqual([...holdFrames].sort((a, b) => a - b), [0, 1]);
});

test('Lorena VictoryScreen sequence steps 4-frame victoryIntro, 4-frame victoryAction, and loops 2-frame victoryHold', () => {
  const seq = createVictorySequence('lorena');
  const introFrames = new Set<number>();
  const actionFrames = new Set<number>();
  const holdFrames = new Set<number>();
  const cues: string[] = [];

  for (let t = 0; t < 120; t++) {
    if (String(seq.animId) === 'victoryIntro') {
      assert.ok(seq.animFrame >= 0 && seq.animFrame < 4);
      introFrames.add(seq.animFrame);
    } else if (String(seq.animId) === 'victoryAction') {
      assert.ok(seq.animFrame >= 0 && seq.animFrame < 4);
      actionFrames.add(seq.animFrame);
    } else if (String(seq.animId) === 'victoryHold') {
      assert.ok(seq.animFrame >= 0 && seq.animFrame < 2);
      holdFrames.add(seq.animFrame);
    }
    const stepCues = stepVictorySequence(seq);
    for (const c of stepCues) cues.push(c);
  }

  assert.deepEqual([...introFrames].sort((a, b) => a - b), [0, 1, 2, 3]);
  assert.deepEqual([...actionFrames].sort((a, b) => a - b), [0, 1, 2, 3]);
  assert.deepEqual([...holdFrames].sort((a, b) => a - b), [0, 1]);
  assert.equal(seq.stateId, 'MARTIAL_SALUTE');
  assert.equal(cues.includes('victory'), true);
});
