import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { MATCH_OVER_WINNER_FRAMES } from '../engine/constants';
import { CrowdTracker } from '../crowd';
import { createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';
import { createVictorySequence, stepVictorySequence } from '../engine/victorySequences';
import { ROUND_EFFECTS, roundCue, RoundEffects, VICTORY_POSES } from './roundEffects';

test('each stereo round effect has a silent tail and fits its banner', () => {
  const wav = readFileSync('public/assets/audio/rounds/rounds.wav');
  assert.equal(wav.readUInt16LE(22), 2);
  assert.equal(wav.readUInt16LE(34), 16);
  const rate = wav.readUInt32LE(24);
  const pcm = wav.subarray(wav.indexOf('data') + 8);
  let end = 0;
  const poses = Object.values(VICTORY_POSES).flatMap(cues => Object.entries(cues));
  for (const [name, [start, duration]] of [...Object.entries(ROUND_EFFECTS), ...poses]) {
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
  assert.ok(ROUND_EFFECTS.perfectVictory[1] < MATCH_OVER_WINNER_FRAMES / 60);
  assert.ok(ROUND_EFFECTS.throwFinish[1] < 18 / 60);
});

const idle = createEmptyInput();

test('a finishing suplex saves the K.O. call and the crowd celebration for the second slam', () => {
  const state = createMatchState('damian', 'dylan', 'medium');
  state.roundNumber = 2;
  state.p1Rounds = 1;
  for (let tick = 0; tick < 96; tick++) stepMatch(state, idle, idle);
  state.fighters[0].x = 194;
  state.fighters[1].x = 271;
  state.fighters[1].health = 40;
  const crowd = new CrowdTracker();
  const events = [];
  let slams = 0;
  let finishTick = -1;
  for (let tick = 0; tick < 160; tick++) {
    const dir = [4, 1, 2, 3, 6][tick];
    stepMatch(state, { ...idle, left: dir === 1 || dir === 4, down: dir <= 3,
      right: dir === 3 || dir === 6, a2H: tick === 4 }, idle);
    if (state.audioEvents.includes('slam')) slams++;
    const response = crowd.observe(state);
    if (response) events.push([slams, response.cue]);
    for (const cue of state.audioEvents) {
      if (cue === 'ko') {
        assert.equal(roundCue(cue, state), 'throwFinish');
        finishTick = tick;
      }
      if (cue === 'victory') assert.ok(finishTick >= 0 && (tick - finishTick) / 60 > ROUND_EFFECTS.throwFinish[1]);
      if (cue === 'ko' || cue.startsWith('announcer')) events.push([slams, cue]);
    }
  }
  assert.deepEqual(events, [
    [0, 'gasp'], [2, 'finish'], [2, 'ko'], [2, 'announcerThrowKo'], [2, 'announcerWinner'],
  ]);
});

test('a timeout decided by health does not announce a draw', () => {
  const state = createMatchState('soy', 'soy', 'medium');
  for (let tick = 0; tick < 96; tick++) stepMatch(state, idle, idle);
  state.timerSeconds = 1;
  state.timerSubFrame = 59;
  state.fighters[1].health -= 1;
  stepMatch(state, idle, idle);
  assert.deepEqual(state.audioEvents.map(cue => roundCue(cue, state)), ['timeOver']);
});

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
      [1, number >= 3 ? 'finalRoundBanner' : number === 2 ? 'secondRoundBanner' : 'roundBanner'],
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
  assert.equal(roundCue('ko', match), 'doubleKo');
  for (const slot of [0, 1] as const) {
    match.winnerSlot = slot;
    assert.equal(roundCue('victory', match), 'victory');
  }
});

test('a perfect victory requires the actual KO winner to finish at full health', () => {
  const s = createMatchState('soy', 'lorena', 'medium');
  for (const slot of [0, 1] as const) {
    s.winnerSlot = slot;
    s.lastRoundOutcome = { kind: 'KO', winner: slot };
    assert.equal(roundCue('victory', s), 'perfectVictory');
    s.fighters[slot].health--;
    assert.equal(roundCue('victory', s), 'victory');
    s.fighters[slot].health++;
    s.lastRoundOutcome = { kind: 'TIME_OVER', winner: slot };
    assert.equal(roundCue('victory', s), 'victory');
  }
});

test('pose sounds fit each results animation and never repeat the winner banner', () => {
  for (const id of ['soy', 'damian', 'dylan', 'lorena'] as const) {
    const sequence = createVictorySequence(id);
    const heard = [];
    let end = 0;
    for (let tick = 0; tick < 120; tick++) {
      for (const cue of stepVictorySequence(sequence)) {
        if (cue === 'victory') continue;
        const clip = VICTORY_POSES[id][cue];
        assert.ok(clip, id + ' ' + cue);
        assert.ok(tick / 60 >= end);
        heard.push(cue);
        end = tick / 60 + clip[1];
      }
    }
    assert.deepEqual(heard, Object.keys(VICTORY_POSES[id]));
    assert.ok(end < 1.43);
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
  assert.deepEqual(events, ['timeOver', 'announcerDraw', 'draw']);
});

test('late loads never replay missed banners and a stale end cannot cancel a new effect', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const starts: number[][] = [];
  const stops: number[] = [];
  const sources: AudioBufferSourceNode[] = [];
  const ctx = {
    currentTime: 1,
    decodeAudioData: async () => ({ duration: 15.87 }),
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
  assert.equal(fx.playPose('soy', 'victory'), false);
  assert.equal(fx.playPose('soy', 'swingHeavy'), true);
  assert.deepEqual(starts.at(-1), [2, ...VICTORY_POSES.soy.swingHeavy!]);
  fx.stop();
  assert.deepEqual(stops, [1.55, 2.05, 2.05]);
});
