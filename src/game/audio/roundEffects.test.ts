import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { MATCH_OVER_WINNER_FRAMES } from '../engine/constants';
import { createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';
import { ROUND_EFFECTS, roundCue, RoundEffects } from './roundEffects';

test('each stereo round effect has a silent tail and fits its banner', () => {
  const wav = readFileSync('public/assets/audio/rounds/rounds.wav');
  assert.equal(wav.readUInt16LE(22), 2);
  assert.equal(wav.readUInt16LE(34), 16);
  const rate = wav.readUInt32LE(24);
  const pcm = wav.subarray(wav.indexOf('data') + 8);
  let end = 0;
  for (const [name, [start, duration]] of Object.entries(ROUND_EFFECTS)) {
    const first = Math.round(start * rate);
    assert.equal(first, end, name);
    end = first + Math.round(duration * rate);
    const clip = pcm.subarray(first * 4, end * 4);
    assert.ok(clip.some(byte => byte !== 0), name);
    assert.ok(clip.subarray(-960).every(byte => byte === 0), name);
  }
  assert.equal(end * 4, pcm.length);
  assert.ok(ROUND_EFFECTS.finalRoundBanner[1] < 57 / 60);
  assert.ok(ROUND_EFFECTS.victory[1] < MATCH_OVER_WINNER_FRAMES / 60);
});

const idle = createEmptyInput();

test('round and fight banners stay paired with exactly one announcer call', () => {
  for (const number of [1, 2, 3, 4]) {
    const state = createMatchState('damian', 'soy', 'medium');
    state.roundNumber = number;
    const cues = [];
    for (let tick = 1; tick <= 96; tick++) {
      stepMatch(state, idle, idle);
      for (const cue of state.audioEvents) cues.push([tick, roundCue(cue, state)]);
    }
    assert.deepEqual(cues, [
      [1, number >= 3 ? 'finalRoundBanner' : 'roundBanner'],
      [1, 'announcerRound' + Math.min(3, number)],
      [58, 'fightBanner'], [58, 'announcerFight'],
    ]);
  }
});

test('only a decisive single knockout gets the extended finish', () => {
  const match = createMatchState('dylan', 'lorena', 'medium');
  match.lastRoundOutcome = { kind: 'KO', winner: 0 };
  assert.equal(roundCue('ko', match), 'ko');
  match.isMatchWinningFinish = true;
  assert.equal(roundCue('ko', match), 'matchKo');
  match.lastRoundOutcome = { kind: 'DOUBLE_KO' };
  assert.equal(roundCue('ko', match), 'ko');
  for (const slot of [0, 1] as const) {
    match.winnerSlot = slot;
    assert.equal(roundCue('victory', match), 'victory');
  }
});

test('a fourth-round timeout draw plays neither a start bell nor a winner call', () => {
  const s = createMatchState('soy', 'soy', 'medium');
  s.roundNumber = 4;
  for (let tick = 0; tick < 96; tick++) stepMatch(s, idle, idle);
  s.timerSeconds = 1;
  s.timerSubFrame = 59;
  const events = [];
  for (let tick = 0; tick < 150; tick++) {
    stepMatch(s, idle, idle);
    for (const cue of s.audioEvents) events.push(roundCue(cue, s));
  }
  assert.equal(s.winnerSlot, 'DRAW');
  assert.deepEqual(events, ['timeOver', 'draw']);
});

test('late loads never replay missed banners and a stale end cannot cancel a new effect', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const starts: number[][] = [];
  const stops: number[] = [];
  const sources: AudioBufferSourceNode[] = [];
  const ctx = {
    currentTime: 1,
    decodeAudioData: async () => ({}),
    createBufferSource: () => {
      const node = {
        connect: (dest: AudioNode) => dest,
        start: (...args: number[]) => starts.push(args),
        stop: (time: number) => stops.push(time),
      } as unknown as AudioBufferSourceNode;
      sources.push(node);
      return node;
    },
    createGain: () => ({ gain: { setTargetAtTime() {} }, connect() {} }),
  };
  const fx = new RoundEffects(ctx as unknown as AudioContext, {} as AudioNode);
  assert.equal(fx.play('roundBanner'), false);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(starts, []);
  fx.play('matchKo');
  ctx.currentTime = 1.5;
  fx.play('victory');
  sources[0].onended!(new Event('ended'));
  ctx.currentTime = 2;
  fx.stop();
  fx.stop();
  assert.deepEqual(starts, [[1, ...ROUND_EFFECTS.matchKo], [1.5, ...ROUND_EFFECTS.victory]]);
  assert.deepEqual(stops, [1.55, 2.05]);
});
