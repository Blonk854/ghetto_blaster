import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createMatchState, stepMatch } from './simulation';
import { createEmptyInput } from './inputs';

function makeFightingFixture(facing: 1 | -1, distance: number) {
  const state = createMatchState('lorena', 'damian', 'medium');
  state.phase = 'FIGHTING';
  state.fighters.forEach((f) => {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  });
  const [lorena, opp] = state.fighters;
  lorena.x = 500;
  opp.x = lorena.x + facing * distance;
  return { state, lorena, opp };
}

const holds = [1, 2, 2, 2, 2, 1, 1, 5, 2, 3, 2, 3, 2, 2, 3, 3];
const frames = holds.flatMap((ticks, frame) => Array<number>(ticks).fill(frame));
const strike = 7;

test('Lorena standing heavy kick sheet matches its frame dimensions and timing', () => {
  const png = readFileSync('public/assets/animations/lorena/heavy-kick-v3.png');
  const meta = animationFor('lorena', 'attack2H');
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(meta.frameCount, holds.length);
  assert.deepEqual(meta.frameDurations, holds);
  assert.equal(meta.frameWidth, 224);
  assert.equal(meta.frameHeight, 216);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 200);
});

test('Lorena standing H. Kick turns, strikes on ticks 12–16 and steps down into guard in both facings', () => {
  const move = CHARACTERS.lorena.moves.a2H;
  const totalTicks = move.startup + move.active + move.recovery;
  assert.equal(move.startup, 11);
  assert.equal(move.active, 5);
  assert.equal(move.recovery, 20);
  assert.equal(move.hitLevel, 'mid');
  assert.equal(move.knockdown, false);

  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 340);
    const empty = createEmptyInput();
    stepMatch(state, empty, empty);

    assert.equal(frames.length, totalTicks);
    for (let t = 0; t < totalTicks; t++) {
      stepMatch(state, t === 0 ? { ...empty, a2H: true } : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'attack2H');
      assert.equal(lorena.stateFrame, t);
      assert.equal(lorena.animFrame, frames[t]);
      assert.equal(lorena.animFrame === strike, t >= move.startup && t < move.startup + move.active);
    }

    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'IDLE');
    assert.equal(lorena.animId, 'idle');
  }
});

test('Standing heavy kick connects on any active tick and holds through hitstop without knockdown', () => {
  const move = CHARACTERS.lorena.moves.a2H;
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    for (const distance of [100, 136, 150]) {
      for (let tick = move.startup; tick < move.startup + move.active; tick++) {
        const { state, lorena, opp } = makeFightingFixture(facing, distance);
        const hp = opp.health;
        opp.invulnFrames = tick + 1;
        for (let t = 0; t <= tick; t++) {
          assert.equal(opp.health, hp);
          stepMatch(state, t === 0 ? { ...empty, a2H: true } : empty, empty);
        }
        assert.equal(hp - opp.health, move.damage);
        assert.notEqual(opp.state, 'KNOCKDOWN');
        assert.equal(lorena.animFrame, strike);
        assert.equal(state.hitstopFrames, move.hitstop);
        for (let i = 0; i < move.hitstop; i++) {
          stepMatch(state, empty, empty);
          assert.equal(lorena.stateFrame, tick);
          assert.equal(lorena.animFrame, strike);
        }
      }
    }
  }
});

test('Back + O recovers from a blocked standing kick in both directions', () => {
  const empty = createEmptyInput();
  const move = CHARACTERS.lorena.moves.a2H;
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 88);
    stepMatch(state, empty, empty);
    const hp = opp.health;
    const block = { ...empty, right: facing === 1, left: facing === -1 };
    const kick = { ...empty, left: facing === 1, right: facing === -1, a2H: true };
    for (const [tick, frame] of frames.entries()) {
      stepMatch(state, tick === 0 ? kick : empty, block);
      assert.equal(lorena.animId, 'attack2H');
      assert.equal(lorena.animFrame, frame);
      if (tick === move.startup) {
        assert.equal(opp.state, 'BLOCK_STAND');
        const freeze = state.hitstopFrames;
        assert.ok(freeze > 0);
        for (let i = 0; i < freeze; i++) {
          stepMatch(state, empty, block);
          assert.equal(lorena.animFrame, strike);
        }
      }
    }
    stepMatch(state, empty, empty);
    assert.equal(lorena.animId, 'idle');
    assert.equal(hp - opp.health, move.chipDamage);
  }
});

test('Standing heavy kick places the spark on the painted shin or heel without extending reach', () => {
  const empty = createEmptyInput();
  const meta = animationFor('lorena', 'attack2H');
  const scale = SPRITE_BAKE_SCALE / CHARACTERS.lorena.spriteScale;
  for (const facing of [1, -1] as const) {
    // Damian's hurtbox extends 41 units toward the 109.98-unit kick.
    for (const distance of [80, 136, 150, 151]) {
      const { state, lorena, opp } = makeFightingFixture(facing, distance);
      const hp = opp.health;
      for (let t = 0; t <= 11; t++) {
        stepMatch(state, t === 0 ? { ...empty, a2H: true } : empty, empty);
      }
      const spark = state.hitsparks.find(p => p.kind === 'flare');
      if (distance === 151) {
        assert.equal(opp.health, hp);
        assert.equal(spark, undefined);
        continue;
      }
      assert.equal(hp - opp.health, 108);
      assert.ok(spark);
      const x = meta.footPivotX * SPRITE_BAKE_SCALE + (spark.x - lorena.x) * facing * scale;
      const y = meta.footPivotY * SPRITE_BAKE_SCALE + (spark.y - lorena.y) * scale;
      if (distance === 80) {
        assert.ok(x >= 310 && x <= 318 && y >= 124 && y <= 145);
      } else {
        assert.ok(x >= 350 && x <= 367 && y >= 96 && y <= 128);
      }
    }
  }
});
