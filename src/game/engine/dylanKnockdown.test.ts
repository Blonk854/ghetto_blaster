import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const holds = { knockdown: [3, 3, 3, 3, 3, 3, 14], wakeup: [2, 2, 1, 2, 1, 2, 2, 3] };

test('Dylan knockdown and wakeup sheets match the registered cells and ground pivot', () => {
  for (const id of ['knockdown', 'wakeup'] as const) {
    const meta = animationFor('dylan', id);
    const png = readFileSync('public/assets/animations/dylan/' + id + '.png');
    assert.equal(meta.frameCount, holds[id].length);
    assert.deepEqual(meta.frameDurations, holds[id]);
    assert.deepEqual([meta.footPivotX, meta.footPivotY], [128, 224]);
    assert.equal(meta.loop, false);
    assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
    assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  }
});

function setup() {
  const state = createMatchState('dylan', 'lorena', 'medium');
  for (let i = 0; i < 96; i++) stepMatch(state, empty, empty);
  const [dylan, lorena] = state.fighters;
  dylan.x = 430;
  lorena.x = 535;
  return { state, dylan };
}

test('A sweep plays the entire fall and kip-up within the existing stun and invulnerability windows', () => {
  for (const down of [true, false]) {
    const { state, dylan } = setup();
    const frames = { knockdown: [] as number[], wakeup: [] as number[] };
    for (let t = -10; t < 75; t++) {
      stepMatch(state, { ...empty, down: down && t > 30 }, { ...empty, down: t < 14, a2H: t === 0 });
      if (state.hitstopFrames) {
        assert.equal(dylan.animFrame, 0);
        continue;
      }
      if (dylan.animId === 'knockdown' || dylan.animId === 'wakeup') {
        frames[dylan.animId].push(dylan.animFrame);
        if (dylan.animId === 'wakeup') assert.equal(dylan.invulnFrames, 14 - dylan.stateFrame);
      }
    }
    for (const id of ['knockdown', 'wakeup'] as const) {
      assert.deepEqual(frames[id], holds[id].flatMap((n, i) => Array(n).fill(i)));
    }
    assert.equal(dylan.animId, down ? 'crouchIdle' : 'idle');
  }
});

test('Dylan starts the bounce at actual contact after short and long falls and stays down on KO', () => {
  for (const height of [6, 170]) for (const ko of [false, true]) {
    const { state, dylan } = setup();
    Object.assign(dylan, { state: 'KNOCKDOWN', animId: 'knockdown', animFrame: 0, animTick: 0,
      stateFrame: 0, stunFrames: 32, y: GROUND_Y - height, vy: height === 6 ? 3 : -5 });
    if (ko) {
      dylan.health = 0;
      state.p2Rounds = 1;
      stepMatch(state, empty, empty);
      assert.equal(state.phase, 'ROUND_END');
    }
    let landed = false;
    for (let i = 0; i < 100; i++) {
      stepMatch(state, empty, empty);
      if (dylan.y < GROUND_Y) {
        assert.ok(dylan.animFrame <= 2);
      } else if (!landed) {
        assert.equal(dylan.animFrame, 3);
        assert.ok(state.audioEvents.includes('land'));
        landed = true;
      }
    }
    assert.ok(landed);
    assert.equal(dylan.animId, ko ? 'knockdown' : 'idle');
    if (ko) assert.equal(dylan.animFrame, 6);
  }
});

test('A Body Toss releases Dylan into exactly one impact, including on a finishing throw', () => {
  for (const ko of [false, true]) {
    const { state, dylan } = setup();
    state.fighters[1].x = dylan.x + 70;
    if (ko) dylan.health = 1;
    let carried = false;
    let impacts = 0;
    for (let t = 0; t < 60; t++) {
      stepMatch(state, empty, t ? empty : { ...empty, left: true, a1M: true });
      if (dylan.bodyToss) {
        carried = true;
        assert.ok(dylan.animFrame < 3);
      }
      if (state.audioEvents.includes('land')) {
        impacts++;
        assert.equal(dylan.y, GROUND_Y);
        assert.equal(dylan.animFrame, 3);
        assert.equal(dylan.bodyToss, undefined);
      }
    }
    assert.ok(carried);
    assert.equal(impacts, 1);
    assert.equal(state.lastRoundOutcome?.kind, ko ? 'KO' : undefined);
  }
});
