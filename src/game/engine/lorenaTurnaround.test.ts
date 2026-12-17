import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();

function match(facing: 1 | -1, distance: number) {
  const state = createMatchState('lorena', 'lorena', 'medium');
  state.phase = 'FIGHTING';
  for (const f of state.fighters) {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  }
  const [p, q] = state.fighters;
  p.x = 480;
  p.facing = facing;
  q.x = p.x + facing * distance;
  return state;
}

test('Lorena turns in one cell registered to the idle stance', () => {
  const turn = animationFor('lorena', 'turnaround');
  const idle = animationFor('lorena', 'idle');
  const png = readFileSync('public/assets/animations/lorena/turnaround-v2.png');
  assert.deepEqual([turn.frameCount, turn.frameDuration, turn.loop], [1, 3, false]);
  assert.deepEqual([turn.footPivotX, turn.footPivotY], [idle.footPivotX, idle.footPivotY]);
  assert.equal(png.readUInt32BE(16), turn.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), turn.frameHeight * SPRITE_BAKE_SCALE);
});

for (const facing of [1, -1] as const) {
  const forward = { ...empty, left: facing === 1, right: facing === -1 };
  const back = { ...empty, left: facing === -1, right: facing === 1 };

  test(`Lorena pivots in place once under a jumping opponent from facing ${facing}`, () => {
    const state = match(facing, 122);
    const [p, q] = state.fighters;
    const turns = [];
    for (let tick = 0; tick < 60; tick++) {
      const crossed = (q.x - p.x) * facing < 0;
      stepMatch(state, empty, tick === 0 ? { ...forward, up: true } : empty);
      assert.equal(p.facing, crossed ? -facing : facing);
      assert.equal(p.state, 'IDLE');
      assert.equal(p.y, GROUND_Y);
      if (p.animId === 'turnaround') {
        // The landing pushbox can displace her later in the jump.
        assert.equal(p.x, 480);
        turns.push(tick);
      } else {
        assert.equal(p.animId, 'idle');
      }
    }
    assert.equal(p.facing, -facing);
    assert.deepEqual(turns, [26, 27, 28]);
  });

  test(`Lorena walks at full speed through a turn from facing ${facing}`, () => {
    const cfg = CHARACTERS.lorena;
    for (const [input, speed, walk] of [
      [forward, cfg.walkForwardSpeed, 'walkForward'],
      [back, -cfg.walkBackwardSpeed, 'walkBackward'],
    ] as const) {
      const state = match(facing, -200);
      const [p] = state.fighters;
      for (let tick = 1; tick <= 4; tick++) {
        stepMatch(state, input, empty);
        assert.equal(p.facing, -facing);
        assert.ok(Math.abs(p.x - (480 - facing * speed * tick)) < 1e-8);
        assert.equal(p.animId, tick <= 3 ? 'turnaround' : walk);
      }
    }
  });

  test(`Lorena can act on every tick of a turn from facing ${facing}`, () => {
    for (const [input, anim] of [
      [{ ...empty, a1L: true }, 'attack1L'],
      [{ ...forward, a1L: true }, 'forwardAttack1L'],
      [{ ...forward, up: true }, 'forwardJump'],
      [{ ...empty, down: true }, 'crouchDown'],
    ] as const) {
      for (let delay = 0; delay < 3; delay++) {
        const state = match(facing, -200);
        for (let t = 0; t < delay; t++) stepMatch(state, empty, empty);
        stepMatch(state, input, empty);
        const [p] = state.fighters;
        assert.equal(p.facing, -facing);
        assert.equal(p.animId, anim);
      }
    }
  });
}
