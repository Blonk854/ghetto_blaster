import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createMatchState } from '../engine/simulation';
import { STAGES } from '../venues';
import { CROWD_MIX, StageAmbience, STAGE_EFFECTS } from './stageAmbience';

test('each stage has a stereo bed and every environmental cue fits the mono bank', () => {
  const read = (name: string, channels: number) => {
    const wav = readFileSync('public/assets/audio/ambience/' + name + '.wav');
    assert.equal(wav.readUInt16LE(22), channels);
    assert.equal(wav.readUInt16LE(34), 16);
    return { rate: wav.readUInt32LE(24), data: wav.subarray(wav.indexOf('data') + 8) };
  };
  for (const id of STAGES) {
    const { data, rate } = read(id, 2);
    assert.ok(data.length >= 8 * rate * 4, id);
    assert.ok(data.some(value => value !== 0), id);
  }
  const crowd = read('crowd', 2);
  for (const [cue, { offset, duration }] of Object.entries(CROWD_MIX)) {
    const start = Math.round(offset * crowd.rate) * 4;
    const end = start + Math.round(duration * crowd.rate) * 4;
    assert.ok(end <= crowd.data.length, cue);
    assert.ok(crowd.data.subarray(start, end).some(byte => byte !== 0), cue);
  }
  const { data, rate } = read('effects', 1);
  let end = 0;
  for (const [name, [offset, duration]] of Object.entries(STAGE_EFFECTS)) {
    const start = Math.round(offset * rate);
    assert.ok(start >= end, name);
    end = start + Math.round(duration * rate);
    assert.ok(end * 2 <= data.length, name);
    const clip = data.subarray(start * 2, end * 2);
    assert.ok(clip.some(value => value !== 0), name);
    assert.ok(clip.subarray(-480).every(value => value === 0), name);
  }
});

function audioContext() {
  const starts: number[][] = [];
  const stops: number[] = [];
  const changes: number[] = [];
  const connect = (node: AudioNode) => node;
  const param = {
    setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {},
    setTargetAtTime: (level: number) => changes.push(level),
  };
  const ctx = {
    currentTime: 1,
    decodeAudioData: async () => ({}),
    createGain: () => ({ connect, gain: { ...param } }),
    createStereoPanner: () => ({ connect, pan: { ...param } }),
    createBufferSource: () => ({
      connect, playbackRate: { ...param },
      start: (...args: number[]) => starts.push(args),
      stop: (time: number) => stops.push(time),
    }),
  };
  return { ctx: ctx as unknown as AudioContext, starts, stops, changes };
}

const ready = () => new Promise(resolve => setImmediate(resolve));
const frame = {
  ...createMatchState('soy', 'damian', 'medium'),
  phase: 'FIGHTING', frameCount: 111, timerSeconds: 51, timerSubFrame: 0,
} as const;

test('court hitstop cannot retrigger a bounce and pausing suppresses cues', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const { ctx, starts, stops, changes } = audioContext();
  const court = new StageAmbience(ctx, {} as AudioNode, 'soy');
  await ready();
  court.update(frame);
  court.update({ ...frame, frameCount: 112 });
  court.setPaused(true);
  const next = { ...frame, timerSeconds: 50, timerSubFrame: 40 };
  court.update(next);
  assert.deepEqual(starts, [[1], [1, ...STAGE_EFFECTS.bounce]]);
  court.setPaused(false);
  court.update(next);
  assert.equal(starts.length, 3);
  court.update({ ...next, phase: 'ROUND_END' });
  court.stop();
  assert.deepEqual(changes, [1, 0, 1, 0.45, 0]);
  assert.deepEqual(stops, [1.08]);
});

test('a late decode after restarting cannot play over the selected bonus arena', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const { ctx, starts } = audioContext();
  const dock = new StageAmbience(ctx, {} as AudioNode, 'damian');
  dock.stop();
  const street = new StageAmbience(ctx, {} as AudioNode, 'detroit');
  await ready();
  dock.update({ ...frame, frameCount: 227 });
  street.update({ ...frame, frameCount: 467 });
  assert.deepEqual(starts, [[1], [1, ...STAGE_EFFECTS.flicker]]);
  street.stop();
});

test('cheers grow with the combo, stay out of hitstop and stop at pause or round reset', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const { ctx, starts, stops } = audioContext();
  const street = new StageAmbience(ctx, {} as AudioNode, 'detroit');
  await ready();
  const state = createMatchState('soy', 'lorena', 'medium');
  state.phase = 'FIGHTING';
  state.frameCount = 1;
  street.update(state);
  const [soy, lorena] = state.fighters;
  for (let hits = 1; hits <= 4; hits++) {
    state.frameCount += 15;
    soy.comboCount = hits;
    lorena.health -= 40;
    street.update(state);
    street.update(state);
    state.frameCount++;
    street.update(state);
  }
  const clips = () => starts.slice(1).map(args => args.slice(1));
  const slice = ({ offset, duration }: { offset: number; duration: number }) => [offset, duration];
  assert.deepEqual(clips(), [slice(CROWD_MIX.cheer), slice(CROWD_MIX.roar)]);
  assert.equal(stops.length, 1);
  street.setPaused(true);
  assert.equal(stops.length, 2);
  street.setPaused(false);
  state.frameCount++;
  state.phase = 'ROUND_END';
  state.lastRoundOutcome = { kind: 'KO', winner: 0 };
  street.update(state);
  state.frameCount++;
  state.audioEvents = ['land', 'slam'];
  street.update(state);
  assert.equal(clips().length, 3);
  assert.deepEqual(clips()[2], slice(CROWD_MIX.finish));
  state.frameCount++;
  state.roundNumber++;
  state.audioEvents = [];
  state.phase = 'INTRO';
  street.update(state);
  assert.equal(stops.length, 3);
  street.stop();
});
