import assert from 'node:assert/strict';
import test from 'node:test';
import { animationFor } from '../sprites/spriteMetadata';
import { GROUND_Y, ROUND_END_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const idle = createEmptyInput();

function match() {
  const state = createMatchState('soy', 'lorena', 'medium');
  state.phase = 'FIGHTING';
  for (const f of state.fighters) {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  }
  return state;
}

for (const facing of [1, -1] as const) {
  test(`Soy turns once under a jumping opponent from facing ${facing}`, () => {
    const state = match();
    const [soy, opponent] = state.fighters;
    soy.x = 480;
    soy.facing = facing;
    opponent.x = soy.x + facing * 106;
    const frames = [];
    for (let tick = 0; tick < 60; tick++) {
      stepMatch(state, idle, tick === 0 ? { ...idle, up: true, left: facing === 1, right: facing === -1 } : idle);
      assert.equal(soy.state, 'IDLE');
      assert.equal(soy.y, GROUND_Y);
      if (soy.animId === 'turnaround') {
        assert.equal(soy.facing, -facing);
        assert.equal(soy.animFrame, 0);
        frames.push(tick);
      }
    }
    assert.deepEqual(frames, [frames[0], frames[0] + 1, frames[0] + 2]);
    assert.equal(soy.animId, 'idle');
    assert.equal(soy.facing, -facing);
    assert.equal(opponent.animId, 'idle');
  });
}

test('Turning keeps walk movement and gives priority to attacks, jumps and crouching', () => {
  for (const [key, anim] of [['a1L', 'attack1L'], ['up', 'neutralJump'], ['down', 'crouchDown']] as const) {
    const state = match();
    const [soy] = state.fighters;
    soy.facing = -1;
    const start = soy.x;
    stepMatch(state, { ...idle, right: true }, idle);
    assert.equal(soy.facing, 1);
    assert.equal(soy.animId, 'turnaround');
    assert.equal(soy.state, 'WALK_FWD');
    assert.ok(soy.x > start);
    stepMatch(state, { ...idle, [key]: true }, idle);
    assert.equal(soy.animId, anim);
  }
});

for (const draw of [false, true]) {
  test(`Soy holds the time-over pose on a ${draw ? 'draw' : 'loss'} without sliding`, () => {
    const state = match();
    const [soy] = state.fighters;
    if (!draw) soy.health = 1;
    state.timerSeconds = 1;
    state.timerSubFrame = 59;
    stepMatch(state, { ...idle, right: true }, idle);
    assert.equal(state.lastRoundOutcome?.kind, draw ? 'TIME_DRAW' : 'TIME_OVER');
    assert.equal(animationFor('soy', 'defeat').frameCount, 1);
    const x = soy.x;
    for (let tick = 0; tick < ROUND_END_FRAMES; tick++) {
      assert.equal(soy.state, 'DEFEAT');
      assert.equal(soy.animId, 'defeat');
      assert.equal(soy.animFrame, 0);
      assert.equal(soy.x, x);
      stepMatch(state, idle, idle);
    }
  });
}

test('If time expires in the air, Soy lands before holding the upright pose', () => {
  const state = match();
  const [soy] = state.fighters;
  state.timerSeconds = 1;
  state.timerSubFrame = 59;
  stepMatch(state, { ...idle, up: true, right: true }, idle);
  assert.ok(soy.y < GROUND_Y);
  for (let tick = 0; tick < 60 && soy.y < GROUND_Y; tick++) {
    assert.equal(soy.animId, 'neutralJump');
    stepMatch(state, idle, idle);
  }
  assert.equal(soy.y, GROUND_Y);
  assert.equal(soy.animId, 'defeat');
  assert.equal(soy.vx, 0);
});
