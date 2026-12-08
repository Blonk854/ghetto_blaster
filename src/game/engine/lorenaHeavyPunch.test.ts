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

test('Lorena attack1H sprite metadata uses 3 wide 224x200 painted frames', () => {
  const meta = animationFor('lorena', 'attack1H');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.frameWidth, 224);
  assert.equal(meta.frameHeight, 200);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 184);
});

test('Neutral L and Back + L trigger attack1H synced to startup/active/recovery in both facings', () => {
  const move = CHARACTERS.lorena.moves.a1H;
  const totalTicks = move.startup + move.active + move.recovery;
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    const backInput = facing === 1 ? { ...empty, left: true, a1H: true } : { ...empty, right: true, a1H: true };
    const fwdInput = facing === 1 ? { ...empty, right: true, a1H: true } : { ...empty, left: true, a1H: true };

    for (const press of [{ ...empty, a1H: true }, backInput]) {
      const { state, lorena } = makeFightingFixture(facing, 340);
      stepMatch(state, empty, empty);
      const counts = [0, 0, 0];
      for (let t = 0; t < totalTicks; t++) {
        stepMatch(state, t === 0 ? press : empty, empty);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'attack1H');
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

    // Forward + L continues to select forwardAttack1H
    const fwd = makeFightingFixture(facing, 340);
    stepMatch(fwd.state, empty, empty);
    stepMatch(fwd.state, fwdInput, empty);
    assert.equal(fwd.lorena.animId, 'forwardAttack1H');
  }
});

test('Standing H. Punch connects on active frame 1 at mid and tip fist range in both facings', () => {
  const move = CHARACTERS.lorena.moves.a1H;
  const totalTicks = move.startup + move.active + move.recovery;
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    for (const distance of [88, 128]) {
      const { state, lorena, opp } = makeFightingFixture(facing, distance);
      const startHp = opp.health;
      let hitFrame = -1;

      for (let t = 0; t < totalTicks + 2; t++) {
        stepMatch(state, t === 0 ? { ...empty, a1H: true } : empty, empty);
        if (opp.health < startHp) {
          hitFrame = lorena.animFrame;
          break;
        }
      }
      assert.equal(startHp - opp.health, move.damage, `distance=${distance} facing=${facing}`);
      assert.equal(hitFrame, 1, `distance=${distance} facing=${facing}`);
    }
  }
});

test('Standing M. Punch chain-cancels into neutral Standing H. Punch on hit', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 92);
    const startHp = opp.health;
    for (let t = 0; t < 16; t++) {
      stepMatch(state, t === 0 ? { ...empty, a1M: true } : empty, empty);
      if (opp.health < startHp) break;
    }
    assert.ok(opp.health < startHp, 'attack1M should hit before chain cancel');

    let canceledToHeavy = false;
    for (let t = 0; t < 10; t++) {
      stepMatch(state, t === 0 ? { ...empty, a1H: true } : empty, empty);
      if (lorena.animId === 'attack1H') {
        canceledToHeavy = true;
        break;
      }
    }
    assert.equal(canceledToHeavy, true, `facing=${facing} should chain-cancel into attack1H`);
  }
});
