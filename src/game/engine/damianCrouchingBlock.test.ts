import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { soyNormal } from '../soyMoves';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { getFighterHurtbox } from './combatHelpers';
import { GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();
const down = { ...empty, down: true };

test('Damian uses one painted crouching block on the kneeling pivot', () => {
  const crouch = animationFor('damian', 'crouchIdle');
  const meta = animationFor('damian', 'blockCrouch');
  const png = readFileSync('public/assets/animations/damian/block-crouch.png');
  assert.equal(meta.frameCount, 1);
  assert.equal(meta.loop, false);
  assert.deepEqual([meta.footPivotX, meta.footPivotY], [crouch.footPivotX, crouch.footPivotY]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('Damian guards a low kick on either side and recovers according to the held direction', () => {
  const kick = soyNormal(CHARACTERS.soy, 'a2M', 'crouch');
  for (const facing of [1, -1] as const) {
    for (const recover of [down, empty]) {
      const state = createMatchState('damian', 'soy', 'medium');
      for (let t = 0; t < ROUND_INTRO_FRAMES; t++) stepMatch(state, empty, empty);
      const [p, soy] = state.fighters;
      const start = 480 - facing * 115;
      p.x = start;
      soy.x = 480 + facing * 115;
      const guard = { ...down, left: facing === 1, right: facing === -1 };
      for (let t = 0; t < 10; t++) stepMatch(state, guard, down);
      assert.equal(p.animId, 'crouchIdle');
      const hp = p.health;
      stepMatch(state, guard, { ...down, a2M: true });
      for (let t = 0; t < kick.startup; t++) stepMatch(state, guard, down);
      assert.ok(state.audioEvents.includes('block'));
      assert.ok(state.effects.some(effect => effect.kind === 'block'));
      assert.equal(p.health, hp - kick.chipDamage);
      assert.equal(p.stunFrames, kick.blockstun);
      assert.equal(state.hitstopFrames, 4);
      const hold = state.hitstopFrames + p.stunFrames;
      for (let t = 0; t < hold; t++) {
        assert.equal(p.state, 'BLOCK_CROUCH');
        assert.equal(p.animId, 'blockCrouch');
        assert.equal(p.animFrame, 0);
        assert.equal(p.facing, facing);
        assert.equal(p.x, start);
        assert.equal(p.y, GROUND_Y);
        const box = getFighterHurtbox(p);
        assert.equal(box.bottom - box.top, Math.round(CHARACTERS.damian.pushHeight * 0.68));
        stepMatch(state, recover, down);
      }
      assert.equal(p.animId, recover.down ? 'crouchIdle' : 'idle');
      assert.equal(p.animFrame, 0);
    }
  }
});
