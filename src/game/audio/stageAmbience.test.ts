import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createMatchState } from '../engine/simulation';
import { STAGES } from '../venues';
import { CROWD_MIX, MURMUR, StageAmbience, STAGE_EFFECTS } from './stageAmbience';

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
  let cursor = 0;
  for (const [cue, { offset, duration, takes }] of Object.entries(CROWD_MIX)) {
    assert.equal(Math.round(offset * crowd.rate) * 4, cursor, cue);
    const size = Math.round(duration * crowd.rate) * 4;
    let previous: Buffer | undefined;
    for (let i = 0; i < takes; i++) {
      const clip = crowd.data.subarray(cursor, cursor + size);
      assert.ok(clip.some(byte => byte !== 0), cue);
      assert.ok(clip.subarray(-960).every(byte => byte === 0), cue);
      if (previous) assert.ok(!clip.equals(previous), cue);
      previous = clip;
      cursor += size;
    }
  }
  assert.equal(cursor, MURMUR.start * crowd.rate * 4);
  assert.equal(crowd.data.length, MURMUR.end * crowd.rate * 4);
  assert.ok(crowd.data.subarray(cursor).some(byte => byte !== 0));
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
  assert.deepEqual(starts, [[1, MURMUR.start], [1], [1, ...STAGE_EFFECTS.bounce]]);
  court.setPaused(false);
  court.update(next);
  assert.equal(starts.length, 4);
  court.update({ ...next, phase: 'ROUND_END' });
  court.stop();
  assert.deepEqual(changes, [1, 0.055 * 0.94, 0, 1, 0.45, 0, 0]);
  assert.deepEqual(stops, [1.08, 1.08]);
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
  assert.deepEqual(starts, [[1, MURMUR.start], [1], [1, ...STAGE_EFFECTS.flicker]]);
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
  const clips = () => starts.filter(args => args.length === 3).map(args => args.slice(1));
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

test('the crowd builds at critical health and in the final seconds without restarting either loop', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const { ctx, starts, changes } = audioContext();
  const stage = new StageAmbience(ctx, {} as AudioNode, 'roller');
  await ready();
  const s = createMatchState('soy', 'lorena', 'medium');
  s.phase = 'FIGHTING';
  s.frameCount = 1;
  stage.update(s);
  const quiet = changes.at(-1)!;
  s.frameCount++;
  s.timerSeconds = 10;
  stage.update(s);
  const late = changes.at(-1)!;
  s.frameCount++;
  s.fighters[0].state = 'BLOCK_STAND';
  s.fighters[0].health = 1;
  stage.update(s);
  const critical = changes.at(-1)!;
  assert.ok(quiet > 0 && quiet < late && late < critical);
  const count = changes.length;
  s.frameCount++;
  stage.update(s);
  assert.equal(changes.length, count);
  assert.equal(starts.length, 2);
  s.phase = 'ROUND_END';
  s.frameCount++;
  stage.update(s);
  assert.equal(changes.at(-1), 0);
  stage.stop();
});

test('fresh clashes alternate takes and a match win takes priority over an ongoing cheer', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const { ctx, starts, changes, stops } = audioContext();
  const stage = new StageAmbience(ctx, {} as AudioNode, 'detroit');
  await ready();
  const s = createMatchState('soy', 'lorena', 'medium');
  s.phase = 'FIGHTING';
  s.audioEvents = ['projectileClash'];
  s.strikeSources = [{ collision: 'energyClash', x: 200 }];
  for (const tick of [2, 2, 10, 100]) {
    s.frameCount = tick;
    stage.update(s);
  }
  s.frameCount++;
  s.phase = 'ROUND_END';
  s.isMatchWinningFinish = true;
  s.lastRoundOutcome = { kind: 'KO', winner: 0 };
  stage.update(s);
  const { cheer, ovation } = CROWD_MIX;
  assert.deepEqual(starts.filter(args => args.length === 3).map(args => args[1]),
    [cheer.offset, cheer.offset + cheer.duration, ovation.offset]);
  const stopped = stops.length;
  s.phase = 'MATCH_OVER';
  s.frameCount++;
  stage.update(s);
  assert.equal(stops.length, stopped);
  assert.equal(changes.at(-1), 0.22);
  stage.stop();
});

test('each stage detail plays once at its timer, animation or beat cue', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  for (const [arena, tick, detail] of [
    ['soy', 10, 'net'], ['damian', 260, 'metal'], ['dylan', 145, 'token'],
    ['lorena', 121, 'plaza'], ['lantern', 146, 'water'], ['roller', 316, 'skate'], ['detroit', 58, 'fire'],
  ] as const) {
    const { ctx, starts } = audioContext();
    const stage = new StageAmbience(ctx, {} as AudioNode, arena);
    await ready();
    const s = { ...frame, frameCount: tick, timerSeconds: 52, timerSubFrame: 43 };
    stage.update(s, 7);
    stage.update(s, 7);
    stage.update({ ...s, frameCount: tick + 1 }, 7);
    assert.deepEqual(starts.filter(args => args.length === 3), [[1, ...STAGE_EFFECTS[detail]]], arena);
    stage.stop();
  }
});
