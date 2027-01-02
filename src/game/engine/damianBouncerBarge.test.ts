import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createEmptyInput } from './inputs';
import { createMatchState, GROUND_Y, stepMatch } from './simulation';

const empty = createEmptyInput();

function start(facing: 1 | -1, distance: number, punch: 'a1L' | 'a1M' | 'a1H' = 'a1M') {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  const x = facing === 1 ? 210 : 750;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: x + facing * distance });
  const forward = facing === 1 ? 'right' : 'left';
  stepMatch(state, { ...empty, down: true }, empty);
  stepMatch(state, { ...empty, down: true, [forward]: true }, empty);
  stepMatch(state, { ...empty, [forward]: true, [punch]: true }, empty);
  assert.equal(a.currentMove?.name, 'Bouncer Barge');
  return { state, a, b };
}

test('Bouncer Barge uses a six-cell painted atlas with room for both wide strides', () => {
  const meta = animationFor('damian', 'special1');
  const png = readFileSync('public/assets/animations/damian/bouncer-barge.png');
  assert.equal(meta.frameCount, 6);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [5, 8, 6, 7, 8, 11]);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('All punch strengths carry the shoulder through the full active window and brake on a miss', () => {
  for (const facing of [1, -1] as const) {
    for (const punch of ['a1L', 'a1M', 'a1H'] as const) {
      const { state, a, b } = start(facing, 530, punch);
      const startX = a.x;
      for (let t = 0; t < 45; t++) {
        assert.equal(a.stateFrame, t);
        assert.equal(a.animId, 'special1');
        assert.equal(a.animFrame, t < 5 ? 0 : t < 13 ? 1 : t < 19 ? 2 : t < 26 ? 3 : t < 34 ? 4 : 5);
        assert.equal(a.y, GROUND_Y);
        if (t <= 25) assert.ok(Math.abs(a.x - startX - facing * 7.4 * t) < 1e-6);
        stepMatch(state, empty, empty);
      }
      assert.equal(a.state, 'IDLE');
      assert.equal(a.animId, 'idle');
      assert.ok(Math.abs((a.x - startX) * facing - 204.002) < 0.001);
      assert.equal(b.health, b.maxHealth);
    }
  }
});

test('Early and late contacts freeze the right shoulder pose once, including on block', () => {
  for (const facing of [1, -1] as const) {
    for (const blocked of [false, true]) {
      for (const [distance, contact, pose] of [[227, 13, 2], [315, 25, 3]]) {
        const { state, a, b } = start(facing, distance);
        const guard = { ...empty, down: true, right: facing === 1, left: facing === -1 };
        for (let t = 1; t <= contact; t++) {
          assert.equal(b.health, b.maxHealth);
          stepMatch(state, empty, blocked ? guard : empty);
        }
        assert.equal(b.state, blocked ? 'BLOCK_CROUCH' : 'KNOCKDOWN');
        assert.equal(state.hitstopFrames, blocked ? 9 : 11);
        const x = a.x;
        for (let t = state.hitstopFrames; t > 0; t--) {
          stepMatch(state, empty, empty);
          assert.equal(a.stateFrame, contact);
          assert.equal(a.animFrame, pose);
          assert.equal(a.x, x);
        }
        for (let t = contact; t < 45; t++) stepMatch(state, empty, empty);
        assert.equal(b.health, b.maxHealth - (blocked ? 24 : 145));
        assert.equal(a.state, 'IDLE');
      }
    }
  }
});

test('The push-off absorbs a jab on tick 11 and takes a counter hit on tick 12', () => {
  for (const t of [11, 12]) {
    const { state, a, b } = start(1, 200);
    for (let i = 1; i < t; i++) stepMatch(state, empty, empty);
    const jab = CHARACTERS.soy.moves.a1L;
    Object.assign(b, { x: a.x + 88, state: 'ATTACK', animId: jab.anim, currentMove: jab, stateFrame: jab.startup - 1 });
    stepMatch(state, empty, empty);
    assert.equal(a.health, a.maxHealth - Math.round(jab.damage * (t === 11 ? 0.45 : 1.1)));
    assert.equal(b.counterFeedback?.kind, t === 11 ? undefined : 'counter');
    if (t === 12) assert.equal(a.stunFrames, jab.hitstun + 2);
    assert.equal(a.state, t === 11 ? 'ATTACK' : 'HITSTUN');
    assert.equal(a.animId, t === 11 ? 'special1' : 'closeHeadHit');
  }
});
