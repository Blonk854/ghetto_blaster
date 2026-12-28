import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { beginMove } from '../engine/commandParser';
import { createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';

const empty = createEmptyInput();

function ready() {
  const state = createMatchState('damian', 'soy', 'medium');
  for (let i = 0; i < 96; i++) stepMatch(state, empty, empty);
  state.fighters[0].x = 400;
  state.fighters[1].x = 478;
  return state;
}

test('heavy swings request effort, only clean nonlethal hits request a reaction', () => {
  for (const outcome of ['hit', 'guard', 'ko']) {
    const s = ready();
    if (outcome === 'ko') s.fighters[1].health = 1;
    stepMatch(s, { ...empty, a1H: true }, empty);
    assert.deepEqual(s.fighterVoices, [{ slot: 0, charId: 'damian', call: 'effort' }]);
    const voices = [];
    for (let i = 0; i < 32; i++) {
      stepMatch(s, empty, { ...empty, right: outcome === 'guard' });
      voices.push(...s.fighterVoices);
    }
    assert.deepEqual(voices, outcome === 'hit' ? [{ slot: 1, charId: 'soy', call: 'hurt' }] : []);
  }
});

test('Bite Grab speaks once on contact, never on reach or repeated bites', () => {
  const s = ready();
  const calls = [];
  for (let i = 0; i < 85; i++) {
    stepMatch(s, i === 0 ? { ...empty, right: true, a1H: true } : empty, empty);
    if (s.fighterVoices.length) assert.ok(s.audioEvents.includes('grab'));
    calls.push(...s.fighterVoices);
  }
  assert.deepEqual(calls, [{ slot: 0, charId: 'damian', call: 'grab' }]);
});

test('each signature move requests one call from the correct side in a mirror match', () => {
  for (const id of ['damian', 'soy', 'lorena', 'dylan'] as const) {
    const s = createMatchState(id, id, 'medium');
    for (const f of s.fighters) beginMove(s, f, CHARACTERS[id].moves.special1);
    assert.deepEqual(s.fighterVoices, [0, 1].map(slot => ({ slot, charId: id, call: 'special' })));
  }
});

test('all eight one-second fighter takes contain mono PCM audio and finish before the next cue', () => {
  for (const id of Object.keys(CHARACTERS)) {
    const wav = readFileSync(`public/assets/audio/fighters/${id}.wav`);
    const hz = wav.readUInt32LE(24);
    assert.equal(wav.readUInt16LE(22), 1);
    assert.equal(wav.readUInt16LE(34), 16);
    const pcm = wav.subarray(wav.indexOf('data') + 8);
    assert.equal(pcm.length, 8 * hz * 2);
    for (let i = 0; i < 8; i++) {
      const take = pcm.subarray(i * hz * 2, (i + 1) * hz * 2);
      assert.ok(take.some(byte => byte !== 0), id);
      assert.ok(take.subarray(-240).every(byte => byte === 0), id);
    }
  }
});
