import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor } from '../sprites/spriteMetadata';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const variants = [
  ['hipThrow', 'suplex', 'a1H', 125, [4, 4, 4, 4, 6, 5, 4, 4, 5]],
  ['shoulderThrow', 'body-toss', 'a1M', 115, [3, 4, 4, 3, 3, 6, 5, 5]],
  ['airBodyToss', 'air-toss', 'a1H', 120, [4, 3, 3, 3, 3, 5]],
] as const;

function setup(facing: 1 | -1, slot: 0 | 1, height = 0, x = 480, distance = 70) {
  const state = createMatchState(slot ? 'lorena' : 'dylan', slot ? 'dylan' : 'damian', 'medium');
  state.phase = 'FIGHTING';
  const dylan = state.fighters[slot], target = state.fighters[1 - slot];
  for (const f of state.fighters) {
    f.state = height ? 'JUMP' : 'IDLE';
    f.animId = height ? 'neutralJump' : 'idle';
    f.x = f === dylan ? x : x + facing * distance;
    f.y = GROUND_Y - height;
    f.vy = height ? -4 : 0;
    f.facing = f === dylan ? facing : facing === 1 ? -1 : 1;
    f.invulnFrames = 0;
  }
  const step = (input = empty, guard = empty) => slot ? stepMatch(state, guard, input) : stepMatch(state, input, guard);
  return { state, dylan, target, step };
}

for (const [id, file, button, damage, holds] of variants) {
  const air = id === 'airBodyToss';
  test('Dylan ' + file + ' follows the painted grip through release and recovery', () => {
    const meta = animationFor('dylan', id);
    const png = readFileSync('public/assets/animations/dylan/' + file + '.png');
    assert.deepEqual([meta.footPivotX, meta.footPivotY], [144, 200]);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [576 * holds.length, 432]);
    assert.equal(meta.frameCount, holds.length);
    assert.deepEqual(meta.frameDurations, holds);
    for (const facing of [1, -1] as const) for (const slot of [0, 1] as const) {
      for (const backward of [false, true]) {
        const { state, dylan, target, step } = setup(facing, slot, air ? 122 : 0);
        const direction = backward === (facing === 1) ? 'left' : 'right';
        const guard = air ? empty : { ...empty, [facing === 1 ? 'right' : 'left']: true, down: backward };
        const start = target.health;
        const frames: number[] = [];
        step({ ...empty, [direction]: true, [air && backward ? 'a1M' : button]: true }, guard);
        assert.equal(dylan.animId, id);
        let landed = false, carried = false;
        for (let t = 0; t < 115; t++) {
          if (dylan.animId === id && !state.hitstopFrames) frames.push(dylan.animFrame);
          if (target.bodyToss) {
            carried = true;
            assert.equal(target.state, 'KNOCKDOWN');
            assert.equal(start - target.health, !air && t < 7 ? 0 : damage);
          } else if (carried && !landed) {
            landed = true;
            assert.equal(target.y, GROUND_Y);
            assert.equal(Math.sign(target.x - dylan.x), air ? facing : -facing);
            assert.ok(state.audioEvents.includes('land'));
          }
          step(empty, guard);
        }
        assert.deepEqual(frames, holds.flatMap((n, i) => Array(n).fill(i)));
        assert.ok(landed);
        assert.equal(String(dylan.animId), 'idle');
        assert.equal(start - target.health, damage);
      }
    }
  });

  test('Dylan ' + file + ' completes a corner KO in both directions', () => {
    for (const facing of [1, -1] as const) {
      const wall = facing === 1 ? ARENA_LEFT : ARENA_RIGHT;
      const x = air ? 960 - wall - facing * 70 : wall;
      const { state, dylan, target, step } = setup(facing, 0, air ? 38 : 0, x);
      target.health = 1;
      if (air) dylan.vy = target.vy = 4;
      step({ ...empty, [facing === 1 ? 'right' : 'left']: true, [button]: true });
      let lifted = false;
      for (let t = 0; t < 70; t++) {
        step();
        for (const f of state.fighters) assert.ok(f.x >= ARENA_LEFT && f.x <= ARENA_RIGHT);
        if (target.bodyToss) {
          lifted = true;
          assert.equal(dylan.state, 'ATTACK');
        }
      }
      assert.ok(lifted);
      assert.equal(target.health, 0);
      assert.equal(target.bodyToss, undefined);
      assert.equal(target.y, GROUND_Y);
      assert.equal(dylan.state, 'VICTORY');
    }
  });
}

test('Dylan keeps normals out of range, while crouching, without a direction and against a grounded jump target', () => {
  for (const [distance, input] of [
    [96, { right: true, a1M: true }], [70, { a1H: true }], [70, { left: true, down: true, a1M: true }],
  ] as const) {
    const { step, dylan } = setup(1, 0, 0, 480, distance);
    step({ ...empty, ...input });
    assert.ok(dylan.currentMove && !dylan.currentMove.isCommandGrab);
  }
  const { step, target, dylan } = setup(1, 0, 90);
  target.y = GROUND_Y;
  target.state = 'IDLE';
  step({ ...empty, right: true, a1M: true });
  assert.equal(dylan.animId, 'airAttack1M');
});

test('A charged Disc Golf takes priority over a point-blank throw', () => {
  const { step, dylan } = setup(1, 0);
  for (let t = 0; t < 32; t++) step({ ...empty, left: true, down: true });
  step({ ...empty, right: true, a1H: true });
  assert.equal(dylan.animId, 'special1');
});
