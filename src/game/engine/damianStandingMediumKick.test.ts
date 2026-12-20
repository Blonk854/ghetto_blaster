import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createEmptyInput } from './inputs';
import { createMatchState, GROUND_Y, stepMatch } from './simulation';

const empty = createEmptyInput();
const holds = [5, 6, 4, 6, 7];
const poses = holds.flatMap((ticks, i) => Array<number>(ticks).fill(i));

function kick(facing: 1 | -1, distance: number) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
  stepMatch(state, { ...empty, a2M: true }, empty);
  return { state, a, b };
}

test('Side Thrust Kick has five painted frames and matches the mid attack timing', () => {
  const meta = animationFor('damian', 'attack2M');
  const png = readFileSync('public/assets/animations/damian/standing-medium-kick.png');
  const move = CHARACTERS.damian.moves.a2M;
  assert.equal(move.hitLevel, 'mid');
  assert.deepEqual(meta.frameDurations, holds);
  assert.equal(holds[0] + holds[1], move.startup);
  assert.equal(holds[2], move.active);
  assert.equal(holds[3] + holds[4], move.recovery);
  assert.equal(meta.frameCount, 5);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('Medium kick reaches beyond light kick range and holds the thrust through hitstop in both facings', () => {
  for (const facing of [1, -1] as const) {
    for (const result of ['hit', 'standing block', 'low block', 'miss']) {
      const { state, a, b } = kick(facing, result === 'miss' ? 167 : 152);
      const block = result.endsWith('block');
      const guard = { ...empty, down: result === 'low block', right: facing === 1, left: facing === -1 };
      for (const [t, pose] of poses.entries()) {
        assert.equal(a.stateFrame, t);
        assert.equal(a.animId, 'attack2M');
        assert.equal(a.animFrame, pose);
        assert.equal(a.x, 480);
        assert.equal(a.y, GROUND_Y);
        assert.equal(b.health, b.maxHealth - (t >= 11 && result === 'hit' ? 90 : 0));
        if (t === 11) {
          assert.equal(b.state, block ? (guard.down ? 'BLOCK_CROUCH' : 'BLOCK_STAND')
            : result === 'hit' ? 'HITSTUN' : 'IDLE');
          assert.equal(state.hitstopFrames, block ? 4 : result === 'hit' ? 6 : 0);
          if (result !== 'miss') {
            const flare = state.hitsparks.find(p => p.kind === 'flare');
            const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
            assert.equal(flare?.x, a.x + facing * 207 * scale);
            assert.equal(flare?.y, GROUND_Y - 219 * scale);
          }
          for (let pause = state.hitstopFrames; pause > 0; pause--) {
            stepMatch(state, empty, empty);
            assert.equal(a.animFrame, 2);
            assert.equal(a.stateFrame, 11);
          }
        }
        stepMatch(state, empty, block && t === 10 ? guard : empty);
      }
      assert.equal(a.state, 'IDLE');
      assert.equal(a.animId, 'idle');
    }
  }
});

test('A heavy kick buffered on contact can cancel Side Thrust Kick', () => {
  const { state, a } = kick(1, 130);
  for (let t = 0; t < 11; t++) stepMatch(state, empty, empty);
  stepMatch(state, { ...empty, a2H: true }, empty);
  assert.equal(a.animFrame, 2);
  for (let t = 0; t < 6; t++) stepMatch(state, empty, empty);
  assert.equal(a.animId, 'attack2H');
  assert.equal(a.stateFrame, 0);
});
