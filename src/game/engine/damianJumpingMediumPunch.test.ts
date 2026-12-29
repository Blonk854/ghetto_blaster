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
const punch = resolveNormalMove(cfg, 'a1M', false, true);

test('Airborne K selects the medium sheet with longer startup and follow-through', () => {
  assert.equal(punch.anim, 'airAttack1M');
  assert.deepEqual([punch.startup, punch.active, punch.recovery], [7, 8, 11]);
  assert.equal(resolveNormalMove(cfg, 'a1L', false, true).anim, 'airAttack1');
  assert.equal(resolveNormalMove(cfg, 'a1M', false, false).anim, 'attack1M');
  assert.equal(resolveNormalMove(cfg, 'a1M', true, false).anim, 'crouchAttack1M');
  const meta = animationFor('damian', punch.anim);
  const png = readFileSync('public/assets/animations/damian/jumping-medium-punch.png');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [punch.startup, punch.active, punch.recovery]);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

function jump(facing: 1 | -1, distance: number, attackTick: number, travel = 0) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
  stepMatch(state, { ...empty, up: true, left: travel < 0, right: travel > 0 }, empty);
  for (let t = 1; t <= attackTick; t++) stepMatch(state, { ...empty, a1M: t === attackTick }, empty);
  return { state, a, b };
}

test('A missed medium punch plays all three poses on neutral and directional jumps', () => {
  for (const travel of [-1, 0, 1]) {
    const { state, a, b } = jump(1, 390, 5, travel);
    for (let t = 0; t < 26; t++) {
      assert.equal(a.animId, 'airAttack1M');
      assert.equal(a.animFrame, t < 7 ? 0 : t < 15 ? 1 : 2);
      stepMatch(state, empty, empty);
    }
    assert.equal(a.animId, 'jumpDescent');
    assert.equal(b.health, b.maxHealth);
  }
});

test('Jumping medium punch sparks at the lower fist on hit and block, then lands cleanly', () => {
  for (const facing of [1, -1] as const) {
    for (const guard of ['none', 'standing', 'low']) {
      const { state, a, b } = jump(facing, 122, guard === 'low' ? 22 : 20);
      const block = { ...empty, right: facing === 1, left: facing === -1, down: guard === 'low' };
      for (let t = 1; t <= 12 && !state.hitstopFrames; t++) {
        stepMatch(state, empty, guard === 'low' || (guard === 'standing' && t === 7) ? block : empty);
      }
      const blocked = guard === 'standing';
      assert.equal(b.state, blocked ? 'BLOCK_STAND' : 'HITSTUN');
      assert.equal(state.hitstopFrames, blocked ? 4 : 6);
      const flare = state.hitsparks.find(spark => spark.kind === 'flare');
      assert.ok(flare);
      const box = getWorldBox(a, punch.hitbox);
      assert.ok(flare.x >= box.left && flare.x <= box.right);
      assert.ok(flare.y >= box.top && flare.y <= box.bottom);
      const scale = cfg.spriteScale / SPRITE_BAKE_SCALE;
      assert.equal(flare.x, a.x + facing * 158 * scale);
      assert.equal(flare.y, a.y - 129 * scale);
      for (let pause = state.hitstopFrames; pause > 0; pause--) {
        assert.equal(a.animId, 'airAttack1M');
        assert.equal(a.animFrame, 1);
        stepMatch(state, empty, empty);
      }
      for (let t = 0; t < 14 && a.animId === 'airAttack1M'; t++) stepMatch(state, empty, empty);
      assert.equal(a.animId, 'jumpLand');
      assert.equal(b.health, b.maxHealth - (blocked ? 0 : 83));
    }
  }
});
