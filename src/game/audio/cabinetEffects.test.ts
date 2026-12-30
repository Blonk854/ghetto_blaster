import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CABINET, CabinetEffects, DIFFICULTY_RATE } from './cabinetEffects';

test('cabinet effects have distinct mono recordings with silent tails and fit their UI transitions', () => {
  const wav = readFileSync('public/assets/audio/menu/cabinet.wav');
  const rate = wav.readUInt32LE(24);
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  const pcm = wav.subarray(wav.indexOf('data') + 8);
  const takes = new Set<string>();
  let end = 0;
  for (const [cue, [start, duration]] of Object.entries(CABINET)) {
    const first = Math.round(start * rate) * 2;
    assert.equal(first, end, cue);
    end = first + Math.round(duration * rate) * 2;
    const clip = pcm.subarray(first, end);
    assert.ok(clip.subarray(0, Math.round(rate * 0.08)).some(byte => byte !== 0), cue);
    assert.ok(clip.subarray(-256).every(byte => byte === 0), cue);
    takes.add(clip.toString('base64'));
  }
  assert.equal(end, pcm.length);
  assert.equal(takes.size, Object.keys(CABINET).length);
  assert.ok(CABINET.roll[1] < 0.066);
  assert.ok(CABINET.stageLock[1] < 0.34);
  assert.ok(58 / 120 + CABINET.lock[1] < 0.82);
  assert.ok(CABINET.title[1] < (1260 - 890) / 1000);
});

test('unloaded controls fall back immediately and the matchup lock follows the foot plant', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  let duration = 1;
  const starts: number[][] = [];
  const ctx = {
    currentTime: 2,
    decodeAudioData: async () => ({ duration }),
    createBufferSource() {
      const playbackRate = { value: 1 };
      return { playbackRate, connect() {}, start: (...args: number[]) => starts.push([...args, playbackRate.value]) };
    },
  } as unknown as AudioContext;
  const out = {} as AudioNode;
  const stale = new CabinetEffects(ctx);
  assert.equal(stale.play(out, 'cursor'), false);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(stale.play(out, 'pause'), false);
  duration = 6.03;
  const bank = new CabinetEffects(ctx);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(starts, []);
  bank.play(out, 'matchup');
  bank.play(out, 'lock', 1, 58 / 120);
  assert.deepEqual(starts, [[2, ...CABINET.matchup, 1], [2 + 58 / 120, ...CABINET.lock, 1]]);
  for (const rate of Object.values(DIFFICULTY_RATE)) bank.play(out, 'difficulty', rate);
  const [easy, normal, hard] = starts.slice(2).map(event => event[3]);
  assert.ok(easy < normal && normal < hard);
});
