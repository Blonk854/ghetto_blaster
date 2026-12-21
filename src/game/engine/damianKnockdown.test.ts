import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createEmptyInput } from './inputs';
import { createMatchState, GROUND_Y, stepMatch } from './simulation';

const empty = createEmptyInput();
const durations = [4, 6, 6, 16, 5, 5, 5];

function setup(facing: 1 | -1 = 1, distance = 172) {
  const state = createMatchState('damian', 'soy', 'medium');
  for (let t = 0; t < 96; t++) stepMatch(state, empty, empty);
  const [damian, soy] = state.fighters;
  damian.x = 480 - facing * distance / 2;
  soy.x = damian.x + facing * distance;
  damian.facing = facing;
  soy.facing = facing === 1 ? -1 : 1;
  return { state, damian };
}

test('Damian previews all seven knockdown poses and uses the last three on wakeup', () => {
  const fall = animationFor('damian', 'knockdown');
  const rise = animationFor('damian', 'wakeup');
  const png = readFileSync('public/assets/animations/damian/knockdown.png');
  assert.equal(fall.frameCount, 7);
  assert.equal(fall.loop, false);
  assert.deepEqual(fall.frameDurations, durations);
  assert.equal(png.readUInt32BE(16), fall.frameWidth * SPRITE_BAKE_SCALE * fall.frameCount);
  assert.equal(png.readUInt32BE(20), fall.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(rise.sheetOffset, 4);
  assert.equal(rise.frameCount, 3);
  assert.equal(rise.loop, false);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(rise[key], fall[key]);
  }
});

test('A sweep preserves hitstop, 32 grounded ticks and the 15-tick rise in either direction', () => {
  const expected = durations.flatMap((ticks, i) => Array(ticks).fill(i));
  for (const facing of [1, -1] as const) {
    const { state, damian } = setup(facing);
    const frames: number[] = [];
    let frozen = 0;
    for (let t = -8; t < 72; t++) {
      stepMatch(state, empty, { ...empty, down: t < 17, a2H: t === 0 });
      if (state.hitstopFrames) {
        frozen++;
        assert.equal(damian.animFrame, 0);
        assert.equal(damian.stunFrames, 32);
      } else if (damian.state === 'KNOCKDOWN') {
        assert.equal(damian.animId, 'knockdown');
        assert.equal(damian.stunFrames, 32 - frames.length);
        frames.push(damian.animFrame);
      } else if (damian.state === 'WAKEUP') {
        assert.equal(damian.animId, 'wakeup');
        assert.equal(damian.invulnFrames, 14 - damian.stateFrame);
        frames.push(4 + damian.animFrame);
      }
    }
    assert.equal(frozen, 9);
    assert.deepEqual(frames, expected);
    assert.equal(damian.animId, 'idle');
  }
});

test('Damian has a separate non-looping five-cell K.O. sheet at the knockdown pivot', () => {
  const meta = animationFor('damian', 'knockout');
  const fall = animationFor('damian', 'knockdown');
  const png = readFileSync('public/assets/animations/damian/ko.png');
  assert.equal(meta.frameCount, 5);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [15, 5, 6, 8, 24]);
  assert.equal(meta.footPivotX, fall.footPivotX);
  assert.equal(meta.footPivotY, fall.footPivotY);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('An air hit waits for ground contact before the knockdown or K.O. impact', () => {
  for (const lethal of [false, true]) {
    const { state, damian } = setup(1, 140);
    if (lethal) {
      damian.health = 1;
      state.p2Rounds = 1;
    }
    let impacts = 0;
    let falling = 0;
    for (let t = 0; t < 130; t++) {
      stepMatch(state, { ...empty, up: t === 1 }, { ...empty, a1H: t === 0 });
      if (damian.state !== 'KNOCKDOWN') continue;
      assert.equal(damian.animId, lethal ? 'knockout' : 'knockdown');
      if (damian.y < GROUND_Y) {
        if (lethal) assert.equal(damian.animFrame, 0);
        else assert.ok(damian.animFrame < 3);
        if (damian.animFrame === (lethal ? 0 : 2)) falling++;
      } else {
        if (!lethal) assert.equal(damian.animFrame, 3);
        if (state.audioEvents.includes('land')) {
          assert.equal(damian.animFrame, lethal ? 1 : 3);
          impacts++;
        }
      }
    }
    assert.ok(falling > durations[2]);
    assert.equal(impacts, 1);
    assert.equal(state.phase, lethal ? 'MATCH_OVER' : 'FIGHTING');
    assert.equal(damian.animId, lethal ? 'knockout' : 'idle');
    if (lethal) assert.equal(damian.animFrame, 4);
  }
});

test('A lethal standing punch plays the bounce once and holds the last frame on either side', () => {
  for (const facing of [1, -1] as const) {
    const { state, damian } = setup(facing, 140);
    state.p2Rounds = facing === 1 ? 0 : 1;
    damian.health = 1;
    const frames: number[] = [];
    let frozen = 0;
    for (let t = 0; t < 125; t++) {
      stepMatch(state, empty, { ...empty, a1M: t === 0 });
      if (damian.health > 0) continue;
      assert.equal(damian.animId, 'knockout');
      if (state.hitstopFrames) {
        assert.equal(damian.animFrame, 0);
        frozen++;
      } else {
        frames.push(damian.animFrame);
      }
    }
    assert.equal(frozen, 14);
    assert.equal(state.phase, facing === 1 ? 'ROUND_END' : 'MATCH_OVER');
    assert.deepEqual(frames, [15, 5, 6, 8, frames.length - 34].flatMap((n, i) => Array(n).fill(i)));
    assert.equal(damian.animFrame, 4);
  }
});

test('Timeout keeps the defeat animation separate from K.O.', () => {
  const { state, damian } = setup();
  damian.health = 1;
  state.timerSeconds = 1;
  state.timerSubFrame = 59;
  stepMatch(state, empty, empty);
  assert.equal(state.lastRoundOutcome?.kind, 'TIME_OVER');
  assert.equal(damian.animId, 'defeat');
});
