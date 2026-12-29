import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { SCREEN_EFFECTS, ScreenEffects } from './screenEffects';

test('versus and result slices are separate stereo effects with clean tails', () => {
  const wav = readFileSync('public/assets/audio/menu/showdown.wav');
  assert.equal(wav.readUInt16LE(22), 2);
  assert.equal(wav.readUInt16LE(34), 16);
  const rate = wav.readUInt32LE(24);
  const pcm = wav.subarray(wav.indexOf('data') + 8);
  let end = 0;
  for (const [name, [start, duration]] of Object.entries(SCREEN_EFFECTS)) {
    const first = Math.round(start * rate);
    assert.ok(first >= end, name);
    end = first + Math.round(duration * rate);
    assert.ok(end * 4 <= pcm.length, name);
    const clip = pcm.subarray(first * 4, end * 4);
    assert.ok(clip.some(byte => byte !== 0), name);
    assert.ok(clip.subarray(-480).every(byte => byte === 0), name);
  }
  assert.ok(SCREEN_EFFECTS.stamp[1] < 0.105);
});

test('skipping the results fades the active crowd once without replaying late effects', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const starts: number[][] = [];
  const stops: number[] = [];
  const fades: number[] = [];
  const ctx = {
    currentTime: 1,
    decodeAudioData: async () => ({}),
    createBufferSource: () => ({
      playbackRate: {},
      connect: (node: AudioNode) => node,
      start: (...args: number[]) => starts.push(args),
      stop: (time: number) => stops.push(time),
    }),
    createGain: () => ({
      gain: { setTargetAtTime: (_level: number, time: number) => fades.push(time) },
      connect() {},
    }),
  };
  const fx = new ScreenEffects(ctx as unknown as AudioContext, {} as AudioNode);
  fx.play('clash', 0.6);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(starts, []);
  fx.play('crowd', 0.2);
  assert.deepEqual(starts, [[1, ...SCREEN_EFFECTS.crowd]]);
  ctx.currentTime = 1.5;
  fx.stopCrowd();
  fx.stopCrowd();
  assert.deepEqual(fades, [1.5]);
  assert.deepEqual(stops, [1.56]);
});
