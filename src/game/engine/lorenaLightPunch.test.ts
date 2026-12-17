import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { getWorldBox } from './combatHelpers';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const meta = animationFor('lorena', 'attack1L');
const move = CHARACTERS.lorena.moves.a1L;
const empty = createEmptyInput();
const jab = { ...empty, a1L: true };

function setup(facing: 1 | -1, distance: number) {
  const state = createMatchState('lorena', 'damian', 'medium');
  state.phase = 'FIGHTING';
  for (const f of state.fighters) {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  }
  const [lorena, opponent] = state.fighters;
  lorena.x = 480;
  opponent.x = lorena.x + facing * distance;
  stepMatch(state, empty, empty);
  return { state, lorena, opponent };
}

test('Lorena standing light punch plays the five painted cells in 14 ticks and misses beyond reach', () => {
  const png = readFileSync('public/assets/animations/lorena/light-punch-v2.png');
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.deepEqual([move.startup, move.active, move.recovery], [4, 3, 7]);
  assert.equal(meta.frameCount, 5);
  const frames = [0, 0, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4];
  for (let i = 0; i < meta.frameCount; i++) {
    assert.equal(frameTicks(meta, i), frames.filter(frame => frame === i).length);
  }
  // Damian's hurtbox extends 41 units toward the 90.09-unit jab.
  for (const facing of [1, -1] as const) {
    const { state, lorena, opponent } = setup(facing, 132);
    const hp = opponent.health;
    for (const [tick, frame] of frames.entries()) {
      stepMatch(state, tick === 0 ? jab : empty, empty);
      assert.equal(lorena.animId, 'attack1L');
      assert.equal(lorena.animFrame, frame);
      assert.equal(lorena.stateFrame, tick);
    }
    stepMatch(state, empty, empty);
    assert.equal(lorena.animId, 'idle');
    assert.equal(opponent.health, hp);
  }
});

test('Lorena can hit on each active tick with the spark on her palm, held through hitstop', () => {
  for (const facing of [1, -1] as const) {
    for (const tick of [4, 5, 6]) {
      const { state, lorena, opponent } = setup(facing, tick === 4 ? 80 : 131);
      const hp = opponent.health;
      // Invulnerability counts down before collision detection.
      if (tick > move.startup) opponent.invulnFrames = tick + 1;
      for (let t = 0; t <= tick; t++) {
        assert.equal(opponent.health, hp);
        stepMatch(state, t === 0 ? jab : empty, empty);
      }
      assert.equal(hp - opponent.health, move.damage);
      assert.equal(lorena.animFrame, 2);
      assert.equal(state.hitstopFrames, move.hitstop);
      const box = getWorldBox(lorena, move.hitbox);
      const spark = state.hitsparks.find(p => p.kind === 'flare');
      assert.ok(spark);
      // Map the spark into the measured palm area in cell 2 of the 2x artwork.
      const scale = CHARACTERS.lorena.spriteScale;
      const x = SPRITE_BAKE_SCALE * (meta.footPivotX + (spark.x - lorena.x) * facing / scale);
      const y = SPRITE_BAKE_SCALE * (meta.footPivotY + (spark.y - lorena.y) / scale);
      assert.ok(x >= 306 && x <= 347 && y >= 114 && y <= 133);
      const top = SPRITE_BAKE_SCALE * (meta.footPivotY + (box.top - lorena.y) / scale);
      const bottom = SPRITE_BAKE_SCALE * (meta.footPivotY + (box.bottom - lorena.y) / scale);
      assert.ok(top >= 104 && top <= 114 && bottom >= 133 && bottom <= 144);
      for (let i = 0; i < move.hitstop; i++) {
        stepMatch(state, empty, empty);
        assert.equal(lorena.stateFrame, tick);
        assert.equal(lorena.animFrame, 2);
      }
    }
  }
});
