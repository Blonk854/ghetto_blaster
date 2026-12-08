import test from 'node:test';
import assert from 'node:assert/strict';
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

test('Lorena forwardAttack2M (5 frames) and forwardAttack2H (6 frames) use 224x216 painted cells', () => {
  const fk = animationFor('lorena', 'forwardAttack2M');
  assert.equal(fk.frameCount, 5);
  assert.equal(fk.frameWidth, 224);
  assert.equal(fk.frameHeight, 216);
  assert.equal(fk.footPivotX, 96);
  assert.equal(fk.footPivotY, 200);

  const nb = animationFor('lorena', 'forwardAttack2H');
  assert.equal(nb.frameCount, 6);
  assert.equal(nb.frameWidth, 224);
  assert.equal(nb.frameHeight, 216);
  assert.equal(nb.footPivotX, 96);
  assert.equal(nb.footPivotY, 200);
});

test('Forward + M. Kick triggers Flip Kick (forwardAttack2M) [4,4,4,6,12] while neutral/Back keeps attack2M', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const fwdInput = facing === 1 ? { ...empty, right: true, a2M: true } : { ...empty, left: true, a2M: true };
    const backInput = facing === 1 ? { ...empty, left: true, a2M: true } : { ...empty, right: true, a2M: true };

    const { state, lorena } = makeFightingFixture(facing, 340);
    stepMatch(state, empty, empty);
    const counts = [0, 0, 0, 0, 0];
    for (let t = 0; t < 30; t++) {
      stepMatch(state, t === 0 ? fwdInput : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'forwardAttack2M');
      counts[lorena.animFrame]++;
    }
    assert.deepEqual(counts, [4, 4, 4, 6, 12]);
    assert.ok((lorena.x - 500) * facing > 45, 'Flip Kick advances forward');

    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'IDLE');

    const neutral = makeFightingFixture(facing, 340);
    stepMatch(neutral.state, empty, empty);
    stepMatch(neutral.state, { ...empty, a2M: true }, empty);
    assert.equal(neutral.lorena.animId, 'attack2M');

    const back = makeFightingFixture(facing, 340);
    stepMatch(back.state, empty, empty);
    stepMatch(back.state, backInput, empty);
    assert.equal(back.lorena.animId, 'attack2M');
  }
});

test('Forward + H. Kick triggers Neck Breaker Kick (forwardAttack2H) [4,3,3,3,6,16] while neutral/Back keeps attack2H', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const fwdInput = facing === 1 ? { ...empty, right: true, a2H: true } : { ...empty, left: true, a2H: true };
    const backInput = facing === 1 ? { ...empty, left: true, a2H: true } : { ...empty, right: true, a2H: true };

    const { state, lorena } = makeFightingFixture(facing, 380);
    stepMatch(state, empty, empty);
    const counts = [0, 0, 0, 0, 0, 0];
    for (let t = 0; t < 35; t++) {
      stepMatch(state, t === 0 ? fwdInput : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'forwardAttack2H');
      counts[lorena.animFrame]++;
    }
    assert.deepEqual(counts, [4, 3, 3, 3, 6, 16]);
    assert.ok((lorena.x - 500) * facing > 60, 'Neck Breaker Kick closes significant distance');

    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'IDLE');

    const neutral = makeFightingFixture(facing, 340);
    stepMatch(neutral.state, empty, empty);
    stepMatch(neutral.state, { ...empty, a2H: true }, empty);
    assert.equal(neutral.lorena.animId, 'attack2H');

    const back = makeFightingFixture(facing, 340);
    stepMatch(back.state, empty, empty);
    stepMatch(back.state, backInput, empty);
    assert.equal(back.lorena.animId, 'attack2H');
  }
});

test('Flip Kick hits overhead against crouch guard on frame 3 and Neck Breaker hits knockdown on frame 4', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    // Flip Kick overhead beats crouch block
    const fkFix = makeFightingFixture(facing, 155);
    const oppGuard = facing === 1 ? { ...empty, down: true, right: true } : { ...empty, down: true, left: true };
    const fkPress = facing === 1 ? { ...empty, right: true, a2M: true } : { ...empty, left: true, a2M: true };
    const startHpFk = fkFix.opp.health;
    let fkHitFrame = -1;
    for (let t = 0; t < 30; t++) {
      stepMatch(fkFix.state, t === 0 ? fkPress : empty, oppGuard);
      if (fkFix.opp.health < startHpFk && fkHitFrame < 0) {
        fkHitFrame = fkFix.lorena.animFrame;
        break;
      }
    }
    assert.equal(startHpFk - fkFix.opp.health, 80);
    assert.equal(fkHitFrame, 3);
    assert.equal(fkFix.opp.state, 'HITSTUN');

    // Neck Breaker Kick connects at midrange and triggers knockdown
    const nbFix = makeFightingFixture(facing, 190);
    const nbPress = facing === 1 ? { ...empty, right: true, a2H: true } : { ...empty, left: true, a2H: true };
    const startHpNb = nbFix.opp.health;
    let nbHitFrame = -1;
    for (let t = 0; t < 35; t++) {
      stepMatch(nbFix.state, t === 0 ? nbPress : empty, empty);
      if (nbFix.opp.health < startHpNb && nbHitFrame < 0) {
        nbHitFrame = nbFix.lorena.animFrame;
        break;
      }
    }
    assert.equal(startHpNb - nbFix.opp.health, 112);
    assert.equal(nbHitFrame, 4);
    assert.equal(nbFix.opp.state, 'KNOCKDOWN');
  }
});

test('Lorena chains Standing L. Kick into Flip Kick and Standing M. Kick into Neck Breaker Kick', () => {
  const empty = createEmptyInput();
  const { state, lorena, opp } = makeFightingFixture(1, 95);
  const startHp = opp.health;
  for (let t = 0; t < 10; t++) {
    stepMatch(state, t === 0 ? { ...empty, a2L: true } : empty, empty);
    if (opp.health < startHp) break;
  }
  let canceledToFlip = false;
  for (let t = 0; t < 10; t++) {
    stepMatch(state, t === 0 ? { ...empty, right: true, a2M: true } : { ...empty, right: true }, empty);
    if (lorena.animId === 'forwardAttack2M') {
      canceledToFlip = true;
      break;
    }
  }
  assert.equal(canceledToFlip, true);

  const f2 = makeFightingFixture(1, 95);
  const hp2 = f2.opp.health;
  for (let t = 0; t < 14; t++) {
    stepMatch(f2.state, t === 0 ? { ...empty, a2M: true } : empty, empty);
    if (f2.opp.health < hp2) break;
  }
  let canceledToNeckBreaker = false;
  for (let t = 0; t < 10; t++) {
    stepMatch(f2.state, t === 0 ? { ...empty, right: true, a2H: true } : { ...empty, right: true }, empty);
    if (f2.lorena.animId === 'forwardAttack2H') {
      canceledToNeckBreaker = true;
      break;
    }
  }
  assert.equal(canceledToNeckBreaker, true);
});
