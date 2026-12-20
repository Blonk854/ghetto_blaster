import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createEmptyInput } from './inputs';
import { createMatchState, GROUND_Y, stepMatch } from './simulation';

const empty = createEmptyInput();

function jab(facing: 1 | -1, distance: number) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
  stepMatch(state, { ...empty, a1L: true }, empty);
  return { state, a, b };
}

test('Damian’s standing jab packs three drawings and keeps its 7/3/7 timing', () => {
  const meta = animationFor('damian', 'attack1L');
  const png = readFileSync('public/assets/animations/damian/standing-light-punch.png');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [7, 3, 7]);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('The jab extends only on active ticks, freezes on contact, then retracts in either facing', () => {
  for (const facing of [1, -1] as const) {
    for (const result of ['hit', 'block', 'miss']) {
      const { state, a, b } = jab(facing, result === 'miss' ? 164 : 108);
      const guard = { ...empty, right: facing === 1, left: facing === -1 };
      for (let t = 0; t < 17; t++) {
        assert.equal(a.animId, 'attack1L');
        assert.equal(a.stateFrame, t);
        assert.equal(a.animFrame, t < 7 ? 0 : t < 10 ? 1 : 2);
        assert.equal(a.facing, facing);
        assert.equal(a.x, 480);
        assert.equal(a.y, GROUND_Y);
        assert.equal(b.health, b.maxHealth - (t >= 7 && result === 'hit' ? 51 : 0));
        if (t === 7) {
          assert.equal(b.state, result === 'hit' ? 'HITSTUN' : result === 'block' ? 'BLOCK_STAND' : 'IDLE');
          assert.equal(state.hitstopFrames, result === 'hit' ? 4 : result === 'block' ? 3 : 0);
          for (let pause = state.hitstopFrames; pause > 0; pause--) {
            stepMatch(state, empty, empty);
            assert.equal(a.animFrame, 1);
            assert.equal(a.stateFrame, 7);
          }
        }
        stepMatch(state, empty, result === 'block' && t === 6 ? guard : empty);
      }
      assert.equal(a.state, 'IDLE');
      assert.equal(a.animId, 'idle');
    }
  }
});

test('A medium punch buffered during jab hitstop can still cancel the recovery', () => {
  const { state, a } = jab(1, 110);
  for (let t = 0; t < 7; t++) stepMatch(state, empty, empty);
  stepMatch(state, { ...empty, a1M: true }, empty);
  assert.equal(a.animFrame, 1);
  for (let t = 0; t < 4; t++) stepMatch(state, empty, empty);
  assert.equal(a.animId, 'attack1M');
  assert.equal(a.stateFrame, 0);
});
