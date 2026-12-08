import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS } from '../characters';
import { animationFor } from '../sprites/spriteMetadata';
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

test('Lorena attack2L and attack2M sprite metadata use 5 symmetric painted frames', () => {
  for (const animId of ['attack2L', 'attack2M'] as const) {
    const meta = animationFor('lorena', animId);
    assert.equal(meta.frameCount, 5);
    assert.equal(meta.frameWidth, 224);
    assert.equal(meta.frameHeight, 216);
    assert.equal(meta.footPivotX, 96);
    assert.equal(meta.footPivotY, 200);
  }
});

test('Lorena standing L. Kick syncs 5 frames symmetrically [2, 2, 4, 4, 4] in both facings', () => {
  const move = CHARACTERS.lorena.moves.a2L;
  const totalTicks = move.startup + move.active + move.recovery;
  assert.equal(move.startup, 4);
  assert.equal(move.active, 4);
  assert.equal(move.recovery, 8);
  assert.equal(move.hitLevel, 'mid');

  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 320);
    const empty = createEmptyInput();
    stepMatch(state, empty, empty);

    const counts = [0, 0, 0, 0, 0];
    for (let t = 0; t < totalTicks; t++) {
      stepMatch(state, t === 0 ? { ...empty, a2L: true } : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'attack2L');
      const sf = lorena.stateFrame;
      const expected: number =
        sf < move.startup / 2
          ? 0
          : sf < move.startup
            ? 1
            : sf < move.startup + move.active
              ? 2
              : sf - (move.startup + move.active) < move.recovery / 2
                ? 3
                : 4;
      assert.equal(lorena.animFrame, expected);
      counts[lorena.animFrame]++;
    }
    assert.deepEqual(counts, [2, 2, 4, 4, 4]);

    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'IDLE');
    assert.equal(lorena.animId, 'idle');
  }
});

test('Lorena standing M. Kick syncs 5 frames symmetrically [4, 3, 4, 7, 6] in both facings', () => {
  const move = CHARACTERS.lorena.moves.a2M;
  const totalTicks = move.startup + move.active + move.recovery;
  assert.equal(move.startup, 7);
  assert.equal(move.active, 4);
  assert.equal(move.recovery, 13);

  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 320);
    const empty = createEmptyInput();
    stepMatch(state, empty, empty);

    const counts = [0, 0, 0, 0, 0];
    for (let t = 0; t < totalTicks; t++) {
      stepMatch(state, t === 0 ? { ...empty, a2M: true } : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'attack2M');
      const sf = lorena.stateFrame;
      const expected: number =
        sf < move.startup / 2
          ? 0
          : sf < move.startup
            ? 1
            : sf < move.startup + move.active
              ? 2
              : sf - (move.startup + move.active) < move.recovery / 2
                ? 3
                : 4;
      assert.equal(lorena.animFrame, expected);
      counts[lorena.animFrame]++;
    }
    assert.deepEqual(counts, [4, 3, 4, 7, 6]);

    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'IDLE');
    assert.equal(lorena.animId, 'idle');
  }
});

test('Lorena standing L. Kick and M. Kick connect on active frame 2 at mid and tip poke range in both facings', () => {
  for (const spec of [
    { button: 'a2L' as const, anim: 'attack2L' as const, distances: [100, 128] },
    { button: 'a2M' as const, anim: 'attack2M' as const, distances: [95, 120] },
  ]) {
    const move = CHARACTERS.lorena.moves[spec.button];
    const totalTicks = move.startup + move.active + move.recovery;

    for (const facing of [1, -1] as const) {
      for (const distance of spec.distances) {
        const { state, lorena, opp } = makeFightingFixture(facing, distance);
        const startHp = opp.health;
        const empty = createEmptyInput();
        let hitFrame = -1;

        for (let t = 0; t < totalTicks + 2; t++) {
          stepMatch(state, t === 0 ? { ...empty, [spec.button]: true } : empty, empty);
          if (opp.health < startHp && hitFrame < 0) {
            hitFrame = lorena.animFrame;
            break;
          }
        }
        assert.equal(lorena.animId, spec.anim);
        assert.equal(startHp - opp.health, move.damage);
        assert.equal(hitFrame, 2);
      }
    }
  }
});

test('Lorena standing L. Kick chains into M. Kick and M. Kick chains into H. Kick on hit', () => {
  const { state, lorena, opp } = makeFightingFixture(1, 95);
  const startHp = opp.health;
  const empty = createEmptyInput();
  const a2L = CHARACTERS.lorena.moves.a2L;
  const a2M = CHARACTERS.lorena.moves.a2M;

  for (let t = 0; t < 12; t++) {
    stepMatch(state, t === 0 ? { ...empty, a2L: true } : empty, empty);
    if (opp.health < startHp) break;
  }
  assert.equal(lorena.moveHasHit, true);

  let canceledToM = false;
  for (let t = 0; t < 10; t++) {
    stepMatch(state, t === 0 ? { ...empty, a2M: true } : empty, empty);
    if (lorena.animId === 'attack2M') {
      canceledToM = true;
      break;
    }
  }
  assert.equal(canceledToM, true);

  const hpBeforeM = opp.health;
  for (let t = 0; t < a2M.startup + a2M.active + 6; t++) {
    stepMatch(state, empty, empty);
    if (opp.health < hpBeforeM) break;
  }
  assert.equal(lorena.moveHasHit, true);
  assert.equal(startHp - opp.health, a2L.damage + a2M.damage);

  let canceledToH = false;
  for (let t = 0; t < 10; t++) {
    stepMatch(state, t === 0 ? { ...empty, a2H: true } : empty, empty);
    if (lorena.animId === 'attack2H') {
      canceledToH = true;
      break;
    }
  }
  assert.equal(canceledToH, true);
});
