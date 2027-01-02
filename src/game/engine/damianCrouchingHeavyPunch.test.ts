import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { hasCrouchingHurtbox } from './combatHelpers';
import { canChainCancel, resolveNormalMove } from './inputBuffer';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const cfg = CHARACTERS.damian;
const empty = createEmptyInput();
const down = { ...empty, down: true };
const heavy = { ...down, a1H: true };

test('Damian selects a distinct crouching punch sheet for each button with increasing damage and commitment', () => {
  for (const [button, anim, damage, startup, recovery] of [
    ['a1L', 'crouchAttack1', 56, 7, 8],
    ['a1M', 'crouchAttack1M', 87, 9, 14],
    ['a1H', 'crouchAttack1H', 128, 12, 21],
  ] as const) {
    const move = resolveNormalMove(cfg, button, true, false);
    assert.deepEqual([move.anim, move.damage, move.startup, move.recovery], [anim, damage, startup, recovery]);
  }
  assert.equal(resolveNormalMove(cfg, 'a1H', false, false).anim, 'attack1H');
  assert.equal(resolveNormalMove(cfg, 'a1H', true, true).anim, 'airAttack1H');
  const meta = animationFor('damian', 'crouchAttack1H');
  const png = readFileSync('public/assets/animations/damian/crouching-heavy-punch.png');
  assert.equal(meta.frameCount, 3);
  assert.deepEqual(meta.frameDurations, [12, 6, 21]);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('Damian can only chain a crouching normal into a stronger normal', () => {
  const buttons = ['a1L', 'a2L', 'a1M', 'a2M', 'a1H', 'a2H'] as const;
  const moves = buttons.map(button => resolveNormalMove(cfg, button, true, false));
  for (const [i, from] of moves.entries()) for (const [j, to] of moves.entries()) {
    assert.equal(canChainCancel(from, to), Math.floor(i / 2) < Math.floor(j / 2), from.name + ' to ' + to.name);
  }
});

test('Damian chains crouching normals into a heavy punch launch or a grounded sweep', () => {
  for (const facing of [1, -1] as const) for (const buttons of [['a1L', 'a1M', 'a1H'], ['a2L', 'a2M', 'a2H']] as const) {
    const state = createMatchState('damian', 'soy', 'medium');
    state.phase = 'FIGHTING';
    const [a, b] = state.fighters;
    Object.assign(a, { state: 'CROUCH', animId: 'crouchIdle', facing, x: 480 });
    Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * 85 });
    for (const button of buttons) {
      const move = resolveNormalMove(cfg, button, true, false);
      const hp = b.health;
      stepMatch(state, { ...down, [button]: true }, empty);
      assert.equal(a.animId, move.anim);
      for (let t = 0; t < move.startup; t++) {
        assert.equal(b.health, hp);
        stepMatch(state, down, empty);
      }
      assert.equal(a.animFrame, 1);
      assert.ok(b.health < hp);
      assert.equal(b.state, button.endsWith('H') ? 'KNOCKDOWN' : 'HITSTUN');
      assert.equal(!!b.recovery?.airHitsLeft, button === 'a1H');
      while (state.hitstopFrames) stepMatch(state, down, empty);
    }
  }
});

test('Kneeling heavy cross holds the painted strike on hit or block and recovers from a miss', () => {
  for (const facing of [1, -1] as const) {
    for (const result of ['hit', 'stand', 'crouch', 'miss', 'interrupt']) {
      const state = createMatchState('damian', 'soy', 'medium');
      state.phase = 'FIGHTING';
      const [a, b] = state.fighters;
      const distance = result === 'interrupt' ? 90 : result === 'miss' ? 199 : 138;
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
      for (let t = 0; t < 39; t++) {
        assert.equal(a.animId, 'crouchAttack1H');
        assert.equal(a.animFrame, t < 12 ? 0 : t < 18 ? 1 : 2);
        assert.equal(a.stateFrame, t);
        assert.ok(hasCrouchingHurtbox(a));
        assert.equal(b.health, b.maxHealth - (t >= 12 && result === 'hit' ? 128 : 0));
        if (t === 12) {
          assert.equal(b.state, result === 'hit' ? 'HITSTUN' : result === 'stand' ? 'BLOCK_STAND' :
            result === 'crouch' ? 'BLOCK_CROUCH' : 'IDLE');
          assert.equal(state.hitstopFrames, blocked ? 7 : result === 'hit' ? 9 : 0);
          if (result !== 'miss') {
            const flare = state.hitsparks.find(p => p.kind === 'flare');
            const scale = cfg.spriteScale / SPRITE_BAKE_SCALE;
            assert.equal(flare?.x, a.x + facing * 235 * scale);
            assert.equal(flare?.y, a.y - 220 * scale);
          }
          for (let pause = state.hitstopFrames; pause > 0; pause--) {
            stepMatch(state, down, empty);
            assert.equal(a.animFrame, 1);
            assert.equal(a.stateFrame, 12);
          }
        }
        stepMatch(state, down, blocked && t === 11 ? guard : empty);
      }
      assert.equal(a.animId, 'crouchIdle');
    }
  }
});
