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
  stepMatch(state, { ...empty, a2H: true }, empty);
  return { state, a, b };
}

test('Roundhouse Sweep uses the three painted frames with its original low knockdown timing', () => {
  const meta = animationFor('damian', 'attack2H');
  const png = readFileSync('public/assets/animations/damian/standing-heavy-kick.png');
  const move = CHARACTERS.damian.moves.a2H;
  assert.equal(move.hitLevel, 'low');
  assert.equal(move.knockdown, true);
  assert.equal(move.cancelable, false);
  assert.deepEqual(meta.frameDurations, [move.startup, move.active, move.recovery]);
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('Heavy sweep knocks down through standing guard, stops on low guard and recovers on a miss', () => {
  for (const facing of [1, -1] as const) {
    for (const result of ['hit', 'standing guard', 'low guard', 'miss']) {
      const { state, a, b } = kick(facing, result === 'miss' ? 173 : 160);
      const blocked = result === 'low guard';
      const hits = !blocked && result !== 'miss';
      const guard = { ...empty, down: blocked, right: facing === 1, left: facing === -1 };
      for (let t = 0; t < 40; t++) {
        assert.equal(a.animId, 'attack2H');
        assert.equal(a.animFrame, t < 15 ? 0 : t < 20 ? 1 : 2);
        assert.equal(a.stateFrame, t);
        assert.equal(a.x, 480);
        assert.equal(a.y, GROUND_Y);
        assert.equal(b.health, b.maxHealth - (hits && t >= 15 ? 129 : 0));
        if (t === 15) {
          assert.equal(b.state, blocked ? 'BLOCK_CROUCH' : hits ? 'KNOCKDOWN' : 'IDLE');
          assert.equal(state.hitstopFrames, blocked ? 7 : hits ? 9 : 0);
          if (result !== 'miss') {
            const flare = state.hitsparks.find(p => p.kind === 'flare');
            const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
            assert.equal(flare?.x, a.x + facing * 205 * scale);
            assert.equal(flare?.y, a.y - 70 * scale);
          }
          for (let pause = state.hitstopFrames; pause > 0; pause--) {
            stepMatch(state, empty, empty);
            assert.equal(a.animFrame, 1);
            assert.equal(a.stateFrame, 15);
          }
        }
        stepMatch(state, empty, result.endsWith('guard') && t === 14 ? guard : empty);
      }
      assert.equal(a.state, 'IDLE');
      assert.equal(a.animId, 'idle');
    }
  }
});

test('The last active tick still hits, then the heavy kick returns to guard after hitstop', () => {
  const { state, a, b } = kick(1, 200);
  for (let t = 1; t < 19; t++) stepMatch(state, empty, empty);
  assert.equal(b.health, b.maxHealth);
  b.x = a.x + 150;
  stepMatch(state, empty, empty);
  assert.equal(a.stateFrame, 19);
  assert.equal(b.state, 'KNOCKDOWN');
  for (let i = 0; i < 9; i++) stepMatch(state, empty, empty);
  assert.equal(a.animFrame, 1);
  stepMatch(state, empty, empty);
  assert.equal(a.animFrame, 2);
  assert.equal(b.health, b.maxHealth - 129);
});
