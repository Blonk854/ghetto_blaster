import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y, ROUND_END_FRAMES, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();

test('Soy intro sheet fits six poses and aligns the last guard with idle', () => {
  const meta = animationFor('soy', 'intro');
  const png = readFileSync('public/assets/animations/soy/intro.png');
  assert.equal(meta.frameCount, 6);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  const idle = animationFor('soy', 'idle');
  assert.equal(meta.footPivotX, idle.footPivotX);
  assert.equal(meta.frameHeight - meta.footPivotY, idle.frameHeight - idle.footPivotY);
});

for (const slot of [0, 1] as const) {
  test(`Soy P${slot + 1} plants on the fight cue and accepts a buffered opener`, () => {
    const state = slot === 0 ? createMatchState('soy', 'damian', 'medium') : createMatchState('damian', 'soy', 'medium');
    const soy = state.fighters[slot];
    const startX = soy.x;
    const frames = [];
    while (state.phase === 'INTRO' && frames.length < ROUND_INTRO_FRAMES) {
      assert.equal(soy.animId, 'intro');
      assert.equal(soy.x, startX);
      assert.equal(soy.y, GROUND_Y);
      assert.equal(soy.facing, slot === 0 ? 1 : -1);
      if (state.phaseFrame === 58) {
        assert(state.audioEvents.includes('announcerFight'));
        assert.equal(soy.animFrame, 4);
      }
      frames.push(soy.animFrame);
      const input = state.phaseFrame === ROUND_INTRO_FRAMES - 3 ? { ...empty, a1L: true } : empty;
      stepMatch(state, slot === 0 ? input : empty, slot === 1 ? input : empty);
    }
    assert.deepEqual(frames, [14, 8, 26, 10, 9, 29].flatMap((ticks, frame) => Array(ticks).fill(frame)));
    assert.equal(state.phase, 'FIGHTING');
    assert.equal(soy.animId, 'idle');
    assert.equal(soy.animFrame, 0);
    stepMatch(state, empty, empty);
    assert.equal(soy.animId, 'attack1L');
  });
}

test('The next round restarts the salute from the upright pose', () => {
  const state = createMatchState('soy', 'damian', 'medium');
  state.phase = 'ROUND_END';
  state.phaseFrame = ROUND_END_FRAMES - 1;
  state.fighters[0].animId = 'victory';
  state.fighters[0].animFrame = 4;
  stepMatch(state, empty, empty);
  assert.equal(state.roundNumber, 2);
  assert.equal(state.phase, 'INTRO');
  assert.equal(state.fighters[0].animId, 'intro');
  assert.equal(state.fighters[0].animFrame, 0);
});
