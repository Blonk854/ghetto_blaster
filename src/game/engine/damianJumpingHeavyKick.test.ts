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
const kick = resolveNormalMove(cfg, 'a2H', false, true);

test('Damian uses distinct airborne kick sheets with strength-specific recovery', () => {
  for (const [button, anim, holds] of [
    ['a2L', 'airAttack2', [6, 8, 3, 3, 4]],
    ['a2M', 'airAttack2M', [8, 10, 4, 4, 4]],
    ['a2H', 'airAttack2H', [10, 8, 4, 5, 5]],
  ] as const) {
    const move = resolveNormalMove(cfg, button, false, true);
    assert.equal(move.anim, anim);
    assert.deepEqual([move.startup, move.active, move.recovery], [holds[0], holds[1], holds[2] + holds[3] + holds[4]]);
    const meta = animationFor('damian', anim);
    assert.equal(meta.frameCount, 5);
    assert.equal(meta.loop, false);
    assert.deepEqual(meta.frameDurations, holds);
  }
  const meta = animationFor('damian', kick.anim);
  const png = readFileSync('public/assets/animations/damian/jumping-heavy-kick.png');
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

test('Early missed heavy kicks show both flip poses on neutral, forward and backward jumps', () => {
  for (const travel of [-1, 0, 1]) {
    const { state, a, b } = launch(1, 390, travel);
    for (let t = 1; t <= 34; t++) {
      stepMatch(state, { ...empty, a2H: t === 2 }, empty);
      if (t < 2 || t === 34) continue;
      assert.equal(a.animId, 'airAttack2H');
      assert.equal(a.animFrame, t < 12 ? 0 : t < 20 ? 1 : t < 24 ? 2 : t < 29 ? 3 : 4);
    }
    assert.equal(a.animId, 'jumpDescent');
    assert.equal(b.health, b.maxHealth);
  }
});

test('Heavy dropkick sparks on the lower heel and freezes on extension in both facings', () => {
  for (const facing of [1, -1] as const) {
    for (const guard of ['none', 'standing', 'low']) {
      const { state, a, b } = launch(facing, 130);
      const low = guard === 'low';
      const blocked = guard === 'standing';
      const block = { ...empty, down: low, right: facing === 1, left: facing === -1 };
      const contact = low ? 28 : 15;
      for (let t = 1; t <= contact; t++) {
        const guarding = (low && t >= 21) || (blocked && t === contact);
        stepMatch(state, { ...empty, a2H: t === (low ? 18 : 5) }, guarding ? block : empty);
        if (t < contact) assert.equal(b.health, b.maxHealth);
      }
      assert.equal(b.state, blocked ? 'BLOCK_STAND' : 'HITSTUN');
      assert.equal(state.hitstopFrames, blocked ? 7 : 9);
      const spark = state.hitsparks.find(s => s.kind === 'flare');
      assert.ok(spark);
      const box = getWorldBox(a, kick.hitbox);
      assert.ok(spark.x >= box.left && spark.x <= box.right);
      assert.ok(spark.y >= box.top && spark.y <= box.bottom);
      const scale = cfg.spriteScale / SPRITE_BAKE_SCALE;
      assert.equal(spark.x, a.x + facing * 160 * scale);
      assert.equal(spark.y, a.y - 98 * scale);
      for (let pause = state.hitstopFrames; pause > 0; pause--) {
        stepMatch(state, empty, empty);
        assert.equal(a.animId, 'airAttack2H');
        assert.equal(a.animFrame, 1);
      }
      for (let t = 0; t < (low ? 8 : 20); t++) stepMatch(state, empty, empty);
      assert.equal(a.animId, 'jumpLand');
      assert.equal(b.health, b.maxHealth - (blocked ? 0 : 128));
    }
  }
});
