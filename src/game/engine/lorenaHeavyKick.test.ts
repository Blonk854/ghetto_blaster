import test from 'node:test';
import assert from 'node:assert/strict';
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

test('Lorena attack2H sprite metadata uses 4 painted 224x216 frames', () => {
  const meta = animationFor('lorena', 'attack2H');
  assert.equal(meta.frameCount, 4);
  assert.equal(meta.frameWidth, 224);
  assert.equal(meta.frameHeight, 216);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 200);
});

test('Lorena standing H. Kick syncs 4 frames [11, 5, 10, 10] across startup/active/recovery in both facings', () => {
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

    const counts = [0, 0, 0, 0];
    for (let t = 0; t < totalTicks; t++) {
      stepMatch(state, t === 0 ? { ...empty, a2H: true } : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'attack2H');
      const sf = lorena.stateFrame;
      const expected: number =
        sf < move.startup
          ? 0
          : sf < move.startup + move.active
            ? 1
            : sf - (move.startup + move.active) < move.recovery / 2
              ? 2
              : 3;
      assert.equal(lorena.animFrame, expected);
      counts[lorena.animFrame]++;
    }
    assert.deepEqual(counts, [11, 5, 10, 10]);

    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'IDLE');
    assert.equal(lorena.animId, 'idle');
  }
});

test('Lorena standing H. Kick connects on active frame 1 at mid and tip poke range in both facings without knockdown', () => {
  const move = CHARACTERS.lorena.moves.a2H;
  const totalTicks = move.startup + move.active + move.recovery;

  for (const facing of [1, -1] as const) {
    for (const distance of [100, 136]) {
      const { state, lorena, opp } = makeFightingFixture(facing, distance);
      const startHp = opp.health;
      const empty = createEmptyInput();
      let hitFrame = -1;

      for (let t = 0; t < totalTicks + 2; t++) {
        stepMatch(state, t === 0 ? { ...empty, a2H: true } : empty, empty);
        if (opp.health < startHp && hitFrame < 0) {
          hitFrame = lorena.animFrame;
          break;
        }
      }
      assert.equal(lorena.animId, 'attack2H');
      assert.equal(startHp - opp.health, move.damage);
      assert.equal(hitFrame, 1);
      assert.notEqual(opp.state, 'KNOCKDOWN');
    }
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
