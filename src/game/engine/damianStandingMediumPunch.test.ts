import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createEmptyInput } from './inputs';
import { createMatchState, GROUND_Y, stepMatch } from './simulation';

const empty = createEmptyInput();

function straight(facing: 1 | -1, distance: number) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
  stepMatch(state, { ...empty, a1M: true }, empty);
  return { state, a, b };
}

test('Strong Straight has three painted frames and matches the mid attack timing', () => {
  const meta = animationFor('damian', 'attack1M');
  const png = readFileSync('public/assets/animations/damian/standing-medium-punch.png');
  const move = CHARACTERS.damian.moves.a1M;
  assert.equal(move.hitLevel, 'mid');
  assert.deepEqual(meta.frameDurations, [move.startup, move.active, move.recovery]);
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('Medium reaches beyond jab range and holds the straight through hitstop in both facings', () => {
  for (const facing of [1, -1] as const) {
    for (const result of ['hit', 'standing block', 'low block', 'miss']) {
      const { state, a, b } = straight(facing, result === 'miss' ? 155 : 144);
      const block = result.endsWith('block');
      const guard = { ...empty, down: result === 'low block', right: facing === 1, left: facing === -1 };
      for (let t = 0; t < 26; t++) {
        assert.equal(a.stateFrame, t);
        assert.equal(a.animId, 'attack1M');
        assert.equal(a.animFrame, t < 10 ? 0 : t < 14 ? 1 : 2);
        assert.equal(a.x, 480);
        assert.equal(a.y, GROUND_Y);
        assert.equal(b.health, b.maxHealth - (t >= 10 && result === 'hit' ? 90 : 0));
        if (t === 10) {
          assert.equal(b.state, block ? (guard.down ? 'BLOCK_CROUCH' : 'BLOCK_STAND')
            : result === 'hit' ? 'HITSTUN' : 'IDLE');
          assert.equal(state.hitstopFrames, block ? 4 : result === 'hit' ? 6 : 0);
          if (result !== 'miss') {
            const flare = state.hitsparks.find(p => p.kind === 'flare');
            const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
            assert.equal(flare?.x, a.x + facing * 191 * scale);
            assert.equal(flare?.y, GROUND_Y - 272 * scale);
          }
          for (let pause = state.hitstopFrames; pause > 0; pause--) {
            stepMatch(state, empty, empty);
            assert.equal(a.animFrame, 1);
            assert.equal(a.stateFrame, 10);
          }
        }
        stepMatch(state, empty, block && t === 9 ? guard : empty);
      }
      assert.equal(a.state, 'IDLE');
      assert.equal(a.animId, 'idle');
    }
  }
});

test('A heavy punch buffered on contact can cancel Strong Straight', () => {
  const { state, a } = straight(1, 130);
  for (let t = 0; t < 10; t++) stepMatch(state, empty, empty);
  stepMatch(state, { ...empty, a1H: true }, empty);
  assert.equal(a.animFrame, 1);
  for (let t = 0; t < 6; t++) stepMatch(state, empty, empty);
  assert.equal(a.animId, 'attack1H');
  assert.equal(a.stateFrame, 0);
});
