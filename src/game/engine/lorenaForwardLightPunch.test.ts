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

test('Lorena forwardAttack1L sprite metadata uses 3 standard 192x200 frames', () => {
  const meta = animationFor('lorena', 'forwardAttack1L');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.frameWidth, 192);
  assert.equal(meta.frameHeight, 200);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 184);
});

test('Forward + J triggers forwardAttack1L while neutral J and Back + J keep attack1L', () => {
  const move = CHARACTERS.lorena.moves.a1L;
  const totalTicks = move.startup + move.active + move.recovery;
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    const fwdInput = facing === 1 ? { ...empty, right: true, a1L: true } : { ...empty, left: true, a1L: true };
    const backInput = facing === 1 ? { ...empty, left: true, a1L: true } : { ...empty, right: true, a1L: true };

    // Forward + J -> forwardAttack1L with exact startup/active/recovery frame counts
    const f1 = makeFightingFixture(facing, 280);
    stepMatch(f1.state, empty, empty);
    const counts = [0, 0, 0];
    for (let t = 0; t < totalTicks; t++) {
      stepMatch(f1.state, t === 0 ? fwdInput : empty, empty);
      assert.equal(f1.lorena.state, 'ATTACK');
      assert.equal(f1.lorena.animId, 'forwardAttack1L');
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

    // Neutral J -> attack1L
    const f2 = makeFightingFixture(facing, 280);
    stepMatch(f2.state, empty, empty);
    stepMatch(f2.state, { ...empty, a1L: true }, empty);
    assert.equal(f2.lorena.animId, 'attack1L');

    // Back + J -> attack1L
    const f3 = makeFightingFixture(facing, 280);
    stepMatch(f3.state, empty, empty);
    stepMatch(f3.state, backInput, empty);
    assert.equal(f3.lorena.animId, 'attack1L');
  }
});

test('Forward L. Punch hits on active frame 1 at close range and cancels into M. Punch', () => {
  const move = CHARACTERS.lorena.moves.a1L;
  const totalTicks = move.startup + move.active + move.recovery;
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 80);
    const startHp = opp.health;
    const fwdPress = facing === 1 ? { ...empty, right: true, a1L: true } : { ...empty, left: true, a1L: true };
    let hitFrame = -1;

    for (let t = 0; t < totalTicks + 2; t++) {
      stepMatch(state, t === 0 ? fwdPress : empty, empty);
      if (opp.health < startHp) {
        hitFrame = lorena.animFrame;
        break;
      }
    }
    assert.equal(startHp - opp.health, move.damage);
    assert.equal(hitFrame, 1);

    // Cancel into standing M. Punch after hitstop clears
    let canceledToMedium = false;
    for (let t = 0; t < 8; t++) {
      stepMatch(state, t === 0 ? { ...empty, a1M: true } : empty, empty);
      if (lorena.animId === 'attack1M') {
        canceledToMedium = true;
        break;
      }
    }
    assert.equal(canceledToMedium, true);
  }
});
