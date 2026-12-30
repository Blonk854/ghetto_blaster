import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { beginMove } from '../engine/commandParser';
import { GROUND_Y } from '../engine/constants';
import { createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';
import { animationFor } from '../sprites/spriteMetadata';
import type { CharacterId, InputState, MatchState } from '../types';
import { THROW_CUES, THROW_SLICE } from './throwEffects';

const idle = createEmptyInput();
const roster = ['soy', 'damian', 'dylan', 'lorena'] as const;

function ready(a: CharacterId, b: CharacterId, distance = 77) {
  const s = createMatchState(a, b, 'medium');
  for (let i = 0; i < 96; i++) stepMatch(s, idle, idle);
  s.fighters[0].x = 390;
  s.fighters[1].x = 390 + distance;
  return s;
}

function record(s: MatchState, inputs: (t: number) => [InputState, InputState]) {
  const events = [];
  for (let tick = 0; tick < 160; tick++) {
    stepMatch(s, ...inputs(tick));
    for (const [index, cue] of s.audioEvents.entries()) {
      if (!THROW_CUES.some(name => name === cue)) continue;
      const slot = s.movementSources[index];
      assert.notEqual(slot, undefined, cue);
      const f = s.fighters[slot!];
      events.push({ cue, slot, tick, frame: f.animFrame, anim: f.animId, y: f.y });
    }
  }
  return events;
}

test('each throw sound has two distinct cleanly separated mono takes', () => {
  const wav = readFileSync('public/assets/audio/throws/throws.wav');
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  const size = Math.round(wav.readUInt32LE(24) * THROW_SLICE) * 2;
  const pcm = wav.subarray(wav.indexOf('data') + 8);
  assert.equal(pcm.length, THROW_CUES.length * 2 * size);
  const takes = new Set<string>();
  for (let i = 0; i < pcm.length; i += size) {
    const take = pcm.subarray(i, i + size);
    assert.ok(take.some(v => v !== 0));
    assert.ok(take.subarray(-480).every(v => v === 0));
    takes.add(take.toString('base64'));
  }
  assert.equal(takes.size, 2 * THROW_CUES.length);
});

test('grip and turn follow the thrower, then the landing and recovery follow the target', () => {
  for (const id of roster) {
    const other = id === 'damian' ? 'soy' : 'damian';
    const s = ready(id, other);
    const button = id === 'damian' ? 'a2M' : 'a1M';
    const events = record(s, t => [t === 0 ? { ...idle, right: true, [button]: true } : idle, idle]);
    const motion = id === 'lorena' ? ['throwTurn'] : ['throwLift', 'throwTurn'];
    assert.deepEqual(events.map(e => e.cue), ['throwReach', 'grab', ...motion, 'slam', 'getUp', 'footPlant'], id);
    assert.ok(events.slice(0, -3).every(e => e.slot === 0));
    assert.ok(events.slice(-3).every(e => e.slot === 1 && e.y === GROUND_Y));
    assert.ok(events[2].tick > events[1].tick + 1);
  }
});

test('sweeps sound once on the back impact and plant the feet on the last wakeup drawing', () => {
  for (const id of roster) {
    const s = ready(id, 'lorena', 100);
    const events = record(s, t => [idle, { ...idle, down: t < 24, a2H: t === 8 }]);
    assert.deepEqual(events.map(e => e.cue), ['bodyFall', 'getUp', 'footPlant'], id);
    assert.equal(events[0].frame, id === 'soy' ? 2 : 3, id);
    assert.equal(events[0].y, GROUND_Y);
    assert.equal(events[1].frame, 0);
    assert.equal(events[2].frame, animationFor(id, 'wakeup').frameCount - 1);
    assert.ok(events.every(e => e.slot === 0));
  }
});

test('an air toss releases before the slam and a finishing throw has no wakeup', () => {
  for (const id of ['lorena', 'dylan', 'damian'] as const) {
    for (const ko of [false, true]) {
      const s = ready(id, 'soy', 68);
      if (ko) s.fighters[1].health = 1;
      const events = record(s, t => [
        { ...idle, up: t === 0, right: t === 13, a1M: t === 13 },
        { ...idle, up: t === 0 },
      ]);
      const release = events.find(e => e.cue === 'airRelease');
      const slams = events.filter(e => e.cue === 'slam');
      assert.ok(release, id);
      assert.equal(slams.length, 1, id);
      assert.ok(slams[0].tick > release.tick && slams[0].y === GROUND_Y);
      assert.equal(events.filter(e => e.cue === 'getUp' || e.cue === 'footPlant').length, ko ? 0 : 2);
    }
  }
});

test('a missed throw cannot lift, slam or wake a fighter', () => {
  const s = ready('damian', 'soy', 340);
  beginMove(s, s.fighters[0], CHARACTERS.damian.moves.special2);
  assert.deepEqual(record(s, () => [idle, idle]), []);
});
