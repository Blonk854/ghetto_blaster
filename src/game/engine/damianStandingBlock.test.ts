import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { getFighterHurtbox } from './combatHelpers';
import { GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();

test('Damian standing block is one painted pose registered to idle', () => {
  const idle = animationFor('damian', 'idle');
  const meta = animationFor('damian', 'blockStand');
  const png = readFileSync('public/assets/animations/damian/block-stand.png');
  assert.equal(meta.frameCount, 1);
  assert.equal(meta.loop, false);
  assert.deepEqual([meta.footPivotX, meta.footPivotY], [idle.footPivotX, idle.footPivotY]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('Damian blocks Soy’s straight in either facing, holds through hitstop and returns to guard', () => {
  const move = CHARACTERS.soy.moves.a1M;
  for (const facing of [1, -1] as const) {
    const state = createMatchState('damian', 'soy', 'medium');
    for (let t = 0; t < ROUND_INTRO_FRAMES; t++) stepMatch(state, empty, empty);
    const [p, soy] = state.fighters;
    p.x = 480 - facing * 85;
    soy.x = 480 + facing * 85;
    const hp = p.health;
    stepMatch(state, empty, { ...empty, a1M: true });
    for (let t = 1; t < move.startup; t++) stepMatch(state, empty, empty);
    stepMatch(state, { ...empty, left: facing === 1, right: facing === -1 }, empty);
    assert.ok(state.audioEvents.includes('block'));
    const spark = state.effects.find(effect => effect.kind === 'block');
    assert.ok(spark);
    assert.equal(spark.x, p.x + facing * 41 * CHARACTERS.damian.spriteScale);
    assert.equal(spark.y, soy.y - 143.5 * CHARACTERS.soy.spriteScale);
    assert.equal(spark.perfectBlock, true);
    assert.equal(p.health, hp);
    assert.equal(p.stunFrames, move.blockstun - 4);
    assert.equal(state.hitstopFrames, 4);
    const hold = state.hitstopFrames + move.blockstun - 4;
    for (let t = 0; t < hold; t++) {
      assert.equal(p.state, 'BLOCK_STAND');
      assert.equal(p.animId, 'blockStand');
      assert.equal(p.animFrame, 0);
      assert.equal(p.facing, facing);
      assert.equal(p.y, GROUND_Y);
      const box = getFighterHurtbox(p);
      assert.equal(box.bottom - box.top, CHARACTERS.damian.pushHeight);
      stepMatch(state, empty, empty);
    }
    assert.equal(p.animId, 'idle');
    assert.equal(p.animFrame, 0);
  }
});
