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

test('Lorena attack1M sprite metadata uses 3 wide painted frames', () => {
  const meta = animationFor('lorena', 'attack1M');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.frameWidth, 224);
  assert.equal(meta.frameHeight, 200);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 184);
});

test('Lorena standing M. Punch syncs frames 0/1/2 to startup/active/recovery in both facings', () => {
  const move = CHARACTERS.lorena.moves.a1M;
  const totalTicks = move.startup + move.active + move.recovery;
  assert.equal(move.startup, 6);
  assert.equal(move.active, 4);
  assert.equal(move.recovery, 12);

  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 320);
    const empty = createEmptyInput();
    stepMatch(state, empty, empty);

    const counts = [0, 0, 0];
    for (let t = 0; t < totalTicks; t++) {
      stepMatch(state, t === 0 ? { ...empty, a1M: true } : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'attack1M');
      const expectedFrame: number =
        lorena.stateFrame < move.startup
          ? 0
          : lorena.stateFrame < move.startup + move.active
            ? 1
            : 2;
      assert.equal(lorena.animFrame, expectedFrame);
      counts[lorena.animFrame]++;
    }
    assert.deepEqual(counts, [move.startup, move.active, move.recovery]);

    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'IDLE');
    assert.equal(lorena.animId, 'idle');
  }
});

test('Lorena standing M. Punch connects on active frame 1 at mid and tip poke range in both facings', () => {
  const move = CHARACTERS.lorena.moves.a1M;
  const totalTicks = move.startup + move.active + move.recovery;

  for (const facing of [1, -1] as const) {
    for (const distance of [110, 155]) {
      const { state, lorena, opp } = makeFightingFixture(facing, distance);
      const startHp = opp.health;
      const empty = createEmptyInput();
      let hitFrame = -1;

      for (let t = 0; t < totalTicks + 2; t++) {
        stepMatch(state, t === 0 ? { ...empty, a1M: true } : empty, empty);
        if (opp.health < startHp) {
          hitFrame = lorena.animFrame;
          break;
        }
      }
      assert.equal(startHp - opp.health, move.damage);
      assert.equal(hitFrame, 1);
    }
  }
});
