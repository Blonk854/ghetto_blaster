import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import type { CharacterId } from '../types';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const opponents = ['soy', 'lorena', 'damian', 'dylan'] as const;

test('Dockside Slam packs five non-looping paintings into the attack clock', () => {
  const meta = animationFor('damian', 'special2');
  const png = readFileSync('public/assets/animations/damian/dockside-slam.png');
  assert.equal(meta.frameCount, 5);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [11, 6, 6, 6, 8]);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

function start(opponent: CharacterId, facing: 1 | -1, distance = 103) {
  const state = createMatchState('damian', opponent, 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  const x = facing === 1 ? ARENA_RIGHT : ARENA_LEFT;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x: x - facing * distance });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x });
  const back = facing === 1 ? 'left' : 'right';
  stepMatch(state, { ...empty, down: true }, empty);
  stepMatch(state, { ...empty, down: true, [back]: true }, empty);
  stepMatch(state, { ...empty, [back]: true, a2L: true }, empty);
  assert.equal(a.animId, 'special2');
  return { state, a, b };
}

test('Dockside Slam holds the grab through hitstop, inverts and lands once in either corner', () => {
  for (const id of opponents) {
    for (const facing of [1, -1] as const) {
      const { state, a, b } = start(id, facing);
      const hp = b.health;
      const guard = { ...empty, right: facing === 1, left: facing === -1 };
      let impacts = 0;
      for (let t = 1; t <= 49; t++) {
        stepMatch(state, empty, guard);
        const tick = t <= 7 ? t : Math.max(7, t - 12);
        assert.equal(b.health, tick < 7 ? hp : hp - 175);
        assert.equal(a.facing, facing);
        assert.ok((b.x - a.x) * facing > 0);
        for (const f of [a, b]) assert.ok(f.x >= ARENA_LEFT && f.x <= ARENA_RIGHT && f.y <= GROUND_Y);
        if (tick < 37) {
          assert.equal(a.stateFrame, tick);
          assert.equal(a.animFrame, tick < 11 ? 0 : tick < 17 ? 1 : tick < 23 ? 2 : tick < 29 ? 3 : 4);
        }
        assert.equal(!!b.bodyToss, tick >= 7 && tick < 29);
        if (tick === 18) assert.ok(b.y < GROUND_Y - 75);
        if (state.audioEvents.includes('land')) {
          impacts++;
          assert.equal(tick, 23);
          assert.equal(b.y, GROUND_Y);
        }
      }
      assert.equal(impacts, 1);
      assert.equal(a.state, 'IDLE');
      assert.equal(b.state, 'KNOCKDOWN');
      assert.equal(b.stunFrames, 2);
      if (id === 'damian') assert.equal(b.animFrame, 3);
      stepMatch(state, empty, empty);
      stepMatch(state, empty, empty);
      assert.equal(b.state, 'WAKEUP');
    }
  }
});

test('A missed grab has no lift and retains all 26 recovery ticks', () => {
  for (const id of opponents) {
    const { state, a, b } = start(id, 1, 290);
    for (let tick = 1; tick <= 37; tick++) {
      stepMatch(state, empty, empty);
      assert.equal(a.animId, tick < 11 ? 'special2' : 'idle');
      assert.equal(a.state, tick < 37 ? 'ATTACK' : 'IDLE');
      assert.equal(b.bodyToss, undefined);
      assert.equal(b.health, b.maxHealth);
    }
  }
});

test('A finishing Dockside Slam in round two releases before the full Victory 2 stance', () => {
  const { state, a, b } = start('soy', 1);
  state.roundNumber = 2;
  b.health = 1;
  for (let t = 0; t < 80 && a.state !== 'VICTORY'; t++) stepMatch(state, empty, empty);
  assert.equal(b.bodyToss, undefined);
  assert.equal(b.y, GROUND_Y);
  for (let t = 0; t <= 12; t++) {
    assert.equal(a.animId, 'victory2');
    assert.equal(a.animFrame, t < 12 ? 0 : 1);
    stepMatch(state, empty, empty);
  }
});

test('A last-tick finishing catch still reaches the seated impact before victory', () => {
  for (const id of opponents) {
    const { state, a, b } = start(id, -1);
    b.invulnFrames = 10;
    b.health = 1;
    let impacts = 0;
    for (let t = 1; t <= 72; t++) {
      stepMatch(state, empty, empty);
      if (t < 10) assert.equal(b.health, 1);
      if (t === 10) assert.equal(b.health, 0);
      if (state.audioEvents.includes('land')) {
        assert.equal(a.animFrame, 3);
        assert.equal(b.y, GROUND_Y);
        impacts++;
      }
    }
    assert.equal(impacts, 1);
    assert.equal(a.state, 'VICTORY');
    assert.equal(a.animId, 'victory');
    assert.equal(b.bodyToss, undefined);
    assert.equal(b.y, GROUND_Y);
    if (id === 'damian') {
      assert.equal(b.animId, 'knockout');
      assert.equal(b.animFrame, 4);
    }
  }
});

test('An interruption during the lift releases the opponent to gravity', () => {
  for (const id of opponents) {
    const { state, a, b } = start(id, 1);
    for (let t = 0; t < 30; t++) stepMatch(state, empty, empty);
    assert.ok(b.bodyToss && b.y < GROUND_Y);
    Object.assign(a, { state: 'HITSTUN', animId: 'hitstun', stunFrames: 18, currentMove: null });
    for (let t = 0; t < 24; t++) stepMatch(state, empty, empty);
    assert.equal(b.bodyToss, undefined);
    assert.equal(b.y, GROUND_Y);
  }
});
