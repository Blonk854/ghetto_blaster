import assert from 'node:assert/strict';
import test from 'node:test';
import { BackgroundMusicEngine, STAGE_TRACKS, TITLE_TRACK } from './musicEngine';
import { createMusicMix } from './musicMix';

test('stereo reflections follow the track tempo and stay on the duckable music bus', () => {
  const bus = {} as AudioNode;
  for (const track of [TITLE_TRACK, ...Object.values(STAGE_TRACKS).flat()]) {
    const delays: { value: number }[] = [];
    const returns: number[] = [];
    const connect = (destination: AudioNode) => destination;
    const ctx = {
      createGain: () => ({ gain: {}, connect }),
      createBiquadFilter: () => ({ frequency: {}, connect }),
      createDelay: () => {
        const delayTime = { value: 0 };
        delays.push(delayTime);
        return { delayTime, connect };
      },
      createStereoPanner: () => {
        const pan = { value: 0 };
        return { pan, connect(target: AudioNode) { if (target === bus) returns.push(pan.value); } };
      },
    } as unknown as AudioContext;
    const step = 60 / track.bpm / 4;
    const mix = createMusicMix(ctx, bus, track.drumKit, step);
    assert.ok(mix.lead.pan.value < 0 && mix.harmony.pan.value > 0);
    assert.ok(returns.some(p => p < -0.5) && returns.some(p => p > 0.5));
    assert.equal(delays.length, 2);
    for (const { value } of delays) {
      const subdivisions = 2 * value / step;
      assert.ok(value > 0 && value < 1 && Math.abs(subdivisions - Math.round(subdivisions)) < 1e-8);
    }
  }
});

function makeClock() {
  const clock = {
    state: 'running',
    currentTime: 0,
    createDynamicsCompressor: () => ({
      threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect() {},
    }),
    createGain: () => ({
      gain: { value: 1, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} },
      connect() {},
    }),
  };
  const ctx = clock as unknown as AudioContext;
  const destination = {} as AudioNode;
  const music = new BackgroundMusicEngine();
  music.setMuted(true);
  return { music, ctx, clock, destination };
}

test('title music follows its own beat, ignores repeated starts and yields to battle music', t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { music, ctx, clock, destination } = makeClock();
  music.startTitleMusic(ctx, null, destination);
  assert.equal(music.getMode(), 'title');
  assert.equal(music.getActiveStage(), null);
  assert.equal(music.getBattleBeat(), undefined);
  assert.equal(music.getTitleBeat(), undefined);
  const beat = 60 / TITLE_TRACK.bpm;
  for (let tick = 1; tick <= 220; tick++) {
    clock.currentTime = 0.035 + tick * 0.05;
    t.mock.timers.tick(50);
  }
  music.setMuted(false);
  music.startTitleMusic(ctx, null, destination);
  assert.ok(Math.abs(music.getTitleBeat()! - 11 / beat) < 1e-8);
  music.setMuted(true);
  music.startBattleMusic(ctx, null, destination, 'lorena');
  assert.equal(music.getTitleBeat(), undefined);
  assert.equal(music.getCurrentTrack()?.stageId, 'lorena');
  music.stopAll();
  assert.equal(music.getMode(), 'idle');
});

test('battle beat follows playback through scheduling, looping and a pause', (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { music, ctx, clock, destination } = makeClock();
  assert.equal(music.getBattleBeat(), undefined);
  const track = music.startBattleMusic(ctx, null, destination, 'soy');
  const beatDuration = 60 / track.bpm;
  const loopDuration = track.steps / 4 * beatDuration;
  assert.equal(music.getBattleBeat(), 0);

  // Moving the scheduling window ahead must not move the visual beat.
  for (let elapsed = 0; elapsed < loopDuration + beatDuration; elapsed += 0.05) {
    clock.currentTime = 0.035 + elapsed;
    t.mock.timers.tick(50);
    assert.ok(Math.abs(music.getBattleBeat()! - elapsed / beatDuration) < 1e-8);
  }

  const beforePause = music.getBattleBeat()!;
  music.pauseBattleMusic();
  clock.currentTime += 10;
  assert.equal(music.getBattleBeat(), undefined);
  music.startBattleMusic(ctx, null, destination, 'soy', { resume: true });
  const resumed = music.getBattleBeat()!;
  assert.ok(Math.abs(resumed - beforePause) < 1);
  clock.currentTime += beatDuration;
  assert.ok(Math.abs(music.getBattleBeat()! - resumed - 1) < 1e-8);
  music.stopBattleMusic();
  assert.equal(music.getBattleBeat(), undefined);
});
