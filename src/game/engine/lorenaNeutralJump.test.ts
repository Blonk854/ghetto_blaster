import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const holds = [1, 1, 1, 2, 5, 3, 2, 3, 10, 5, 6, 6];
const flight = holds.flatMap((ticks, i) => Array(ticks).fill(i));

function setup(facing: number) {
  const state = createMatchState('lorena', 'damian', 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(state, empty, empty);
  const [p, opponent] = state.fighters;
  p.x = 480 - facing * 175;
  opponent.x = 480 + facing * 175;
  const tick = (input = empty) => stepMatch(state, input, empty);
  tick({ ...empty, up: true });
  return { state, p, tick };
}

test('Lorena jump and landing sheets match inspector timing and keep the idle pivot', () => {
  for (const id of ['neutralJump', 'jumpLand'] as const) {
    const meta = animationFor('lorena', id);
    const file = id === 'neutralJump' ? 'jump-v3' : 'jump-land-v2';
    const png = readFileSync(`public/assets/animations/lorena/${file}.png`);
    assert.deepEqual([meta.footPivotX, meta.footPivotY, meta.loop], [96, 184, false]);
    assert.deepEqual(Array.from({ length: meta.frameCount }, (_, i) => frameTicks(meta, i)),
      id === 'neutralJump' ? holds : [1, 1, 1, 1, 1]);
    assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
    assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  }
});

test('Neutral jump follows the original arc and rebounds over five grounded ticks in both facings', () => {
  for (const facing of [1, -1]) {
    const { state, p, tick } = setup(facing);
    const x = p.x;
    assert.equal(flight.length, 45);
    for (let i = 0; i < 50; i++) {
      const air = i < 45;
      assert.equal(p.facing, facing);
      assert.equal(p.x, x);
      assert.equal(p.vx, 0);
      assert.equal(p.state, air ? 'JUMP' : 'LAND');
      assert.equal(p.animId, air ? 'neutralJump' : 'jumpLand');
      assert.equal(p.animFrame, air ? flight[i] : i - 45);
      const y = air ? GROUND_Y - 1 - 14.4 * i + 0.32 * i * (i + 1) : GROUND_Y;
      assert.ok(Math.abs(p.y - y) < 1e-6);
      assert.equal(state.audioEvents.includes('jump'), i === 0);
      assert.equal(state.audioEvents.includes('land'), i === 45);
      tick();
    }
    assert.equal(p.animId, 'idle');
  }
});

test('An immediate air attack returns to the current flight pose even after hitstop', () => {
  const { gravity, jumpVelocityY } = CHARACTERS.lorena;
  for (const button of ['a1L', 'a2L', 'a2H'] as const) {
    const { state, p, tick } = setup(1);
    tick({ ...empty, [button]: true });
    assert.equal(p.state, 'ATTACK');
    for (let i = 0; i < 35 && p.state === 'ATTACK'; i++) tick();
    assert.equal(p.animId, 'neutralJump');
    const start = Math.round((p.vy - jumpVelocityY) / gravity);
    assert.ok(start >= 18 && start < 39);
    state.hitstopFrames = 2;
    tick();
    tick();
    for (let i = start; i < flight.length; i++) {
      assert.equal(p.animFrame, flight[i]);
      tick();
    }
    assert.equal(p.animId, 'jumpLand');
    assert.equal(p.animFrame, 0);
  }
});
