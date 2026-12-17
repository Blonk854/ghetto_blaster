import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { ARENA_LEFT, GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const right = { ...empty, right: true };
const left = { ...empty, left: true };

function match() {
  const state = createMatchState('lorena', 'damian', 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(state, empty, empty);
  return state;
}

test('Lorena has separate full-rate walk sheets registered to the idle pivot', () => {
  const idle = animationFor('lorena', 'idle');
  for (const [id, file] of [['walkForward', 'walk-forward'], ['walkBackward', 'walk-backward-v2']] as const) {
    const meta = animationFor('lorena', id);
    const png = readFileSync(`public/assets/animations/lorena/${file}.png`);
    assert.deepEqual([meta.frameCount, meta.frameDuration, meta.loop], [32, 1, true]);
    assert.deepEqual([meta.footPivotX, meta.footPivotY], [idle.footPivotX, idle.footPivotY]);
    assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
    assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  }
});

test('Lorena steps on each contact through loops and direction changes in either facing', () => {
  for (const facing of [1, -1] as const) {
    const state = match();
    const [p, q] = state.fighters;
    p.x = 480 - facing * 200;
    q.x = 480 + facing * 200;
    p.facing = facing;
    for (const dir of [1, -1]) {
      const start = p.x;
      const speed = dir === 1 ? 4.55 : 3.85;
      const steps = [];
      for (let tick = 1; tick <= 64; tick++) {
        stepMatch(state, dir * facing === 1 ? right : left, empty);
        assert.equal(p.animId, dir === 1 ? 'walkForward' : 'walkBackward');
        assert.equal(p.animFrame, tick % 32);
        assert.equal(p.y, GROUND_Y);
        assert.ok(Math.abs(p.x - start - dir * facing * speed * tick) < 1e-8);
        for (const cue of state.audioEvents) if (cue === 'step') steps.push(tick);
      }
      assert.deepEqual(steps, [4, 20, 36, 52]);
    }
    stepMatch(state, empty, empty);
    assert.equal(p.animId, 'idle');
    assert.equal(p.animFrame, 0);
  }
});

test('Lorena takes shorter strides against a pushbox and stops stepping at a wall', () => {
  const state = match();
  const [p, q] = state.fighters;
  q.x = p.x + (CHARACTERS.lorena.pushWidth + CHARACTERS.damian.pushWidth) / 2;
  for (let tick = 1; tick <= 10; tick++) {
    stepMatch(state, right, empty);
    assert.equal(p.animFrame, Math.floor(tick / 2));
    assert.equal(state.audioEvents.includes('step'), tick === 8);
  }
  p.x = ARENA_LEFT;
  for (let tick = 0; tick < 40; tick++) {
    stepMatch(state, left, empty);
    assert.equal(p.x, ARENA_LEFT);
    assert.equal(p.state, 'WALK_BACK');
    assert.equal(p.animId, 'idle');
    assert.ok(!state.audioEvents.includes('step'));
  }
});

test('Hitstop pauses the next footstep and attacking cancels it', () => {
  const state = match();
  const [p] = state.fighters;
  for (let i = 0; i < 3; i++) stepMatch(state, right, empty);
  state.hitstopFrames = 2;
  for (let i = 0; i < 2; i++) {
    stepMatch(state, right, empty);
    assert.equal(p.animFrame, 3);
    assert.ok(!state.audioEvents.includes('step'));
  }
  stepMatch(state, { ...empty, a1L: true }, empty);
  assert.equal(p.animId, 'attack1L');
  assert.ok(!state.audioEvents.includes('step'));
});
