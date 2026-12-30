import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { beginMove } from '../engine/commandParser';
import { resolveNormalMove } from '../engine/inputBuffer';
import { BUTTON_LIST, createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';
import type { CharacterId, MatchState } from '../types';
import { STRIKE_SLICE, strikeSound } from './strikeEffects';

const idle = createEmptyInput();
const roster = ['soy', 'damian', 'dylan', 'lorena'] as const;

function ready(id: CharacterId, distance: number, slot: 0 | 1 = 0) {
  const opponent = id === 'damian' ? 'soy' : 'damian';
  const state = createMatchState(slot === 0 ? id : opponent, slot === 1 ? id : opponent, 'medium');
  for (let i = 0; i < 96; i++) stepMatch(state, idle, idle);
  state.fighters[0].x = 480 - distance / 2;
  state.fighters[1].x = 480 + distance / 2;
  return state;
}

function pairs(state: MatchState) {
  return state.audioEvents.flatMap((cue, i) => {
    const source = state.strikeSources[i];
    return source ? [strikeSound(cue, source)?.pair] : [];
  });
}

test('all 34 strike sounds have two distinct mono takes with silent tails', () => {
  const wav = readFileSync('public/assets/audio/strikes/strikes.wav');
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  const size = Math.round(wav.readUInt32LE(24) * STRIKE_SLICE) * 2;
  const pcm = wav.subarray(wav.indexOf('data') + 8);
  assert.equal(pcm.length, 68 * size);
  const takes = new Set<string>();
  for (let i = 0; i < pcm.length; i += size) {
    const take = pcm.subarray(i, i + size);
    assert.ok(take.some(v => v !== 0));
    assert.ok(take.subarray(-480).every(v => v === 0));
    takes.add(take.toString('base64'));
  }
  assert.equal(takes.size, 68);
});

test('all six buttons keep their sound across standing, crouching and jumping normals', () => {
  for (const [fighter, id] of roster.entries()) {
    for (const [i, button] of BUTTON_LIST.entries()) {
      for (const pose of ['stand', 'crouch', 'jump']) {
        const move = resolveNormalMove(CHARACTERS[id], button, pose === 'crouch', pose === 'jump');
        const label = [id, pose, button].join(' ');
        const source = { attacker: id, move };
        assert.equal(strikeSound('swingLight', source)?.pair, i, label);
        assert.equal(strikeSound('hitLight', source)?.pair, 6 + fighter * 6 + i, label);
        assert.equal(strikeSound('block', source)?.pair, 30 + i % 3, label);
      }
    }
  }
});

test('each impact follows the attacking fighter on either side of the match', () => {
  for (const [fighter, id] of roster.entries()) {
    for (const slot of [0, 1] as const) {
      for (const [i, button] of BUTTON_LIST.entries()) {
        const state = ready(id, [110, 90, 94, 88][fighter], slot);
        const events = [];
        for (let tick = 0; tick < 35; tick++) {
          const input = tick === 0 ? { ...idle, [button]: true } : idle;
          stepMatch(state, slot === 0 ? input : idle, slot === 1 ? input : idle);
          events.push(...pairs(state));
        }
        assert.deepEqual(events, [i, 6 + fighter * 6 + i], id + ' ' + slot + ' ' + button);
      }
    }
  }
});

test('a swing produces one hit or guard on contact, with no repeats in hitstop or on misses', () => {
  for (const [i, button] of BUTTON_LIST.entries()) {
    for (const outcome of ['miss', 'hit', 'block']) {
      const state = ready('damian', outcome === 'miss' ? 350 : 86);
      const { startup, hitLevel } = CHARACTERS.damian.moves[button];
      const events = [];
      for (let tick = 0; tick < 45; tick++) {
        const block = tick >= startup - 1 && outcome === 'block';
        const guard = { ...idle, right: block, down: block && hitLevel === 'low' };
        stepMatch(state, tick === 0 ? { ...idle, [button]: true } : idle, guard);
        for (const pair of pairs(state)) events.push([tick, pair]);
      }
      const expected = [[0, i]];
      if (outcome !== 'miss') expected.push([startup, outcome === 'block' ? 30 + i % 3 : 12 + i]);
      assert.deepEqual(events, expected, button + ' ' + outcome);
    }
  }
});

test('simultaneous swings retain their own button and clear on the next tick', () => {
  const state = ready('soy', 350);
  stepMatch(state, { ...idle, a1M: true }, { ...idle, a2H: true });
  assert.deepEqual(pairs(state), [1, 5]);
  stepMatch(state, idle, idle);
  assert.equal(state.strikeSources.length, 0);
});

test('all three projectile guards use the energy deflection, separate from melee blocks', () => {
  for (const id of ['soy', 'dylan', 'lorena'] as const) {
    const state = ready(id, 260);
    beginMove(state, state.fighters[0], CHARACTERS[id].moves.special1);
    const sounds = [];
    for (let tick = 0; tick < 100; tick++) {
      stepMatch(state, idle, { ...idle, right: true });
      sounds.push(...pairs(state));
    }
    assert.deepEqual(sounds, [33], id);
  }
});
