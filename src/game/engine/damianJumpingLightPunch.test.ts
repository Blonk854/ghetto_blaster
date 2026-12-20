import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { getWorldBox } from './combatHelpers';
import { resolveNormalMove } from './inputBuffer';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const cfg = CHARACTERS.damian;
const punch = resolveNormalMove(cfg, 'a1L', false, true);

test('Damian jumping light punch uses three painted cells on the Jumping Fist clock', () => {
  assert.equal(punch.anim, 'airAttack1');
  assert.equal(punch.hitLevel, 'overhead');
  const meta = animationFor('damian', punch.anim);
  const png = readFileSync('public/assets/animations/damian/jumping-light-punch.png');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [punch.startup, punch.active, punch.recovery]);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

function jump(facing: 1 | -1, distance: number, attackTick: number) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
  for (let t = 0; t <= attackTick; t++) {
    stepMatch(state, { ...empty, up: t === 0, a1L: t === attackTick }, empty);
  }
  return { state, a, b };
}

test('An early missed punch plays 5/8/9 ticks and returns to the painted descent', () => {
  const { state, a, b } = jump(1, 212, 5);
  for (let t = 0; t < 22; t++) {
    assert.equal(a.animId, 'airAttack1');
    assert.equal(a.animFrame, t < 5 ? 0 : t < 13 ? 1 : 2);
    stepMatch(state, empty, empty);
  }
  assert.equal(a.animId, 'jumpDescent');
  assert.equal(b.health, b.maxHealth);
});

test('The airborne punch holds on the fist for hitstop and a standing block in both directions', () => {
  for (const facing of [1, -1] as const) {
    for (const blocking of [false, true]) {
      const { state, a, b } = jump(facing, 122, 20);
      const guard = { ...empty, right: facing === 1, left: facing === -1 };
      for (let t = 0; t < 5; t++) {
        assert.equal(a.animFrame, 0);
        assert.equal(b.health, b.maxHealth);
        stepMatch(state, empty, blocking && t === 4 ? guard : empty);
      }
      assert.equal(b.state, blocking ? 'BLOCK_STAND' : 'HITSTUN');
      assert.equal(state.hitstopFrames, blocking ? 4 : 6);
      const flare = state.hitsparks.find(spark => spark.kind === 'flare');
      assert.ok(flare);
      const box = getWorldBox(a, punch.hitbox);
      assert.ok(flare.x >= box.left && flare.x <= box.right);
      assert.ok(flare.y >= box.top && flare.y <= box.bottom);
      const scale = cfg.spriteScale / SPRITE_BAKE_SCALE;
      assert.equal(flare.x, a.x + facing * 158 * scale);
      assert.equal(flare.y, a.y - 160 * scale);
      for (let pause = state.hitstopFrames; pause > 0; pause--) {
        stepMatch(state, empty, empty);
        assert.equal(a.animFrame, 1);
        assert.equal(a.stateFrame, 5);
      }
      for (let t = 5; t < 16; t++) {
        assert.equal(a.animFrame, t < 13 ? 1 : 2);
        stepMatch(state, empty, empty);
      }
      assert.equal(a.animId, 'jumpLand');
      assert.equal(b.health, b.maxHealth - (blocking ? 0 : 83));
    }
  }
});

test('A descending light punch catches low guard before landing', () => {
  const { state, a, b } = jump(1, 122, 22);
  for (let t = 1; t <= 12 && b.health === b.maxHealth; t++) {
    stepMatch(state, empty, { ...empty, right: true, down: true });
  }
  assert.equal(a.animFrame, 1);
  assert.equal(b.state, 'HITSTUN');
  assert.equal(b.health, b.maxHealth - 83);
});
