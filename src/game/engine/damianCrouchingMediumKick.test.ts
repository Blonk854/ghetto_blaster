import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { getWorldBox, hasCrouchingHurtbox } from './combatHelpers';
import { resolveNormalMove } from './inputBuffer';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const cfg = CHARACTERS.damian;
const empty = createEmptyInput();
const down = { ...empty, down: true };
const kick = { ...down, a2M: true };

test('Down + medium kick selects a chainable low kick', () => {
  const move = resolveNormalMove(cfg, 'a2M', true, false);
  assert.equal(move.anim, 'crouchAttack2M');
  assert.deepEqual([move.startup, move.active, move.recovery, move.damage], [9, 5, 15, 84]);
  assert.ok(move.cancelable && !move.knockdown);
  assert.equal(resolveNormalMove(cfg, 'a2L', true, false).anim, 'crouchAttack2L');
  assert.equal(resolveNormalMove(cfg, 'a2M', false, false).anim, 'attack2M');
  assert.equal(resolveNormalMove(cfg, 'a2M', true, true).anim, 'airAttack2M');
  const meta = animationFor('damian', 'crouchAttack2M');
  const png = readFileSync('public/assets/animations/damian/crouching-medium-kick.png');
  assert.deepEqual(meta.frameDurations, [move.startup, move.active, move.recovery]);
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

function setup(facing: 1 | -1, distance: number) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'CROUCH', animId: 'crouchIdle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
  return { state, a, b };
}

test('Crouching medium kick strikes low on ticks 9–13 with the spark inside the kick hitbox', () => {
  for (const facing of [1, -1] as const) {
    for (const result of ['hit', 'stand', 'crouch', 'miss']) {
      const { state, a, b } = setup(facing, result === 'miss' ? 195 : 153);
      const hit = result === 'hit' || result === 'stand';
      const guard = { ...empty, down: result === 'crouch', right: facing === 1, left: facing === -1 };
      stepMatch(state, kick, empty);
      for (let t = 0; t < 29; t++) {
        assert.equal(a.animId, 'crouchAttack2M');
        assert.equal(a.stateFrame, t);
        assert.equal(a.animFrame, t < 9 ? 0 : t < 14 ? 1 : 2);
        assert.ok(hasCrouchingHurtbox(a));
        assert.equal(b.health, b.maxHealth - (hit && t >= 9 ? 84 : 0));
        if (t === 9) {
          assert.equal(b.state, hit ? 'HITSTUN' : result === 'crouch' ? 'BLOCK_CROUCH' : 'IDLE');
          assert.equal(state.hitstopFrames, hit ? 6 : result === 'crouch' ? 4 : 0);
          if (result !== 'miss') {
            const flare = state.hitsparks.find(p => p.kind === 'flare');
            assert.ok(flare);
            const box = getWorldBox(a, a.currentMove!.hitbox);
            assert.ok(flare.x >= box.left && flare.x <= box.right);
            assert.ok(flare.y >= box.top && flare.y <= box.bottom);
            const scale = cfg.spriteScale / SPRITE_BAKE_SCALE;
            assert.equal(flare.x, a.x + facing * 202 * scale);
            assert.equal(flare.y, a.y - 29 * scale);
          }
          for (let pause = state.hitstopFrames; pause > 0; pause--) {
            stepMatch(state, down, empty);
            assert.equal(a.animFrame, 1);
            assert.equal(a.stateFrame, t);
          }
        }
        stepMatch(state, down, t === 8 && (result === 'stand' || result === 'crouch') ? guard : empty);
      }
      assert.equal(a.animId, 'crouchIdle');
    }
  }
});

test('A crouching jab interrupts the medium kick before extension', () => {
  const { state, a, b } = setup(1, 90);
  Object.assign(b, { state: 'CROUCH', animId: 'crouchIdle' });
  stepMatch(state, kick, { ...down, a1L: true });
  for (let t = 1; t <= 7; t++) stepMatch(state, down, down);
  assert.equal(a.state, 'HITSTUN');
  assert.notEqual(a.animId, 'crouchAttack2M');
  assert.equal(b.health, b.maxHealth);
});
