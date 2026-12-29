import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { beginMove } from '../engine/commandParser';
import { createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';
import type { AudioCue, CharacterId, SpecialMoveId } from '../types';
import { SPECIAL_EFFECTS, SPECIAL_SLICE } from './specialEffects';

test('every special effect has a distinct mono slice with a silent tail', () => {
  const wav = readFileSync('public/assets/audio/specials/moves.wav');
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  const size = Math.round(wav.readUInt32LE(24) * SPECIAL_SLICE) * 2;
  const pcm = wav.subarray(wav.indexOf('data') + 8);
  assert.equal(pcm.length, SPECIAL_EFFECTS.length * size);
  assert.equal(new Set(SPECIAL_EFFECTS).size, SPECIAL_EFFECTS.length);
  SPECIAL_EFFECTS.forEach((cue, index) => {
    const clip = pcm.subarray(index * size, (index + 1) * size);
    assert.ok(clip.some(value => value !== 0), cue);
    assert.ok(clip.subarray(-240).every(value => value === 0), cue);
  });
});

const idle = createEmptyInput();
function run(id: CharacterId, move: SpecialMoveId, distance: number) {
  const state = createMatchState(id, id === 'damian' ? 'soy' : 'damian', 'medium');
  for (let i = 0; i < 96; i++) stepMatch(state, idle, idle);
  state.fighters[0].x = 480 - distance / 2;
  state.fighters[1].x = 480 + distance / 2;
  beginMove(state, state.fighters[0], CHARACTERS[id].moves[move]!);
  const events: AudioCue[][] = [state.audioEvents];
  for (let tick = 1; tick <= 115; tick++) {
    stepMatch(state, idle, idle);
    events.push(state.audioEvents);
  }
  return {
    frames: (cue: AudioCue) => events.flatMap((cues, i) => cues.includes(cue) ? [i] : []),
    sounds: events.flat().filter(cue => SPECIAL_EFFECTS.some(effect => effect === cue)),
  };
}

test('the three projectiles have separate windups and release on their actual spawn ticks', () => {
  for (const [id, start, launch] of [
    ['soy', 'waveCharge', 'waveRelease'],
    ['lorena', 'kiCharge', 'kiRelease'],
    ['dylan', 'discGolf', 'discThrow'],
  ] as const) {
    const result = run(id, 'special1', 350);
    assert.deepEqual(result.sounds, [start, launch]);
    assert.deepEqual(result.frames(launch), [CHARACTERS[id].moves.special1.startup]);
  }
});

test('a flurry accounts for hitstop and a hurricane sounds once per rotation', () => {
  const flurry = run('lorena', 'special2', 86);
  const hits = [...flurry.frames('hitLight'), ...flurry.frames('hitHeavy')];
  assert.equal(hits.length, 5);
  assert.deepEqual(flurry.frames('rapidKick'), hits.map(tick => tick - 3));
  assert.deepEqual(run('soy', 'special2', 152).sounds,
    ['hurricaneStart', 'hurricaneTurn', 'hurricaneTurn', 'hurricaneTurn']);
});

test('only caught special throws sound the lift and each actual floor impact', () => {
  for (const move of ['special2', 'special3', 'atomicDrop', 'doubleRussianSuplex'] as const) {
    assert.deepEqual(run('damian', move, 380).sounds, ['reach']);
    const caught = run('damian', move, 78);
    assert.ok(caught.sounds.includes(move === 'doubleRussianSuplex' ? 'backArch' : 'scoop'));
    assert.equal(caught.frames('ringCrash').length, move === 'doubleRussianSuplex' ? 2 : 1);
    assert.deepEqual(caught.frames('ringCrash'), caught.frames('slam'));
  }
  assert.deepEqual(run('damian', 'spinningClothesline', 91).frames('ringCrash'), []);
});
