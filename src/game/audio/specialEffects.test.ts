import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { beginMove } from '../engine/commandParser';
import { createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';
import { soySpecial } from '../soyMoves';
import type { AudioCue, CharacterId, MoveButton, SpecialMoveId } from '../types';
import { SPECIAL_EFFECTS, SPECIAL_SLICE, SpecialEffects } from './specialEffects';

test('every special effect has a distinct mono slice with a silent tail', () => {
  const wav = readFileSync('public/assets/audio/specials/moves.wav');
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  const size = Math.round(wav.readUInt32LE(24) * SPECIAL_SLICE) * 2;
  const pcm = wav.subarray(wav.indexOf('data') + 8);
  assert.equal(pcm.length, SPECIAL_EFFECTS.length * size);
  assert.equal(new Set(SPECIAL_EFFECTS).size, SPECIAL_EFFECTS.length);
  const takes = new Set<string>();
  SPECIAL_EFFECTS.forEach((cue, index) => {
    const clip = pcm.subarray(index * size, (index + 1) * size);
    takes.add(clip.toString('base64'));
    assert.ok(clip.subarray(0, size / 5).some(value => value !== 0), cue);
    assert.ok(clip.subarray(-240).every(value => value === 0), cue);
  });
  assert.equal(takes.size, SPECIAL_EFFECTS.length);
});

const idle = createEmptyInput();
function run(id: CharacterId, move: SpecialMoveId, distance: number, strength?: MoveButton) {
  const state = createMatchState(id, id === 'damian' ? 'soy' : 'damian', 'medium');
  for (let i = 0; i < 96; i++) stepMatch(state, idle, idle);
  state.fighters[0].x = 480 - distance / 2;
  state.fighters[1].x = 480 + distance / 2;
  const data = CHARACTERS[id].moves[move]!;
  beginMove(state, state.fighters[0], strength ? soySpecial(data, strength) : data);
  const events: AudioCue[][] = [state.audioEvents];
  for (let tick = 1; tick <= 115; tick++) {
    stepMatch(state, idle, idle);
    events.push(state.audioEvents);
  }
  return {
    frames: (...wanted: AudioCue[]) => events.flatMap((cues, i) => cues.some(c => wanted.includes(c)) ? [i] : []),
    sounds: events.flat().filter(cue => SPECIAL_EFFECTS.some(effect => effect === cue)),
  };
}

test('the three projectiles have separate windups and release on their actual spawn ticks', () => {
  for (const [id, start, launch] of [
    ['soy', 'waveCharge', 'waveRelease'],
    ['lorena', 'kiCharge', 'kiRelease'],
    ['dylan', 'discGolf', 'discThrow'],
  ] as const) {
    const result = run(id, 'special1', 350);
    assert.deepEqual(result.sounds, [start, launch]);
    assert.deepEqual(result.frames(launch), [CHARACTERS[id].moves.special1.startup]);
  }
});

test('rising attacks and the barge launch on the first active tick, including on a miss', () => {
  for (const [id, move, launch] of [
    ['soy', 'special3', 'uppercutRise'],
    ['dylan', 'special2', 'flashArc'],
    ['damian', 'special1', 'bargeRush'],
  ] as const) {
    for (const distance of [85, 540]) {
      assert.deepEqual(run(id, move, distance).frames(launch), [CHARACTERS[id].moves[move]!.startup]);
    }
  }
});

test('an interrupted windup never plays its release', () => {
  const s = createMatchState('lorena', 'soy', 'medium');
  for (let i = 0; i < 96; i++) stepMatch(s, idle, idle);
  s.fighters[0].x = 420;
  s.fighters[1].x = 494;
  beginMove(s, s.fighters[0], CHARACTERS.lorena.moves.special1);
  const heard = [...s.audioEvents];
  for (let i = 0; i < 30; i++) {
    stepMatch(s, idle, i === 0 ? { ...idle, a1L: true } : idle);
    heard.push(...s.audioEvents);
  }
  assert.ok(heard.includes('kiCharge') && heard.includes('hitLight'));
  assert.ok(!heard.includes('kiRelease'));
});

test('flurries alternate passes and lead the final hit by three ticks through hitstop', () => {
  const rapid = run('lorena', 'special2', 86);
  assert.deepEqual(rapid.sounds, ['rapidStart', 'rapidKick', 'rapidReturn', 'rapidKick', 'rapidReturn', 'rapidFinish']);
  const bird = run('lorena', 'special3', 161);
  assert.deepEqual(bird.sounds, ['birdStart', 'birdTurn', 'birdReturn', 'birdTurn', 'birdFinish']);
  for (const attack of [rapid, bird]) {
    assert.deepEqual(attack.frames(...attack.sounds.slice(1)), attack.frames('hitLight', 'hitHeavy').map(t => t - 3));
  }
});

test('hurricane strength selects the number of rotations and always finishes once', () => {
  for (const [button, turns] of [['a2L', 2], ['a2M', 3], ['a2H', 4]] as const) {
    const result = run('soy', 'special2', 152, button);
    assert.deepEqual(result.sounds, [
      'hurricaneStart', ...['hurricaneTurn', 'hurricaneReturn', 'hurricaneTurn'].slice(0, turns - 1), 'hurricaneFinish',
    ]);
  }
});

test('only caught special throws sound the lift and each actual floor impact', () => {
  for (const [move, sequence] of [
    ['special2', ['scoop', 'docksideDrop', 'ringCrash']],
    ['special3', ['scoop', 'driverTurn', 'driverDrop', 'ringCrash']],
    ['atomicDrop', ['atomicLift', 'atomicDive', 'ringCrash']],
    ['doubleRussianSuplex', ['backArch', 'ringCrash', 'suplexPickup', 'dive', 'ringCrash']],
  ] as const) {
    assert.deepEqual(run('damian', move, 380).sounds, ['reach']);
    const caught = run('damian', move, 78);
    assert.deepEqual(caught.sounds, ['reach', ...sequence]);
    assert.deepEqual(caught.frames('ringCrash'), caught.frames('slam'));
  }
  assert.deepEqual(run('damian', 'spinningLariat', 119).sounds, ['lariat', 'armSweep', 'armReturn']);
  assert.deepEqual(run('damian', 'spinningClothesline', 91).sounds,
    ['clothesline', 'armSweep', 'armReturn', 'clotheslineFinish', 'armReturn']);
});

test('mirror casts vary without changing slices and cached banks fall back on missing cues', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new ArrayBuffer(1)));
  const heard: number[][] = [];
  const ctx = {
    currentTime: 0,
    decodeAudioData: async () => ({ duration: 24 * SPECIAL_SLICE }),
    createBufferSource: () => {
      const playbackRate = { value: 1 };
      return { playbackRate, connect() {}, start: (_t: number, offset: number) => heard.push([offset, playbackRate.value]) };
    },
  };
  const bank = new SpecialEffects(ctx as unknown as AudioContext, {} as AudioNode);
  assert.equal(bank.play('waveRelease'), false);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(bank.play('uppercutRise'), false);
  assert.equal(bank.play('hitLight'), false);
  bank.play('waveRelease');
  bank.play('waveRelease');
  assert.deepEqual(heard.map(([offset]) => offset), [SPECIAL_SLICE, SPECIAL_SLICE]);
  assert.notEqual(heard[0][1], heard[1][1]);
});
