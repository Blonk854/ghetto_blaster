import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { hasCrouchingHurtbox } from './combatHelpers';
import { resolveNormalMove } from './inputBuffer';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const down = { ...empty, down: true };
const punch = { ...down, a1M: true };
const cfg = CHARACTERS.damian;

test('Down + medium selects the kneeling cross with medium timing and damage', () => {
  const base = resolveNormalMove(cfg, 'a1M', true, false);
  assert.equal(base.anim, 'crouchAttack1M');
  assert.deepEqual([base.startup, base.active, base.recovery, base.damage], [9, 5, 14, 87]);
  assert.equal(resolveNormalMove(cfg, 'a1L', true, false).anim, 'crouchAttack1');
  assert.equal(resolveNormalMove(cfg, 'a1M', false, false).anim, 'attack1M');
  assert.equal(resolveNormalMove(cfg, 'a1M', true, true).anim, 'airAttack1M');
  const meta = animationFor('damian', 'crouchAttack1M');
  const png = readFileSync('public/assets/animations/damian/crouching-medium-punch.png');
  assert.deepEqual(meta.frameDurations, [base.startup, base.active, base.recovery]);
  assert.equal(meta.frameCount, 3);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

function setup(facing: 1 | -1, distance: number) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a,b] = state.fighters;
  Object.assign(a, { state: 'CROUCH', animId: 'crouchIdle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
  return { state, a, b };
}

test('The cross extends only during active ticks and holds its knuckle spark in both facings', () => {
  for (const facing of [1, -1] as const) {
    for (const result of ['hit', 'stand', 'crouch', 'miss']) {
      const { state, a, b } = setup(facing, result === 'miss' ? 186 : 138);
      const guard = { ...empty, down: result === 'crouch', right: facing === 1, left: facing === -1 };
      const blocked = result === 'stand' || result === 'crouch';
      stepMatch(state, punch, empty);
      for (let tick = 0; tick < 28; tick++) {
        assert.equal(a.animId, 'crouchAttack1M');
        assert.equal(a.animFrame, tick < 9 ? 0 : tick < 14 ? 1 : 2);
        assert.equal(a.stateFrame, tick);
        assert.ok(hasCrouchingHurtbox(a));
        assert.equal(b.health, b.maxHealth - (tick >= 9 && result === 'hit' ? 87 : 0));
        if (tick === 9) {
          assert.equal(b.state, result === 'hit' ? 'HITSTUN' : result === 'stand' ? 'BLOCK_STAND' :
            result === 'crouch' ? 'BLOCK_CROUCH' : 'IDLE');
          assert.equal(state.hitstopFrames, blocked ? 4 : result === 'hit' ? 6 : 0);
          if (result !== 'miss') {
            const flare = state.hitsparks.find(p => p.kind === 'flare');
            const scale = cfg.spriteScale / SPRITE_BAKE_SCALE;
            assert.equal(flare?.x, a.x + facing * 221 * scale);
            assert.equal(flare?.y, a.y - 222 * scale);
          }
          for (let pause = state.hitstopFrames; pause > 0; pause--) {
            stepMatch(state, down, empty);
            assert.equal(a.animFrame, 1);
            assert.equal(a.stateFrame, tick);
          }
        }
        stepMatch(state, down, blocked && tick === 8 ? guard : empty);
      }
      assert.equal(a.animId, 'crouchIdle');
    }
  }
});

test('A faster jab interrupts the medium punch before the shoulder turns', () => {
  const { state, a, b } = setup(1, 90);
  Object.assign(b, { state: 'CROUCH', animId: 'crouchIdle' });
  stepMatch(state, punch, { ...down, a1L: true });
  for (let tick = 1; tick <= 7; tick++) stepMatch(state, down, down);
  assert.equal(a.state, 'HITSTUN');
  assert.notEqual(a.animId, 'crouchAttack1M');
  assert.equal(b.health, b.maxHealth);
});
