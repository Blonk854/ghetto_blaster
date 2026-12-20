import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { CHARACTERS } from '../characters';
import { createMatchCamera, stepMatchCamera } from './camera';
import { GROUND_Y, ROUND_END_FRAMES, ROUND_INTRO_FRAMES, STAGE_HEIGHT } from './constants';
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
    { id: 'intro' as const, file: 'public/assets/animations/lorena/intro-v2.png', fc: 8, dur: 5, loop: false },
    { id: 'victory' as const, file: 'public/assets/animations/lorena/victory-v4.png', fc: 18, dur: 6, loop: false },
    { id: 'victoryHold' as const, file: 'public/assets/animations/lorena/victory-hold-v2.png', fc: 9, dur: 15, loop: true },
  ];

  for (const s of specs) {
    const meta = animationFor('lorena', s.id);
    assert.equal(meta.frameCount, s.fc);
    assert.equal(meta.frameWidth, 192);
    const jumps = s.id === 'victory';
    assert.equal(meta.frameHeight, jumps ? 272 : 200);
    assert.equal(meta.footPivotX, 96);
    assert.equal(meta.footPivotY, jumps ? 256 : 184);
    assert.equal(meta.frameDuration, s.dur);
    assert.equal(meta.loop, s.loop);

    const png = readPngDims(s.file);
    assert.equal(png.width, 192 * SPRITE_BAKE_SCALE * s.fc);
    assert.equal(png.height, meta.frameHeight * SPRITE_BAKE_SCALE);
  }

  for (const other of ['damian', 'dylan'] as const) {
    assert.equal(animationFor(other, 'victoryIntro').frameCount, other === 'dylan' ? 7 : 6);
    assert.equal(animationFor(other, 'victoryAction').frameCount, 6);
    assert.equal(animationFor(other, 'victoryHold').frameCount, 6);
  }
});

for (const slot of [0, 1] as const) {
  test(`Lorena P${slot + 1} steps out on the fight cue and breathes in guard before controls unlock`, () => {
    const empty = createEmptyInput();
    const state = slot === 0
      ? createMatchState('lorena', 'damian', 'medium')
      : createMatchState('damian', 'lorena', 'medium');
    const lorena = state.fighters[slot];
    const startX = lorena.x;
    const intro = [24, 5, 6, 10, 7, 6, 5, 5].flatMap((ticks, frame) => Array(ticks).fill(frame));
    for (let tick = 0; tick < ROUND_INTRO_FRAMES; tick++) {
      assert.equal(state.phase, 'INTRO');
      assert.equal(lorena.state, 'INTRO');
      assert.equal(lorena.x, startX);
      assert.equal(lorena.y, GROUND_Y);
      assert.equal(lorena.facing, slot === 0 ? 1 : -1);
      assert.equal(lorena.animId, tick < intro.length ? 'intro' : 'idle');
      assert.equal(lorena.animFrame, intro[tick] ?? Math.floor((tick - intro.length) / 7));
      if (tick === 58) {
        assert.ok(state.audioEvents.includes('announcerFight'));
        assert.equal(lorena.animFrame, 6);
      }
      const input = tick === ROUND_INTRO_FRAMES - 3 ? { ...empty, a1L: true } : empty;
      stepMatch(state, slot === 0 ? input : empty, slot === 1 ? input : empty);
    }
    assert.equal(state.phase, 'FIGHTING');
    assert.equal(lorena.state, 'IDLE');
    assert.equal(lorena.animId, 'idle');
    assert.equal(lorena.animFrame, 0);
    stepMatch(state, empty, empty);
    assert.equal(lorena.animId, 'attack1L');
  });
}

test('Lorena restarts the salute on the next round', () => {
  const state = createMatchState('lorena', 'damian', 'medium');
  state.phase = 'ROUND_END';
  state.phaseFrame = ROUND_END_FRAMES - 1;
  state.fighters[0].animId = 'defeat';
  state.fighters[0].animFrame = 3;
  stepMatch(state, createEmptyInput(), createEmptyInput());
  const [lorena] = state.fighters;
  assert.equal(state.roundNumber, 2);
  assert.equal(state.phase, 'INTRO');
  assert.deepEqual([lorena.animId, lorena.animFrame, lorena.animTick], ['intro', 0, 0]);
});

const celebration = [6, 6, 3, 4, 7, 4, 2, 4, 4, 2, 4, 7, 4, 2, 4, 4, 3, 2]
  .flatMap((duration, index) => Array(duration).fill(index));
const salute = [15, 15, 15, 15, 15, 15, 10, 5, 15]
  .flatMap((duration, index) => Array(duration).fill(index));

for (const slot of [0, 1] as const) {
  for (const priorWins of [0, 1]) {
    test(`Lorena P${slot + 1} lands both jumps and salutes on a ${priorWins ? 'match' : 'round'} KO`, () => {
      const empty = createEmptyInput();
      const state = slot === 0
        ? createMatchState('lorena', 'damian', 'medium')
        : createMatchState('damian', 'lorena', 'medium');
      state.phase = 'FIGHTING';
      if (slot === 0) state.p1Rounds = priorWins;
      else state.p2Rounds = priorWins;
      for (const f of state.fighters) {
        f.state = 'IDLE';
        f.animId = 'idle';
        f.invulnFrames = 0;
        f.x = f.slot ? 515 : 445;
      }
      const lorena = state.fighters[slot];
      state.fighters[1 - slot].health = 5;
      const camera = createMatchCamera(state);
      const reach = animationFor('lorena', 'victory').footPivotY * CHARACTERS.lorena.spriteScale;
      const attack = { ...empty, a1H: true };
      stepMatch(state, slot === 0 ? attack : empty, slot === 1 ? attack : empty);
      for (let t = 0; t < 50 && (lorena.state !== 'VICTORY' || state.hitstopFrames); t++) {
        stepMatch(state, empty, empty);
        stepMatchCamera(camera, state);
      }
      assert.equal(state.lastRoundOutcome?.kind, 'KO');
      const plant = lorena.x;
      for (let t = 0; t < (priorWins ? 210 : ROUND_END_FRAMES); t++) {
        assert.equal(lorena.x, plant);
        assert.equal(lorena.y, GROUND_Y);
        assert.equal(lorena.animId, t < 72 ? 'victory' : 'victoryHold');
        assert.equal(lorena.animFrame, celebration[t] ?? salute[(t - 72) % 120], `tick ${t}`);
        if (t < 72 && [4, 11].includes(lorena.animFrame)) {
          const top = STAGE_HEIGHT / 2 + (lorena.y - reach - camera.y) * camera.zoom;
          assert.ok(top > 90, `hands enter HUD at y=${top}`);
        }
        stepMatch(state, empty, empty);
        stepMatchCamera(camera, state);
      }
      assert.equal(state.phase, priorWins ? 'MATCH_OVER' : 'INTRO');
      if (priorWins) assert.equal(state.winnerSlot, slot);
      else assert.equal(state.roundNumber, 2);
    });
  }
}

test('An airborne time win finishes the original landing and the salute before the next round', () => {
  const empty = createEmptyInput();
  const state = createMatchState('lorena', 'damian', 'medium');
  state.phase = 'FIGHTING';
  for (const f of state.fighters) {
    f.state = 'IDLE';
    f.animId = 'idle';
  }
  const [lorena, opponent] = state.fighters;
  opponent.health = 1;
  state.timerSeconds = 1;
  state.timerSubFrame = 59;
  stepMatch(state, { ...empty, up: true, right: true }, empty);
  assert.equal(state.lastRoundOutcome?.kind, 'TIME_OVER');
  assert.ok(lorena.y < GROUND_Y);
  for (let t = 0; t < 60 && lorena.y < GROUND_Y; t++) {
    assert.equal(lorena.animId, 'neutralJump');
    stepMatch(state, empty, empty);
  }
  const plant = lorena.x;
  for (let t = 0; t < 5 + 72 + 15; t++) {
    assert.equal(lorena.x, plant);
    assert.equal(lorena.y, GROUND_Y);
    assert.equal(lorena.animId, t < 5 ? 'jumpLand' : t < 77 ? 'victory' : 'victoryHold');
    assert.equal(lorena.animFrame, t < 5 ? t : celebration[t - 5] ?? 0);
    stepMatch(state, empty, empty);
  }
  assert.equal(state.roundNumber, 2);
});

test('Results replay the arena jumps on the same ticks, then breathe and blink without repeating cues', () => {
  const seq = createVictorySequence('lorena');
  const cues: [number, string][] = [];
  for (let t = 0; t < 72 + 240; t++) {
    assert.equal(seq.animId, t < 36 ? 'victoryIntro' : t < 72 ? 'victoryAction' : 'victoryHold');
    const clip = animationFor('lorena', seq.animId);
    assert.ok(seq.animFrame < clip.frameCount);
    assert.equal((clip.sheetOffset ?? 0) + seq.animFrame, celebration[t] ?? salute[(t - 72) % 120]);
    for (const cue of stepVictorySequence(seq)) cues.push([t, cue]);
  }
  assert.equal(seq.stateId, 'MARTIAL_SALUTE');
  assert.deepEqual(cues, [[12, 'wallJump'], [40, 'special'], [72, 'victory']]);
});
