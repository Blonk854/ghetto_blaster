import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { beginMove } from '../engine/commandParser';
import { createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';
import { isCritical } from '../matchFeedback';
import type { CharacterId, MatchState } from '../types';
import { FEEDBACK_SLICES, FeedbackEffects } from './feedbackEffects';

const idle = createEmptyInput();

function ready(a: CharacterId = 'lorena', b: CharacterId = 'damian') {
  const state = createMatchState(a, b, 'medium');
  for (let i = 0; i < 96; i++) stepMatch(state, idle, idle);
  return state;
}

function feedback(s: MatchState) {
  return s.audioEvents.flatMap((cue, i) =>
    cue in FEEDBACK_SLICES ? [[cue, s.movementSources[i]]] : []);
}

test('feedback slices have distinct attacks and end in silence', () => {
  const wav = readFileSync('public/assets/audio/feedback/feedback.wav');
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  const rate = wav.readUInt32LE(24);
  const pcm = wav.subarray(wav.indexOf('data') + 8);
  let end = 0;
  for (const [offset, duration] of Object.values(FEEDBACK_SLICES)) {
    assert.equal(Math.round(offset * rate) * 2, end);
    const clip = pcm.subarray(end, end + Math.round(duration * rate) * 2);
    assert.ok(clip.some(v => v !== 0));
    assert.ok(clip.subarray(-320).every(v => v === 0));
    end += clip.length;
  }
  assert.equal(end, pcm.length);
});

test('two punches into rapid kicks sound exactly four milestones, including through hitstop', () => {
  const s = ready();
  const [a, b] = s.fighters;
  a.x = 823;
  b.x = 904;
  const cues = [];
  let cancel = -1;
  for (let t = 0; t < 145; t++) {
    const input = { ...idle, a1L: t === 0, a1M: a.comboCount === 1 && a.moveHasHit && !s.hitstopFrames };
    if (a.comboCount === 2) {
      if (cancel < 0) cancel = t;
      input.down = t - cancel < 2;
      input.left = t > cancel && t - cancel <= 2;
      input.a2H = t - cancel === 2;
    }
    const hp = b.health;
    stepMatch(s, input, idle);
    for (const cue of feedback(s)) {
      assert.ok(b.health < hp);
      cues.push([a.comboCount, ...cue]);
    }
  }
  assert.deepEqual(cues, [[2, 'combo2', 0], [3, 'combo3', 0], [5, 'combo5', 0], [8, 'combo8', 0]]);
  assert.equal(a.comboCount, 0);
});

test('blocked flurries give no combo sound and chip damage can trigger critical health', () => {
  const s = ready();
  const [a, b] = s.fighters;
  a.x = 823;
  b.x = 904;
  b.health = b.maxHealth / 5;
  assert.equal(isCritical(b), false);
  beginMove(s, a, CHARACTERS.lorena.moves.special2);
  const heard = [];
  for (let t = 0; t < 95; t++) {
    stepMatch(s, idle, { ...idle, right: true });
    heard.push(...feedback(s));
  }
  assert.equal(a.comboCount, 0);
  assert.ok(isCritical(b));
  assert.deepEqual(heard, [['criticalHealth', 1]]);
});

test('health warnings follow HUD slots, merge without overlapping and repeat on active ticks', () => {
  const s = ready();
  const [a, b] = s.fighters;
  a.x = 720;
  b.x = 240;
  a.health = a.maxHealth / 5 - 1;
  const heard = [];
  for (let t = 0; t < 300; t++) {
    if (t === 10) b.health = 1;
    if (t === 20) s.hitstopFrames = 7;
    stepMatch(s, idle, idle);
    for (const cue of feedback(s)) heard.push([t, ...cue]);
  }
  assert.deepEqual(heard, [
    [6, 'criticalHealth', 0], [58, 'criticalHealth', undefined], [268, 'criticalHealth', undefined],
  ]);
});

test('finishing hits and time over suppress feedback, and a fresh round clears warnings', () => {
  for (const ko of [true, false]) {
    const s = ready('dylan', 'soy');
    const [a, b] = s.fighters;
    a.x = 400;
    b.x = 490;
    a.comboCount = 1;
    a.comboTimer = 30;
    b.health = ko ? 1 : 100;
    if (!ko) {
      s.timerSeconds = 1;
      s.timerSubFrame = 55;
    }
    for (let t = 0; t < 160; t++) {
      stepMatch(s, { ...idle, a1L: t === 0 }, idle);
      assert.deepEqual(feedback(s), []);
    }
    assert.equal(s.roundNumber, 2);
    assert.equal(s.healthWarning, undefined);
  }
});

test('feedback plays on the HUD side and stopping the match cancels active sounds', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(8)));
  const pans: number[] = [], stops: number[] = [];
  const ctx = {
    currentTime: 0,
    decodeAudioData: async () => ({}),
    createBufferSource: () => ({
      connect: (node: AudioNode) => node, start() {}, stop: (at: number) => stops.push(at),
    }),
    createGain: () => ({ connect: (node: AudioNode) => node, gain: { setTargetAtTime() {} } }),
    createStereoPanner: () => ({ pan: { set value(n: number) { pans.push(n); } }, connect() {} }),
  };
  const effects = new FeedbackEffects(ctx as unknown as AudioContext, {} as AudioNode);
  assert.equal(effects.play('combo2', 0), false);
  await new Promise(resolve => setImmediate(resolve));
  effects.play('combo3', 0);
  effects.play('combo5', 1);
  effects.play('criticalHealth');
  effects.stop();
  effects.stop();
  assert.ok(pans[0] < 0 && pans[1] > 0 && pans[2] === 0);
  assert.deepEqual(stops, [0.03, 0.03, 0.03]);
});
