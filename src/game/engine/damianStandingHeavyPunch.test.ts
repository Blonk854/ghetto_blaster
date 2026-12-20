import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createEmptyInput } from './inputs';
import { createMatchState, GROUND_Y, stepMatch } from './simulation';

const empty = createEmptyInput();
const holds = [6, 7, 5, 5, 3, 6, 6];
const sequence = holds.flatMap((ticks, index) => Array<number>(ticks).fill(index));

function haymaker(facing: 1 | -1, distance: number) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
  stepMatch(state, { ...empty, a1H: true }, empty);
  return { state, a, b };
}

test('Heavy Haymaker fits seven drawings into 13 startup, 5 active and 20 recovery ticks', () => {
  const meta = animationFor('damian', 'attack1H');
  const png = readFileSync('public/assets/animations/damian/standing-heavy-punch.png');
  assert.equal(meta.frameCount, 7);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, holds);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  const move = CHARACTERS.damian.moves.a1H;
  assert.equal(holds[0] + holds[1], move.startup);
  assert.equal(holds[2], move.active);
  assert.equal(sequence.length, move.startup + move.active + move.recovery);
});

test('The heavy punch holds its first extension for hitstop and knocks down once in either facing', () => {
  for (const facing of [1, -1] as const) {
    for (const blocked of [false, true]) {
      const { state, a, b } = haymaker(facing, 157);
      const guard = { ...empty, right: facing === 1, left: facing === -1 };
      for (const [tick, pose] of sequence.entries()) {
        assert.equal(a.stateFrame, tick);
        assert.equal(a.animId, 'attack1H');
        assert.equal(a.animFrame, pose);
        assert.equal(a.x, 480);
        assert.equal(a.y, GROUND_Y);
        assert.equal(b.health, b.maxHealth - (tick >= 13 && !blocked ? 138 : 0));
        if (tick === 13) {
          assert.equal(b.state, blocked ? 'BLOCK_STAND' : 'KNOCKDOWN');
          assert.equal(state.hitstopFrames, blocked ? 7 : 9);
          const flare = state.hitsparks.find(p => p.kind === 'flare');
          const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
          assert.equal(flare?.x, a.x + facing * 232 * scale);
          assert.equal(flare?.y, a.y - 273 * scale);
          for (let pause = state.hitstopFrames; pause > 0; pause--) {
            stepMatch(state, empty, empty);
            assert.equal(a.animFrame, 2);
            assert.equal(a.stateFrame, 13);
          }
        }
        stepMatch(state, empty, blocked && tick === 12 ? guard : empty);
      }
      assert.equal(a.state, 'IDLE');
      assert.equal(a.animId, 'idle');
    }
  }
});

test('A missed haymaker cannot hit an opponent entering range on the returning extension', () => {
  const { state, a, b } = haymaker(1, 200);
  for (let t = 1; t <= 38; t++) {
    if (t === 23) b.x = a.x + 120;
    stepMatch(state, empty, empty);
    if (t === 23) assert.equal(a.animFrame, 4);
    assert.equal(b.health, b.maxHealth);
  }
  assert.equal(a.animId, 'idle');
});

test('A Bouncer Barge buffered during heavy punch hitstop still cancels recovery', () => {
  const { state, a } = haymaker(1, 140);
  for (let t = 0; t < 13; t++) stepMatch(state, empty, empty);
  stepMatch(state, { ...empty, down: true }, empty);
  stepMatch(state, { ...empty, down: true, right: true }, empty);
  stepMatch(state, { ...empty, right: true, a1L: true }, empty);
  assert.equal(a.animFrame, 2);
  for (let t = 0; t < 7; t++) stepMatch(state, empty, empty);
  assert.equal(a.animId, 'special1');
  assert.equal(a.stateFrame, 0);
});
