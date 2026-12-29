import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { getWorldBox } from './combatHelpers';
import { resolveNormalMove } from './inputBuffer';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const cfg = CHARACTERS.damian;
const empty = createEmptyInput();
const kick = resolveNormalMove(cfg, 'a2L', false, true);

test('Airborne U plays five painted frames with a short active window', () => {
  assert.deepEqual([kick.startup, kick.active, kick.damage], [6, 8, 60]);
  assert.equal(kick.anim, 'airAttack2');
  assert.equal(kick.hitLevel, 'overhead');
  const meta = animationFor('damian', kick.anim);
  const png = readFileSync('public/assets/animations/damian/jumping-light-kick.png');
  assert.equal(meta.frameCount, 5);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [kick.startup, kick.active, 3, 3, 4]);
  assert.equal(kick.recovery, 10);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

function launch(facing: 1 | -1, distance: number, travel = 0) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
  stepMatch(state, { ...empty, up: true, left: travel < 0, right: travel > 0 }, empty);
  return { state, a, b };
}

test('Missed light kicks flip through recovery and return to descent on all jump directions', () => {
  for (const travel of [-1, 0, 1]) {
    const { state, a, b } = launch(1, 390, travel);
    for (let t = 1; t <= 27; t++) {
      stepMatch(state, { ...empty, a2L: t === 3 }, empty);
      if (t < 3 || t === 27) continue;
      const tick = t - 3;
      assert.equal(a.animId, 'airAttack2');
      assert.equal(a.animFrame, tick < 6 ? 0 : tick < 14 ? 1 : tick < 17 ? 2 : tick < 20 ? 3 : 4);
    }
    assert.equal(a.animId, 'jumpDescent');
    assert.equal(b.health, b.maxHealth);
  }
});

test('The two-foot kick freezes at the lower shoe on hit and standing block in both facings', () => {
  for (const facing of [1, -1] as const) {
    for (const blocking of [false, true]) {
      const { state, a, b } = launch(facing, 130);
      const guard = { ...empty, right: facing === 1, left: facing === -1 };
      for (let t = 1; t <= 15; t++) {
        stepMatch(state, { ...empty, a2L: t === 9 }, blocking && t === 15 ? guard : empty);
        if (t < 15) assert.equal(b.health, b.maxHealth);
      }
      assert.equal(b.state, blocking ? 'BLOCK_STAND' : 'HITSTUN');
      assert.equal(state.hitstopFrames, blocking ? 3 : 4);
      const spark = state.hitsparks.find(s => s.kind === 'flare');
      assert.ok(spark);
      const box = getWorldBox(a, kick.hitbox);
      assert.ok(spark.x >= box.left && spark.x <= box.right);
      assert.ok(spark.y >= box.top && spark.y <= box.bottom);
      const scale = cfg.spriteScale / SPRITE_BAKE_SCALE;
      assert.equal(spark.x, a.x + facing * 160 * scale);
      assert.equal(spark.y, a.y - 115 * scale);
      for (let pause = state.hitstopFrames; pause > 0; pause--) {
        stepMatch(state, empty, empty);
        assert.equal(a.stateFrame, 6);
        assert.equal(a.animFrame, 1);
      }
      for (let tick = 6; tick < 24; tick++) {
        assert.equal(a.animId, 'airAttack2');
        assert.equal(a.animFrame, tick < 14 ? 1 : tick < 17 ? 2 : tick < 20 ? 3 : 4);
        stepMatch(state, empty, empty);
      }
      assert.equal(a.animId, 'jumpDescent');
      for (let t = 0; t < 2; t++) stepMatch(state, empty, empty);
      assert.equal(a.animId, 'jumpLand');
      assert.equal(b.health, b.maxHealth - (blocking ? 0 : 60));
    }
  }
});

test('A late overhead catches crouching guard and yields to landing before the flip', () => {
  const { state, a, b } = launch(1, 130);
  for (let t = 1; t <= 39; t++) {
    stepMatch(state, { ...empty, a2L: t === 20 }, t >= 21 ? { ...empty, down: true, right: true } : empty);
    if (t === 28) {
      assert.equal(a.animFrame, 1);
      assert.equal(b.state, 'HITSTUN');
    }
    if (t === 38) assert.equal(a.animFrame, 2);
  }
  assert.equal(a.animId, 'jumpLand');
  assert.equal(b.health, b.maxHealth - 60);
});
