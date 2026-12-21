import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y, ROUND_END_FRAMES, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();

test('Damian intro sheet fits seven poses and aligns the last guard with idle', () => {
  const meta = animationFor('damian', 'intro');
  const png = readFileSync('public/assets/animations/damian/intro.png');
  assert.equal(meta.frameCount, 7);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  const idle = animationFor('damian', 'idle');
  assert.equal(meta.footPivotX, idle.footPivotX);
  assert.equal(meta.frameHeight - meta.footPivotY, idle.frameHeight - idle.footPivotY);
});

for (const slot of [0, 1] as const) {
  test(`Damian P${slot + 1} plants on the fight cue and accepts a buffered opener`, () => {
    const state = slot === 0 ? createMatchState('damian', 'soy', 'medium') : createMatchState('soy', 'damian', 'medium');
    const damian = state.fighters[slot];
    const startX = damian.x;
    const frames = [];
    while (state.phase === 'INTRO' && frames.length < ROUND_INTRO_FRAMES) {
      assert.equal(damian.animId, 'intro');
      assert.equal(damian.state, 'INTRO');
      assert.equal(damian.x, startX);
      assert.equal(damian.y, GROUND_Y);
      assert.equal(damian.facing, slot === 0 ? 1 : -1);
      if (state.phaseFrame === 58) {
        assert(state.audioEvents.includes('announcerFight'));
        assert.equal(damian.animFrame, 6);
      }
      frames.push(damian.animFrame);
      const input = state.phaseFrame === ROUND_INTRO_FRAMES - 3 ? { ...empty, a1L: true } : empty;
      stepMatch(state, slot === 0 ? input : empty, slot === 1 ? input : empty);
    }
    assert.deepEqual(frames, [16, 6, 9, 13, 7, 7, 38].flatMap((ticks, frame) => Array(ticks).fill(frame)));
    assert.equal(state.phase, 'FIGHTING');
    assert.equal(damian.animId, 'idle');
    assert.equal(damian.animFrame, 0);
    stepMatch(state, empty, empty);
    assert.equal(damian.animId, 'attack1L');
  });
}

test('The next round restarts the hoodie adjustment from the upright pose', () => {
  const state = createMatchState('damian', 'soy', 'medium');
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
