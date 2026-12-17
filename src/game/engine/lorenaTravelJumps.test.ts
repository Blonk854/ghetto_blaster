import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const holds = [1, 1, 1, 2, 3, 2, 2, 2, 2, 2, 3, 3, 3, 2, 2, 2, 2, 2, 2, 3, 3];
const flight = holds.flatMap((duration, frame) => Array(duration).fill(frame));

test('Lorena traveling jump sheets match the inspector pivot, dimensions and timing', () => {
  for (const [id, name, ticks] of [
    ['forwardJump', 'forward-jump-v3', holds],
    ['backwardJump', 'backward-jump-v2', holds],
    ['backwardJumpLand', 'backward-jump-land-v2', [1, 2, 1, 1]],
  ] as const) {
    const meta = animationFor('lorena', id);
    const png = readFileSync(`public/assets/animations/lorena/${name}.png`);
    assert.deepEqual([meta.footPivotX, meta.footPivotY, meta.loop], [96, 184, false]);
    assert.deepEqual(Array.from({ length: meta.frameCount }, (_, i) => frameTicks(meta, i)), ticks);
    assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
    assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  }
});

test('Both flips play in order over the original arc, then absorb impact for five ticks', () => {
  assert.equal(flight.length, 45);
  for (const facing of [1, -1]) {
    for (const forward of [true, false]) {
      const state = createMatchState('lorena', 'damian', 'medium');
      const tick = (input = empty) => stepMatch(state, input, empty);
      for (let i = 0; i < ROUND_INTRO_FRAMES; i++) tick();
      const [p, opponent] = state.fighters;
      const start = 480 - facing * 130;
      p.x = start;
      opponent.x = 480 + facing * 230;
      const direction = forward ? facing : -facing;
      const landing = forward ? [0, 1, 2, 3, 4] : [0, 1, 1, 2, 3];
      tick({ ...empty, up: true, right: direction > 0, left: direction < 0 });
      for (let i = 0; i < 50; i++) {
        const air = i < 45;
        assert.equal(p.facing, facing);
        assert.equal(p.state, air ? 'JUMP' : 'LAND');
        assert.equal(p.animId, air ? (forward ? 'forwardJump' : 'backwardJump')
          : (forward ? 'jumpLand' : 'backwardJumpLand'));
        assert.equal(p.animFrame, air ? flight[i] : landing[i - 45]);
        assert.equal(p.x, start + direction * 5 * Math.min(i, 45));
        assert.equal(p.vx, air ? direction * 5 : 0);
        const y = air ? GROUND_Y - 1 - 14.4 * i + 0.32 * i * (i + 1) : GROUND_Y;
        assert.ok(Math.abs(p.y - y) < 1e-6);
        assert.equal(state.audioEvents.includes('jump'), i === 0);
        assert.equal(state.audioEvents.includes('land'), i === 45);
        tick();
      }
      assert.equal(p.animId, 'idle');
    }
  }
});
