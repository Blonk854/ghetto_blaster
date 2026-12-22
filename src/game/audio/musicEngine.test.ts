import assert from 'node:assert/strict';
import test from 'node:test';
import { BackgroundMusicEngine, TITLE_TRACK } from './musicEngine';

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
