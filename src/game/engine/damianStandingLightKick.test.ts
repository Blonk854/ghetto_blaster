import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createEmptyInput } from './inputs';
import { createMatchState, GROUND_Y, stepMatch } from './simulation';

const empty = createEmptyInput();

function kick(facing: 1 | -1, distance: number) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
  stepMatch(state, { ...empty, a2L: true }, empty);
  return { state, a, b };
}

test('Quick Snap Kick fits guard, kick and guard into the standing low attack clock', () => {
  const meta = animationFor('damian', 'attack2L');
  const png = readFileSync('public/assets/animations/damian/standing-light-kick.png');
  const move = CHARACTERS.damian.moves.a2L;
  assert.equal(move.hitLevel, 'low');
  assert.deepEqual(meta.frameDurations, [move.startup, move.active, move.recovery]);
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('Damian hits through standing guard, stops on low guard and retracts on a miss in either facing', () => {
  for (const facing of [1, -1] as const) {
    for (const result of ['hit', 'standing guard', 'low guard', 'miss']) {
      const { state, a, b } = kick(facing, result === 'miss' ? 142 : 124);
      const blocked = result === 'low guard';
      const hits = !blocked && result !== 'miss';
      const guard = { ...empty, down: blocked, right: facing === 1, left: facing === -1 };
      for (let t = 0; t < 20; t++) {
        assert.equal(a.animId, 'attack2L');
        assert.equal(a.animFrame, t < 8 ? 0 : t < 12 ? 1 : 2);
        assert.equal(a.stateFrame, t);
        assert.equal(a.x, 480);
        assert.equal(a.y, GROUND_Y);
        assert.equal(b.health, b.maxHealth - (hits && t >= 8 ? 53 : 0));
        if (t === 8) {
          assert.equal(b.state, blocked ? 'BLOCK_CROUCH' : hits ? 'HITSTUN' : 'IDLE');
          assert.equal(state.hitstopFrames, blocked ? 3 : hits ? 4 : 0);
          if (result !== 'miss') {
            const flare = state.hitsparks.find(p => p.kind === 'flare');
            const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
            assert.equal(flare?.x, a.x + facing * 160 * scale);
            assert.equal(flare?.y, a.y - 70 * scale);
          }
          for (let pause = state.hitstopFrames; pause > 0; pause--) {
            stepMatch(state, empty, empty);
            assert.equal(a.animFrame, 1);
            assert.equal(a.stateFrame, 8);
          }
        }
        stepMatch(state, empty, result.endsWith('guard') && t === 7 ? guard : empty);
      }
      assert.equal(a.state, 'IDLE');
      assert.equal(a.animId, 'idle');
    }
  }
});

test('A stronger kick buffered during Quick Snap Kick hitstop still cancels recovery', () => {
  const { state, a } = kick(1, 120);
  for (let t = 0; t < 8; t++) stepMatch(state, empty, empty);
  stepMatch(state, { ...empty, a2M: true }, empty);
  assert.equal(a.animFrame, 1);
  for (let t = 0; t < 4; t++) stepMatch(state, empty, empty);
  assert.equal(a.animId, 'attack2M');
  assert.equal(a.stateFrame, 0);
});
