import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { beginMove } from '../engine/commandParser';
import { createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';
import { COMBAT_MIX, DuckingBus } from './combatMix';
import { ProjectileAudio, screenPan } from './spatialAudio';

const idle = createEmptyInput();

function ready() {
  const state = createMatchState('soy', 'soy', 'medium');
  for (let i = 0; i < 96; i++) stepMatch(state, idle, idle);
  state.fighters[0].x = 110;
  state.fighters[1].x = 850;
  return state;
}

test('panning follows camera centre and zoom, with headroom at either wall', () => {
  const camera = { x: 385, zoom: 1.25 };
  assert.equal(screenPan(385, camera), 0);
  assert.equal(screenPan(305, camera), screenPan(380));
  assert.equal(screenPan(465, camera), -screenPan(305, camera));
  assert.equal(screenPan(999, camera), 0.74);
  assert.equal(screenPan(-100, camera), -0.74);
});

test('simultaneous mirror swings follow their own fighters after crossing sides', () => {
  const s = ready();
  s.fighters[0].x = 850;
  s.fighters[1].x = 110;
  stepMatch(s, { ...idle, a1M: true }, { ...idle, a2H: true });
  assert.deepEqual(s.audioPositions, [850, 110]);
  stepMatch(s, idle, idle);
  assert.deepEqual(s.audioPositions, []);
});

test('a projectile launches and gets blocked on opposite sides', () => {
  const s = ready();
  beginMove(s, s.fighters[0], CHARACTERS.soy.moves.special1);
  const positions: [string, number][] = [];
  for (let i = 0; i < 110; i++) {
    stepMatch(s, idle, { ...idle, right: i >= 55 });
    s.audioEvents.forEach((cue, j) => {
      if (cue === 'waveRelease' || cue === 'block') positions.push([cue, Math.sign(screenPan(s.audioPositions[j]!))]);
    });
  }
  assert.deepEqual(positions, [['waveRelease', -1], ['block', 1]]);
});

test('flight pans once per live projectile, fades on clash and stops on pause', () => {
  const s = ready();
  for (const fighter of s.fighters) beginMove(s, fighter, CHARACTERS.soy.moves.special1);
  const pans: number[] = [], stops: number[] = [];
  let starts = 0;
  const connect = (node: AudioNode) => node;
  const ctx = {
    currentTime: 1,
    createBufferSource: () => ({ connect, start() { starts++; }, stop(time: number) { stops.push(time); } }),
    createBiquadFilter: () => ({ connect, frequency: {}, Q: {} }),
    createGain: () => ({ connect, gain: { setTargetAtTime() {} } }),
    createStereoPanner: () => ({ connect, pan: { setTargetAtTime(value: number) { pans.push(value); } } }),
  };
  const audio = new ProjectileAudio(ctx as unknown as AudioContext, {} as AudioBuffer, {} as AudioNode);
  for (let i = 0; i < 90; i++) {
    stepMatch(s, idle, idle);
    audio.update(s);
    if (starts === 2) {
      audio.stop();
      audio.update(s);
    }
    if (s.audioEvents.includes('projectileClash')) break;
  }
  assert.equal(starts, 4);
  assert.ok(pans[0] < 0 && pans[1] > 0 && pans[2] > pans[0] && pans[3] < pans[1]);
  assert.equal(s.projectiles.length, 0);
  assert.deepEqual(stops, Array(4).fill(1.04));
});

test('stronger cues take priority and recovery uses audio time, independent of user volume', () => {
  assert.equal(COMBAT_MIX.hitLight, undefined);
  assert.equal(COMBAT_MIX.block, undefined);
  const changes: number[][] = [];
  const gain = {
    cancelScheduledValues(time: number) { changes.push([time]); },
    setTargetAtTime(level: number, time: number) { changes.push([level, time]); },
  };
  const ctx = { currentTime: 2, createGain: () => ({ gain, connect() {} }) };
  const bus = new DuckingBus(ctx as unknown as AudioContext, {} as AudioNode);
  bus.duck(0.76, 0.1);
  bus.duck(0.45, 1.25);
  ctx.currentTime = 2.5;
  bus.duck(0.62, 0.17);
  assert.deepEqual(changes, [[2], [0.76, 2], [1, 2.1], [2], [0.45, 2], [1, 3.25]]);
  bus.reset();
  bus.duck(0.76, 0.1);
  assert.deepEqual(changes.slice(-5), [[2.5], [1, 2.5], [2.5], [0.76, 2.5], [1, 2.6]]);
});
