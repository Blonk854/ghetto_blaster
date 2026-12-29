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
const kick = { ...down, a2L: true };

test('Down + light kick uses its own three drawings as a quick low poke', () => {
  const move = resolveNormalMove(cfg, 'a2L', true, false);
  assert.equal(move.anim, 'crouchAttack2L');
  assert.deepEqual([move.startup, move.active, move.recovery, move.damage], [7, 4, 10, 54]);
  assert.ok(move.cancelable && !move.knockdown);
  assert.equal(resolveNormalMove(cfg, 'a2L', false, false).anim, 'attack2L');
  assert.equal(resolveNormalMove(cfg, 'a2L', true, true).anim, cfg.moves.airA2.anim);
  const meta = animationFor('damian', 'crouchAttack2L');
  const png = readFileSync('public/assets/animations/damian/crouching-light-kick.png');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [move.startup, move.active, move.recovery]);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('Damian’s crouching light kick beats standing guard without knocking down and retracts after contact', () => {
  for (const facing of [1, -1] as const) {
    for (const result of ['hit', 'stand', 'crouch', 'miss', 'interrupt']) {
      const state = createMatchState('damian', 'soy', 'medium');
      state.phase = 'FIGHTING';
      const [a, b] = state.fighters;
      const distance = result === 'interrupt' ? 90 : result === 'miss' ? 178 : 148;
      Object.assign(a, { state: 'CROUCH', animId: 'crouchIdle', facing, x: 480 });
      Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
      if (result === 'interrupt') {
        Object.assign(b, { state: 'CROUCH', animId: 'crouchIdle' });
        stepMatch(state, kick, { ...down, a1L: true });
        for (let t = 1; t <= 7; t++) stepMatch(state, down, down);
        assert.equal(a.state, 'HITSTUN');
        assert.notEqual(a.animId, 'crouchAttack2L');
        assert.equal(b.health, b.maxHealth);
        continue;
      }
      const guarding = result === 'stand' || result === 'crouch';
      const hit = result === 'stand' || result === 'hit';
      const guard = { ...empty, down: result === 'crouch', right: facing === 1, left: facing === -1 };
      stepMatch(state, kick, empty);
      for (let t = 0; t < 21; t++) {
        assert.equal(a.animId, 'crouchAttack2L');
        assert.equal(a.animFrame, t < 7 ? 0 : t < 11 ? 1 : 2);
        assert.equal(a.stateFrame, t);
        assert.ok(hasCrouchingHurtbox(a));
        assert.equal(b.health, b.maxHealth - (t >= 7 && hit ? 54 : 0));
        if (t === 7) {
          assert.equal(b.state, hit ? 'HITSTUN' : result === 'crouch' ? 'BLOCK_CROUCH' : 'IDLE');
          assert.equal(state.hitstopFrames, hit ? 4 : guarding ? 3 : 0);
          if (result !== 'miss') {
            const flare = state.hitsparks.find(p => p.kind === 'flare');
            const scale = cfg.spriteScale / SPRITE_BAKE_SCALE;
            assert.equal(flare?.x, a.x + facing * 196 * scale);
            assert.equal(flare?.y, a.y - 30 * scale);
          }
          for (let pause = state.hitstopFrames; pause > 0; pause--) {
            stepMatch(state, down, empty);
            assert.equal(a.animFrame, 1);
            assert.equal(a.stateFrame, 7);
          }
        }
        stepMatch(state, down, guarding && t === 6 ? guard : empty);
      }
      assert.equal(a.animId, 'crouchIdle');
    }
  }
});
