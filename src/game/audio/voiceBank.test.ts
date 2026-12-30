import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { beginMove } from '../engine/commandParser';
import { createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';
import { MATCH_OVER_WINNER_FRAMES } from '../engine/constants';
import type { FighterVoice } from '../types';
import { VoiceBank } from './voiceBank';

const empty = createEmptyInput();

test('recorded calls fit the round, fight and winner banners with clean stereo tails', () => {
  const duration = (name: string) => {
    const wav = readFileSync('public/assets/audio/announcer/' + name + '.wav');
    assert.equal(wav.readUInt16LE(22), 2);
    assert.equal(wav.readUInt16LE(34), 16);
    const pcm = wav.subarray(wav.indexOf('data') + 8);
    assert.ok(pcm.some(v => v !== 0), name);
    assert.ok(pcm.subarray(-960).every(v => v === 0), name);
    return pcm.length / (4 * wav.readUInt32LE(24));
  };
  for (const name of ['round1', 'round2', 'finalRound']) assert.ok(duration(name) < 57 / 60);
  assert.ok(duration('fight') < (96 - 58) / 60);
  assert.ok(duration('ko') < 1.7);
  assert.ok(duration('draw') < 1.9);
  assert.ok(duration('winner') < MATCH_OVER_WINNER_FRAMES / 60);
  assert.ok(duration('throwKo') + duration('throwWinner') < (18 + MATCH_OVER_WINNER_FRAMES) / 60);
});

test('a close winner call waits for K.O. and pause cancels both sources', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const starts: number[] = [], stops: number[] = [];
  const ctx = {
    currentTime: 1,
    decodeAudioData: async () => ({ duration: 0.895 }),
    createBufferSource: () => ({
      connect: (node: AudioNode) => node,
      start: (when: number) => starts.push(when),
      stop: (when: number) => stops.push(when),
    }),
    createGain: () => ({ gain: { setTargetAtTime() {} }, connect() {} }),
  };
  const bank = new VoiceBank(ctx as unknown as AudioContext, {} as AudioNode);
  assert.equal(bank.announce('throwKo'), false);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(starts, []);
  bank.announce('throwKo');
  ctx.currentTime = 1.3;
  bank.announce('winner');
  assert.deepEqual(starts, [1, 1.895]);
  assert.deepEqual(stops, []);
  bank.stop();
  assert.deepEqual(stops, [1.33, 1.33]);
  bank.announce('winner');
  assert.equal(starts.at(-1), 1.3);
});

function ready() {
  const state = createMatchState('damian', 'soy', 'medium');
  for (let i = 0; i < 96; i++) stepMatch(state, empty, empty);
  state.fighters[0].x = 400;
  state.fighters[1].x = 478;
  return state;
}

test('heavy swings, guards and nonlethal hits each request a different reaction', () => {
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
    const calls = outcome === 'hit' ? ['hurtHeavy', 'bodyFall'] : outcome === 'guard' ? ['brace'] : [];
    assert.deepEqual(voices, calls.map(call => ({ slot: 1, charId: 'soy', call })));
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

test('light jabs stay quiet on guard and get a short reaction on a clean hit', () => {
  for (const guard of [true, false]) {
    const s = ready();
    const calls = [], events = [];
    for (let i = 0; i < 24; i++) {
      stepMatch(s, i === 0 ? { ...empty, a1L: true } : empty, { ...empty, right: guard });
      calls.push(...s.fighterVoices);
      events.push(...s.audioEvents);
    }
    assert.ok(events.includes(guard ? 'block' : 'hitLight'));
    assert.deepEqual(calls, guard ? [] : [{ slot: 1, charId: 'soy', call: 'hurt' }]);
  }
});

test('Grounder gives the victim one slam and a recovery breath only at critical health', () => {
  for (const critical of [false, true]) {
    const s = ready();
    if (critical) s.fighters[1].health = 235;
    const calls = [];
    for (let i = 0; i < 90; i++) {
      stepMatch(s, i === 0 ? { ...empty, right: true, a2M: true } : empty, empty);
      for (const voice of s.fighterVoices) {
        if (voice.slot === 0) continue;
        assert.ok(s.audioEvents.includes(voice.call === 'recover' ? 'getUp' : 'slam'));
        calls.push(voice.call);
      }
    }
    assert.deepEqual(calls, critical ? ['slam', 'recover'] : ['slam']);
  }
});

test('a finisher interrupts a light grunt, mirror calls share the floor and the announcer takes priority', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const slices: number[] = [], fades: number[] = [], levels: number[] = [];
  const ctx = {
    currentTime: 1,
    decodeAudioData: async () => ({ duration: 1 }),
    createBufferSource: () => ({
      playbackRate: { value: 1 },
      connect: (node: AudioNode) => node,
      start: (_when: number, offset: number) => slices.push(offset),
      stop() {},
    }),
    createGain: () => ({ gain: {
      set value(n: number) { levels.push(n); },
      setTargetAtTime: (_value: number, when: number) => fades.push(when),
    }, connect() {} }),
  };
  const bank = new VoiceBank(ctx as unknown as AudioContext, {} as AudioNode);
  await new Promise(resolve => setImmediate(resolve));
  const play = (time: number, call: FighterVoice['call'], slot: 0 | 1 = 0) => {
    ctx.currentTime = time;
    bank.play({ slot, charId: 'soy', call });
  };
  play(1, 'hurt');
  play(1.15, 'hurt');
  play(1.35, 'hurtHeavy');
  play(1.5, 'hurtHeavy');
  play(1.7, 'bodyFall');
  assert.deepEqual(slices, [3, 5]);
  assert.deepEqual(fades, [1.35]);
  play(2.2, 'special');
  play(2.2, 'special', 1);
  play(3.3, 'special');
  play(3.3, 'special', 1);
  assert.deepEqual(slices.slice(2), [6, 0, 0, 6]);
  assert.ok(levels[3] < levels[4], 'effort under the other fighter’s line is quieter');
  bank.announce('ko');
  play(3.5, 'hurtHeavy');
  assert.equal(slices.length, 7);
  bank.stop();
  play(3.6, 'special');
  assert.equal(slices.at(-1), 6);
});

test('all twelve one-second fighter takes contain mono PCM audio and finish before the next cue', () => {
  for (const id of Object.keys(CHARACTERS)) {
    const wav = readFileSync(`public/assets/audio/fighters/${id}.wav`);
    const hz = wav.readUInt32LE(24);
    assert.equal(wav.readUInt16LE(22), 1);
    assert.equal(wav.readUInt16LE(34), 16);
    const pcm = wav.subarray(wav.indexOf('data') + 8);
    assert.equal(pcm.length, 12 * hz * 2);
    for (let i = 0; i < 12; i++) {
      const take = pcm.subarray(i * hz * 2, (i + 1) * hz * 2);
      assert.ok(take.some(byte => byte !== 0), id);
      assert.ok(take.subarray(-240).every(byte => byte === 0), id);
    }
  }
});
