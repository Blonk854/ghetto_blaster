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

test('Lorena forwardAttack1H sprite metadata uses 3 standard 192x200 frames', () => {
  const meta = animationFor('lorena', 'forwardAttack1H');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.frameWidth, 192);
  assert.equal(meta.frameHeight, 200);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 184);
});

test('Forward + L triggers forwardAttack1H while neutral L and Back + L keep attack1H', () => {
  const move = CHARACTERS.lorena.moves.a1H;
  const totalTicks = move.startup + move.active + move.recovery;
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    const fwdInput = facing === 1 ? { ...empty, right: true, a1H: true } : { ...empty, left: true, a1H: true };
    const backInput = facing === 1 ? { ...empty, left: true, a1H: true } : { ...empty, right: true, a1H: true };

    // Forward + L -> forwardAttack1H with exact startup/active/recovery frame counts
    const f1 = makeFightingFixture(facing, 320);
    stepMatch(f1.state, empty, empty);
    const counts = [0, 0, 0];
    for (let t = 0; t < totalTicks; t++) {
      stepMatch(f1.state, t === 0 ? fwdInput : empty, empty);
      assert.equal(f1.lorena.state, 'ATTACK');
      assert.equal(f1.lorena.animId, 'forwardAttack1H');
      const expectedFrame: number =
        f1.lorena.stateFrame < move.startup
          ? 0
          : f1.lorena.stateFrame < move.startup + move.active
            ? 1
            : 2;
      assert.equal(f1.lorena.animFrame, expectedFrame);
      counts[f1.lorena.animFrame]++;
    }
    assert.deepEqual(counts, [move.startup, move.active, move.recovery]);
    stepMatch(f1.state, empty, empty);
    assert.equal(f1.lorena.state, 'IDLE');
    assert.equal(f1.lorena.animId, 'idle');

    // Neutral L -> attack1H
    const f2 = makeFightingFixture(facing, 320);
    stepMatch(f2.state, empty, empty);
    stepMatch(f2.state, { ...empty, a1H: true }, empty);
    assert.equal(f2.lorena.animId, 'attack1H');

    // Back + L -> attack1H
    const f3 = makeFightingFixture(facing, 320);
    stepMatch(f3.state, empty, empty);
    stepMatch(f3.state, backInput, empty);
    assert.equal(f3.lorena.animId, 'attack1H');
  }
});

test('Forward H. Punch connects on active frame 1 at double-palm range in both directions', () => {
  const move = CHARACTERS.lorena.moves.a1H;
  const totalTicks = move.startup + move.active + move.recovery;
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    for (const distance of [78, 108]) {
      const { state, lorena, opp } = makeFightingFixture(facing, distance);
      const startHp = opp.health;
      const fwdPress = facing === 1 ? { ...empty, right: true, a1H: true } : { ...empty, left: true, a1H: true };
      let hitFrame = -1;

      for (let t = 0; t < totalTicks + 2; t++) {
        stepMatch(state, t === 0 ? fwdPress : empty, empty);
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

test('Standing M. Punch chain-cancels into Forward H. Punch on hit', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 86);
    const startHp = opp.health;
    for (let t = 0; t < 16; t++) {
      stepMatch(state, t === 0 ? { ...empty, a1M: true } : empty, empty);
      if (opp.health < startHp) break;
    }
    assert.ok(opp.health < startHp, 'attack1M should hit before chain cancel');

    const fwdHold = facing === 1 ? { ...empty, right: true } : { ...empty, left: true };
    const fwdHeavy = { ...fwdHold, a1H: true };
    let canceledToFwdHeavy = false;
    for (let t = 0; t < 10; t++) {
      stepMatch(state, t === 0 ? fwdHeavy : fwdHold, empty);
      if (lorena.animId === 'forwardAttack1H') {
        canceledToFwdHeavy = true;
        break;
      }
    }
    assert.equal(canceledToFwdHeavy, true, `facing=${facing} should chain-cancel into forwardAttack1H`);
  }
});
