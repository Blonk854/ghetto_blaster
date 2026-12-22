import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();

test('only clean hits on Dylan request his random scream, from either side', () => {
  for (const slot of [0, 1] as const) {
    for (const target of ['dylan', 'soy'] as const) {
      for (const guard of [false, true]) {
        const state = createMatchState(slot ? 'lorena' : target, slot ? target : 'lorena', 'medium');
        for (let i = 0; i < 96; i++) stepMatch(state, empty, empty);
        state.fighters[0].x = 400;
        state.fighters[1].x = 500;
        const defend = { ...empty, left: guard && slot === 0, right: guard && slot === 1 };
        const cues = [];
        for (let i = 0; i < 20; i++) {
          const attack = { ...empty, a1H: i === 0 };
          stepMatch(state, slot ? attack : defend, slot ? defend : attack);
          cues.push(...state.audioEvents);
        }
        assert.ok(cues.includes(guard ? 'block' : 'hitHeavy'));
        assert.equal(cues.filter(cue => cue === 'dylanHit').length, target === 'dylan' && !guard ? 1 : 0);
      }
    }
  }
});

test('Dylan can walk immediately when releasing down during a crouching hit', () => {
  const state = createMatchState('dylan', 'lorena', 'medium');
  for (let i = 0; i < 96; i++) stepMatch(state, empty, empty);
  const [dylan, attacker] = state.fighters;
  dylan.x = 400;
  attacker.x = 495;
  for (let t = -9; t < 12; t++) {
    stepMatch(state, { ...empty, down: true }, { ...empty, down: true, a1L: t === 0 });
  }
  assert.equal(dylan.animId, 'crouchingHit');
  for (let t = 0; t < 24 && dylan.state === 'HITSTUN'; t++) stepMatch(state, empty, empty);
  assert.equal(dylan.state, 'IDLE');
  assert.equal(dylan.animId, 'crouchUp');
  const x = dylan.x;
  stepMatch(state, { ...empty, left: true }, empty);
  assert.equal(dylan.animId, 'walkBackward');
  assert.ok(dylan.x < x);
});

const reactions = [
  ['hitstun', 'hit', 'a2L', false, [3, 5, 6]],
  ['closeAbdomenHit', 'heavy-hit', 'a1H', false, [2, 4, 6, 6, 6]],
  ['closeHeadHit', 'face-hit', 'a2H', false, [3, 5, 7, 5, 6]],
  ['crouchingHit', 'crouch-hit', 'a1L', true, [3, 5, 6]],
] as const;

for (const [id, file, button, down, holds] of reactions) {
  test('Dylan ' + file + ' holds on impact and recovers within hitstun', () => {
    const meta = animationFor('dylan', id);
    const png = readFileSync('public/assets/animations/dylan/' + file + '.png');
    assert.deepEqual([meta.footPivotX, meta.footPivotY], [112, 184]);
    assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * holds.length);
    assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
    assert.equal(meta.frameCount, holds.length);
    assert.deepEqual(meta.frameDurations, holds);
    const expected = holds.flatMap((ticks, i) => Array(ticks).fill(i));
    for (const facing of [1, -1] as const) {
      const state = createMatchState('dylan', 'lorena', 'medium');
      for (let i = 0; i < 96; i++) stepMatch(state, empty, empty);
      const [dylan, attacker] = state.fighters;
      dylan.x = 480;
      attacker.x = dylan.x + facing * (down ? 95 : 118);
      dylan.facing = facing;
      attacker.facing = facing === 1 ? -1 : 1;
      const frames: number[] = [];
      let frozen = 0;
      for (let t = -9; t < 60; t++) {
        stepMatch(state, { ...empty, down }, { ...empty, down, [button]: t === 0 });
        if (dylan.state !== 'HITSTUN') continue;
        assert.equal(dylan.animId, id);
        assert.equal(dylan.stunFrames + dylan.stateFrame, expected.length);
        if (state.hitstopFrames) {
          frozen++;
          assert.equal(dylan.animFrame, 0);
          assert.equal(dylan.stateFrame, 0);
        } else {
          frames.push(dylan.animFrame);
        }
      }
      assert.ok(frozen > 0);
      assert.deepEqual(frames, expected);
      assert.equal(dylan.animId, down ? 'crouchIdle' : 'idle');
    }
  });
}
