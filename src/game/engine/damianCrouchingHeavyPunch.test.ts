import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { hasCrouchingHurtbox } from './combatHelpers';
import { resolveNormalMove } from './inputBuffer';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const cfg = CHARACTERS.damian;
const empty = createEmptyInput();
const down = { ...empty, down: true };
const heavy = { ...down, a1H: true };

test('Damian selects a distinct crouching punch sheet for each button with shared Crouch Poke rules', () => {
  for (const [button, anim] of [['a1L', 'crouchAttack1'], ['a1M', 'crouchAttack1M'], ['a1H', 'crouchAttack1H']] as const) {
    assert.deepEqual(resolveNormalMove(cfg, button, true, false), { ...cfg.moves.crouchA1, anim });
  }
  assert.equal(resolveNormalMove(cfg, 'a1H', false, false).anim, 'attack1H');
  assert.deepEqual(resolveNormalMove(cfg, 'a1H', true, true), { ...cfg.moves.airA1, anim: 'airAttack1H' });
  const meta = animationFor('damian', 'crouchAttack1H');
  const png = readFileSync('public/assets/animations/damian/crouching-heavy-punch.png');
  assert.equal(meta.frameCount, 3);
  assert.deepEqual(meta.frameDurations, [7, 4, 8]);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('Kneeling heavy cross holds the painted strike on hit or block and recovers from a miss', () => {
  for (const facing of [1, -1] as const) {
    for (const result of ['hit', 'stand', 'crouch', 'miss', 'interrupt']) {
      const state = createMatchState('damian', 'soy', 'medium');
      state.phase = 'FIGHTING';
      const [a, b] = state.fighters;
      const distance = result === 'interrupt' ? 90 : result === 'miss' ? 160 : 138;
      Object.assign(a, { state: 'CROUCH', animId: 'crouchIdle', facing, x: 480 });
      Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
      if (result === 'interrupt') {
        Object.assign(b, { state: 'CROUCH', animId: 'crouchIdle' });
        stepMatch(state, heavy, { ...down, a1L: true });
        for (let t = 1; t <= 7; t++) stepMatch(state, down, down);
        assert.equal(a.state, 'HITSTUN');
        assert.notEqual(a.animId, 'crouchAttack1H');
        assert.equal(b.health, b.maxHealth);
        continue;
      }
      const blocked = result === 'stand' || result === 'crouch';
      const guard = { ...empty, down: result === 'crouch', right: facing === 1, left: facing === -1 };
      stepMatch(state, heavy, empty);
      for (let t = 0; t < 19; t++) {
        assert.equal(a.animId, 'crouchAttack1H');
        assert.equal(a.animFrame, t < 7 ? 0 : t < 11 ? 1 : 2);
        assert.equal(a.stateFrame, t);
        assert.ok(hasCrouchingHurtbox(a));
        assert.equal(b.health, b.maxHealth - (t >= 7 && result === 'hit' ? 56 : 0));
        if (t === 7) {
          assert.equal(b.state, result === 'hit' ? 'HITSTUN' : result === 'stand' ? 'BLOCK_STAND' :
            result === 'crouch' ? 'BLOCK_CROUCH' : 'IDLE');
          assert.equal(state.hitstopFrames, blocked ? 3 : result === 'hit' ? 4 : 0);
          if (result !== 'miss') {
            const flare = state.hitsparks.find(p => p.kind === 'flare');
            const scale = cfg.spriteScale / SPRITE_BAKE_SCALE;
            assert.equal(flare?.x, a.x + facing * 235 * scale);
            assert.equal(flare?.y, a.y - 220 * scale);
          }
          for (let pause = state.hitstopFrames; pause > 0; pause--) {
            stepMatch(state, down, empty);
            assert.equal(a.animFrame, 1);
            assert.equal(a.stateFrame, 7);
          }
        }
        stepMatch(state, down, blocked && t === 6 ? guard : empty);
      }
      assert.equal(a.animId, 'crouchIdle');
    }
  }
});
