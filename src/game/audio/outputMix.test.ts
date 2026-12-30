import assert from 'node:assert/strict';
import test from 'node:test';
import { createOutputMix } from './outputMix';

function setup() {
  const paths = new Map<object, object>();
  const node = () => ({
    connect(target: object) {
      paths.set(this, target);
      return target;
    },
  });
  const guard = { ...node(), curve: new Float32Array() };
  const ctx = {
    destination: {},
    createGain: () => ({ ...node(), gain: { value: 1 } }),
    createWaveShaper: () => guard,
  };
  const mix = createOutputMix(ctx as unknown as AudioContext);
  const sum = paths.get(mix.sfx) as GainNode;
  return { ...mix, sum, guard, paths, destination: ctx.destination };
}

test('announcements follow SFX volume and both sliders feed a single peak guard', () => {
  const { calls, sfx, music, sum, guard, paths, destination } = setup();
  assert.ok(calls.gain.value > 0 && calls.gain.value < 1);
  assert.equal(paths.get(calls), sfx);
  assert.notEqual(sfx, music);
  assert.equal(paths.get(music), sum);
  assert.equal(paths.get(sum), guard);
  assert.equal(paths.get(guard), destination);
});

test('the master preserves ordinary samples and rounds stacked peaks symmetrically', () => {
  const { sum, guard } = setup();
  const curve = guard.curve;
  const end = curve.length - 1;
  assert.equal(curve[end / 2], 0);
  for (let i = 0; i <= end; i++) {
    const input = (2 * i / end - 1) / sum.gain.value;
    const output = curve[i];
    if (Math.abs(input) <= 0.65) assert.ok(Math.abs(input - output) < 1e-6);
    if (i > 0) assert.ok(output >= curve[i - 1]);
    assert.equal(output + curve[end - i], 0);
  }
  const fullScale = Math.round((1 + sum.gain.value) * end / 2);
  assert.ok(curve[fullScale] > 0.8 && curve[fullScale] < curve[end]);
  assert.ok(curve[end] < 0.85);
});
