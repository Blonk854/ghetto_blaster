import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test, { type TestContext } from 'node:test';
import { STAGES } from '../venues';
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

test('fighter, wall, clothing and floor takes are distinct with clean tails', () => {
  const wav = readFileSync('public/assets/audio/movement/movement.wav');
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  const bytes = Math.round(wav.readUInt32LE(24) * MOVEMENT_SLICE) * 2;
  const pcm = wav.subarray(wav.indexOf('data') + 8);
  assert.equal(pcm.length, (10 * roster.length + 4 + STAGES.length * 2) * bytes);
  const takes = new Set<string>();
  for (let i = 0; i < pcm.length; i += bytes) {
    const clip = pcm.subarray(i, i + bytes);
    takes.add(clip.toString('base64'));
    assert.ok(clip.subarray(0, bytes / 4).some(value => value !== 0));
    assert.ok(clip.subarray(-480).every(value => value === 0));
  }
  assert.equal(takes.size, pcm.length / bytes);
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

function movementBank(t: TestContext, duration = 23.2) {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const offsets: number[] = [];
  const pans: number[] = [];
  const ctx = {
    currentTime: 0,
    decodeAudioData: async () => ({ duration }),
    createGain: () => ({ gain: {}, connect() {} }),
    createBufferSource: () => ({
      playbackRate: {}, connect: (node: AudioNode) => node,
      start: (_time: number, offset: number) => offsets.push(Math.round(offset / MOVEMENT_SLICE)),
    }),
    createStereoPanner: () => ({ pan: { set value(n: number) { pans.push(n); } }, connect() {} }),
  };
  const sounds = new MovementEffects(ctx as unknown as AudioContext, {} as AudioNode);
  return { sounds, offsets, pans, loaded: new Promise(resolve => setImmediate(resolve)) };
}

test('forward and backward contacts alternate per fighter and pan with their position', async t => {
  const { sounds, offsets, pans, loaded } = movementBank(t);
  const [a, b] = ready('damian', 'lorena').fighters;
  assert.equal(sounds.play('step', a, 1), false);
  await loaded;
  for (const fighter of [a, b, a, b]) sounds.play('step', fighter, 1);
  for (let i = 0; i < 3; i++) sounds.play('step', a, 1);
  a.state = 'WALK_BACK';
  for (let i = 0; i < 3; i++) sounds.play('step', a, 1);
  assert.deepEqual(offsets, [10, 31, 11, 32, 12, 13, 10, 15, 14, 15]);
  assert.ok(pans[0] < 0 && pans[1] > 0);
  assert.equal(sounds.play('slam', a, 1), false);
});

test('a stale short bank leaves movement to the fallback sounds', async t => {
  const { sounds, offsets, loaded } = movementBank(t, 7.2);
  await loaded;
  sounds.setArena('detroit');
  assert.equal(sounds.play('land', ready('lorena').fighters[0], 1), false);
  assert.deepEqual(offsets, []);
});

test('each stage has its own floor pair, with no ground layer on the wall', async t => {
  const { sounds, offsets, pans, loaded } = movementBank(t);
  await loaded;
  const [a] = ready('lorena').fighters;
  const floors = new Set<number>();
  for (const arena of STAGES) {
    sounds.setArena(arena);
    offsets.length = 0;
    for (const cue of ['step', 'jump', 'land', 'wallJump', 'wallPush'] as const) {
      sounds.play(cue, a, 1, -0.3);
    }
    const floor = offsets[1];
    assert.deepEqual(offsets, [30, floor, 36, floor + 1, 37, floor, 40, 41]);
    floors.add(floor);
  }
  assert.equal(floors.size, STAGES.length);
  assert.ok(pans.every(p => p === -0.3));
  sounds.setArena();
  offsets.length = 0;
  sounds.play('land', a, 1);
  assert.deepEqual(offsets, [37]);
});

test('a moving reversal, stop, crouch and rise each play once, with no rustle on held inputs', async t => {
  const { sounds, offsets, loaded } = movementBank(t);
  await loaded;
  const s = ready('soy');
  for (let i = 0; i < 90; i++) {
    stepMatch(s, { ...idle, right: i < 18, left: i >= 18 && i < 36, down: i >= 50 && i < 71 }, idle);
    sounds.update(s);
    sounds.update(s);
  }
  assert.deepEqual(offsets, [8, 9, 42, 43]);
});

test('wall pressure, short taps and interrupted walking never produce a skid', async t => {
  const { sounds, offsets, loaded } = movementBank(t);
  await loaded;
  const s = ready('dylan');
  s.fighters[0].x = ARENA_LEFT;
  for (let i = 0; i < 54; i++) {
    stepMatch(s, { ...idle, left: i < 20, right: i === 24 || (i >= 30 && i < 45) }, idle);
    if (i === 44) s.hitstopFrames = 3;
    sounds.update(s);
  }
  assert.deepEqual(offsets, []);
});
