import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ARENA_LEFT, GROUND_Y } from '../engine/constants';
import { createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';
import type { CharacterId } from '../types';
import { MOVEMENT_SLICE, MovementEffects } from './movementEffects';

const idle = createEmptyInput();
const jump = { ...idle, up: true };
const roster = ['soy', 'damian', 'dylan', 'lorena'] as const;

function ready(id: CharacterId, opponent: CharacterId = id) {
  const match = createMatchState(id, opponent, 'medium');
  for (let i = 0; i < 96; i++) stepMatch(match, idle, idle);
  return match;
}

test('the movement bank has four contacts per fighter and two wall sounds with clean tails', () => {
  const wav = readFileSync('public/assets/audio/movement/movement.wav');
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  const bytes = Math.round(wav.readUInt32LE(24) * MOVEMENT_SLICE) * 2;
  const pcm = wav.subarray(wav.indexOf('data') + 8);
  assert.equal(pcm.length, (4 * roster.length + 2) * bytes);
  for (let i = 0; i < pcm.length; i += bytes) {
    const clip = pcm.subarray(i, i + bytes);
    assert.ok(clip.some(value => value !== 0));
    assert.ok(clip.subarray(-480).every(value => value === 0));
  }
});

test('both fighters keep their own jump and landing cues, including simultaneous contacts', () => {
  for (const id of roster) {
    const s = ready(id);
    stepMatch(s, jump, jump);
    assert.deepEqual(s.audioEvents, ['jump', 'jump']);
    assert.deepEqual(s.movementSources, [0, 1]);
    let landings = 0;
    for (let t = 0; t < 64; t++) {
      stepMatch(s, idle, idle);
      if (s.audioEvents.includes('land')) {
        assert.deepEqual(s.audioEvents, ['land', 'land']);
        assert.deepEqual(s.movementSources, [0, 1]);
        assert.ok(s.fighters.every(f => f.y === GROUND_Y));
        landings++;
      } else {
        assert.equal(s.movementSources.length, 0);
      }
    }
    assert.equal(landings, 1, id);
  }
});

test('holding back at the wall makes no steps, walking away resumes both contacts', () => {
  for (const id of roster) {
    const s = ready(id);
    s.fighters[0].x = ARENA_LEFT;
    for (let t = 0; t < 48; t++) {
      stepMatch(s, { ...idle, left: true }, idle);
      assert.ok(!s.audioEvents.includes('step'), id);
    }
    let count = 0;
    for (let t = 0; t < 40; t++) {
      stepMatch(s, { ...idle, right: true }, idle);
      if (s.audioEvents.includes('step')) {
        assert.deepEqual(s.movementSources, [0]);
        count++;
      }
    }
    assert.ok(count >= 2, id);
  }
});

test('Lorena plants on the wall and pushes off six simulation ticks later', () => {
  const s = ready('lorena', 'damian');
  s.fighters[0].x = 109;
  const events = [];
  for (let t = 0; t < 80; t++) {
    stepMatch(s, t === 0 ? { ...jump, left: true } : t === 13 ? jump : idle, idle);
    for (const [i, cue] of s.audioEvents.entries()) events.push([t, cue, s.movementSources[i]]);
  }
  assert.deepEqual(events, [[0, 'jump', 0], [13, 'wallJump', 0], [19, 'wallPush', 0], [65, 'land', 0]]);
});

test('foot contacts alternate per fighter and pan with their position', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const offsets: number[] = [];
  const pans: number[] = [];
  const ctx = {
    currentTime: 0,
    decodeAudioData: async () => ({}),
    createBufferSource: () => ({
      playbackRate: {}, connect: (node: AudioNode) => node,
      start: (_time: number, offset: number) => offsets.push(Math.round(offset / MOVEMENT_SLICE)),
    }),
    createStereoPanner: () => ({ pan: { set value(n: number) { pans.push(n); } }, connect() {} }),
  };
  const sounds = new MovementEffects(ctx as unknown as AudioContext, {} as AudioNode);
  const [a, b] = ready('damian', 'lorena').fighters;
  assert.equal(sounds.play('step', a, 1), false);
  await new Promise(resolve => setImmediate(resolve));
  for (const fighter of [a, b, a, b]) sounds.play('step', fighter, 1);
  assert.deepEqual(offsets, [4, 13, 5, 12]);
  assert.ok(pans[0] < 0 && pans[1] > 0);
  assert.equal(sounds.play('slam', a, 1), false);
});
