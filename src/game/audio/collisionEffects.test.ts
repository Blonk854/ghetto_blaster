import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { beginMove } from '../engine/commandParser';
import { createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';
import type { CharacterId, MatchState } from '../types';
import { COLLISIONS, COLLISION_SLICE, StrikeEffects } from './strikeEffects';

const idle = createEmptyInput();
const shooters = ['soy', 'lorena', 'dylan'] as const;

function ready(a: CharacterId, b: CharacterId, distance: number) {
  const s = createMatchState(a, b, 'medium');
  for (let i = 0; i < 96; i++) stepMatch(s, idle, idle);
  s.fighters[0].x = 480 - distance / 2;
  s.fighters[1].x = 480 + distance / 2;
  return s;
}

function special(s: MatchState, slot: 0 | 1) {
  const f = s.fighters[slot];
  beginMove(s, f, CHARACTERS[f.charId].moves.special1);
}

function contacts(s: MatchState) {
  return s.strikeSources.flatMap((source, i) =>
    source && source !== 'projectile' && 'collision' in source
      ? [{ ...source, cue: s.audioEvents[i] }] : []);
}

test('each collision has two distinct mono takes with clean tails', () => {
  const wav = readFileSync('public/assets/audio/strikes/collisions.wav');
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  const size = Math.round(wav.readUInt32LE(24) * COLLISION_SLICE) * 2;
  const pcm = wav.subarray(wav.indexOf('data') + 8);
  assert.equal(pcm.length, COLLISIONS.length * 2 * size);
  const takes = new Set<string>();
  for (let i = 0; i < pcm.length; i += size) {
    const take = pcm.subarray(i, i + size);
    assert.ok(take.subarray(0, 640).some(v => v !== 0));
    assert.ok(take.subarray(-480).every(v => v === 0));
    takes.add(take.toString('base64'));
  }
  assert.equal(takes.size, COLLISIONS.length * 2);
});

test('every projectile pairing cancels with one clash and no guard or hit', () => {
  for (const a of shooters) for (const b of shooters) {
    const s = ready(a, b, 500);
    special(s, 0);
    special(s, 1);
    const heard = [];
    for (let i = 0; i < 70; i++) {
      stepMatch(s, idle, idle);
      assert.ok(!s.audioEvents.includes('block') && !s.audioEvents.includes('hitHeavy'));
      heard.push(...contacts(s));
    }
    assert.equal(heard.length, 1, a + ' vs ' + b);
    assert.equal(heard[0].cue, 'projectileClash');
    assert.equal(heard[0].collision, a === 'dylan' || b === 'dylan' ? 'discClash' : 'energyClash');
    assert.equal(s.projectiles.length, 0);
    assert.ok(s.fighters.every(f => f.health === f.maxHealth));
  }
});

test('direct hits follow the projectile owner and only fire once through hitstop', () => {
  for (const id of shooters) for (const slot of [0, 1] as const) {
    const s = ready(slot === 0 ? id : 'damian', slot === 1 ? id : 'damian', 345);
    special(s, slot);
    const heard = [];
    for (let i = 0; i < 70; i++) {
      stepMatch(s, idle, idle);
      heard.push(...contacts(s));
    }
    assert.equal(heard.length, 1);
    assert.equal(heard[0].collision, { soy: 'waveHit', lorena: 'kiHit', dylan: 'discHit' }[id]);
    assert.equal(heard[0].cue, 'hitHeavy');
    assert.equal(heard[0].x > 480, slot === 0);
  }
});

test('armour distinguishes a jab, heavy kick and projectile and keeps the barge active', () => {
  for (const [button, distance, start, expected] of [
    ['a1L', 143, 0, 'armorLight'], ['a2H', 174, 5, 'armorHeavy'], ['special1', 347, 30, 'armorProjectile'],
  ] as const) {
    const s = ready(button === 'special1' ? 'lorena' : 'soy', 'damian', distance);
    const [a, b] = s.fighters;
    const move = CHARACTERS[a.charId].moves[button];
    beginMove(s, a, move);
    const heard = [];
    for (let tick = 0; tick < start + 17; tick++) {
      if (tick === start) special(s, 1);
      stepMatch(s, idle, idle);
      if (s.audioEvents.includes('armor')) {
        assert.deepEqual(s.audioEvents, ['armor']);
        assert.equal(b.currentMove?.name, 'Bouncer Barge');
        assert.equal(b.maxHealth - b.health, Math.round(move.damage * 0.45));
        assert.equal(s.hitstopFrames, 5);
      }
      heard.push(...contacts(s));
    }
    assert.deepEqual(heard.map(e => [e.cue, e.collision]), [['armor', expected]]);
  }
});

test('collision takes alternate, pan to the contact and fall back before decoding', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(8)));
  const starts: number[] = [], pans: number[] = [];
  const ctx = {
    currentTime: 0,
    decodeAudioData: async () => ({}),
    createBufferSource: () => ({
      playbackRate: {}, connect: (node: AudioNode) => node,
      start: (_time: number, offset: number) => starts.push(offset / COLLISION_SLICE),
    }),
    createStereoPanner: () => ({ pan: { set value(n: number) { pans.push(n); } }, connect() {} }),
  };
  const effects = new StrikeEffects(ctx as unknown as AudioContext, {} as AudioNode);
  assert.equal(effects.play('armor', { collision: 'armorLight', x: 130 }, 1), false);
  await new Promise(resolve => setImmediate(resolve));
  for (const x of [130, 830, 480]) effects.play('armor', { collision: 'armorLight', x }, 1);
  assert.deepEqual(starts, [10, 11, 10]);
  assert.ok(pans[0] < 0 && pans[1] > 0 && pans[2] === 0);
});
