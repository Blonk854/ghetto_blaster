import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS } from '../characters';
import { animationFor } from '../sprites/spriteMetadata';
import { getFighterHurtbox } from './combatHelpers';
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

test('Lorena crouch attack sprite metadata all use 3 painted 224x200 frames', () => {
  for (const animId of ['crouchAttack1', 'crouchAttack2L', 'crouchAttack2M', 'crouchAttack2'] as const) {
    const meta = animationFor('lorena', animId);
    assert.equal(meta.frameCount, 3);
    assert.equal(meta.frameWidth, 224);
    assert.equal(meta.frameHeight, 200);
    assert.equal(meta.footPivotX, 96);
    assert.equal(meta.footPivotY, 184);
  }
});

test('Lorena Crouch Punch (S + J/K/L) syncs [4, 4, 8] and keeps crouching hurtbox in both facings', () => {
  const move = CHARACTERS.lorena.moves.crouchA1;
  const totalTicks = move.startup + move.active + move.recovery;
  assert.equal(move.startup, 4);
  assert.equal(move.active, 4);
  assert.equal(move.recovery, 8);
  assert.equal(move.hitLevel, 'mid');
  const crouchHeight = Math.round(CHARACTERS.lorena.pushHeight * 0.68);

  for (const facing of [1, -1] as const) {
    for (const button of ['a1L', 'a1M', 'a1H'] as const) {
      const { state, lorena } = makeFightingFixture(facing, 320);
      const empty = createEmptyInput();
      stepMatch(state, { ...empty, down: true }, empty);

      const counts = [0, 0, 0];
      for (let t = 0; t < totalTicks; t++) {
        stepMatch(state, t === 0 ? { ...empty, down: true, [button]: true } : { ...empty, down: true }, empty);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'crouchAttack1');
        const hb = getFighterHurtbox(lorena);
        assert.equal(hb.bottom - hb.top, crouchHeight);
        const sf = lorena.stateFrame;
        const expected: number = sf < move.startup ? 0 : sf < move.startup + move.active ? 1 : 2;
        assert.equal(lorena.animFrame, expected);
        counts[lorena.animFrame]++;
      }
      assert.deepEqual(counts, [4, 4, 8]);

      stepMatch(state, { ...empty, down: true }, empty);
      assert.equal(lorena.state, 'CROUCH');
      assert.equal(lorena.animId, 'crouchIdle');
    }
  }
});

test('Lorena Crouch Kicks L/M/H sync [4,4,8], [6,4,12], and [7,5,18] with crouching hurtbox in both facings', () => {
  const crouchHeight = Math.round(CHARACTERS.lorena.pushHeight * 0.68);
  const empty = createEmptyInput();
  const specs = [
    { button: 'a2L' as const, anim: 'crouchAttack2L' as const, durations: [4, 4, 8] },
    { button: 'a2M' as const, anim: 'crouchAttack2M' as const, durations: [6, 4, 12] },
    { button: 'a2H' as const, anim: 'crouchAttack2' as const, durations: [7, 5, 18] },
  ];

  for (const facing of [1, -1] as const) {
    for (const spec of specs) {
      const total = spec.durations[0] + spec.durations[1] + spec.durations[2];
      const { state, lorena } = makeFightingFixture(facing, 340);
      stepMatch(state, { ...empty, down: true }, empty);

      const counts = [0, 0, 0];
      for (let t = 0; t < total; t++) {
        stepMatch(
          state,
          t === 0 ? { ...empty, down: true, [spec.button]: true } : { ...empty, down: true },
          empty
        );
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, spec.anim);
        const hb = getFighterHurtbox(lorena);
        assert.equal(hb.bottom - hb.top, crouchHeight);
        const sf = lorena.stateFrame;
        const expected: number =
          sf < spec.durations[0] ? 0 : sf < spec.durations[0] + spec.durations[1] ? 1 : 2;
        assert.equal(lorena.animFrame, expected);
        counts[lorena.animFrame]++;
      }
      assert.deepEqual(counts, spec.durations);

      stepMatch(state, { ...empty, down: true }, empty);
      assert.equal(lorena.state, 'CROUCH');
      assert.equal(lorena.animId, 'crouchIdle');
    }
  }
});

test('Lorena Crouch Kicks L/M/H all hit low beating stand block while blocked by crouch guard, and H triggers knockdown', () => {
  const empty = createEmptyInput();
  const kickSpecs = [
    { button: 'a2L' as const, damage: 42, knockdown: false, distance: 112 },
    { button: 'a2M' as const, damage: 68, knockdown: false, distance: 124 },
    { button: 'a2H' as const, damage: CHARACTERS.lorena.moves.crouchA2.damage, knockdown: true, distance: 128 },
  ];

  for (const facing of [1, -1] as const) {
    for (const spec of kickSpecs) {
      // Hits low through standing guard
      const standFix = makeFightingFixture(facing, spec.distance);
      const standGuard = facing === 1 ? { ...empty, right: true } : { ...empty, left: true };
      const startHp = standFix.opp.health;
      let hitFrame = -1;
      for (let t = 0; t < 30; t++) {
        stepMatch(
          standFix.state,
          t === 0 ? { ...empty, down: true, [spec.button]: true } : { ...empty, down: true },
          standGuard
        );
        if (standFix.opp.health < startHp && hitFrame < 0) {
          hitFrame = standFix.lorena.animFrame;
          break;
        }
      }
      assert.equal(startHp - standFix.opp.health, spec.damage);
      assert.equal(hitFrame, 1);
      assert.equal(standFix.opp.state, spec.knockdown ? 'KNOCKDOWN' : 'HITSTUN');

      // Blocked by crouch guard
      const guardFix = makeFightingFixture(facing, spec.distance);
      const crouchGuard = facing === 1 ? { ...empty, down: true, right: true } : { ...empty, down: true, left: true };
      const guardStartHp = guardFix.opp.health;
      let blockedCrouch = false;
      for (let t = 0; t < 20; t++) {
        stepMatch(
          guardFix.state,
          t === 0 ? { ...empty, down: true, [spec.button]: true } : { ...empty, down: true },
          crouchGuard
        );
        if (guardFix.opp.state === 'BLOCK_CROUCH') {
          blockedCrouch = true;
        }
      }
      assert.equal(guardFix.opp.health, guardStartHp);
      assert.equal(blockedCrouch, true);
    }
  }
});

test('Lorena chains Crouch Punch / Crouch L. Kick -> Crouch M. Kick -> Crouch H. Kick Sweep', () => {
  const empty = createEmptyInput();
  const { state, lorena, opp } = makeFightingFixture(1, 95);
  const startHp = opp.health;
  stepMatch(state, { ...empty, down: true }, empty);

  for (let t = 0; t < 10; t++) {
    stepMatch(state, t === 0 ? { ...empty, down: true, a2L: true } : { ...empty, down: true }, empty);
    if (opp.health < startHp) break;
  }
  assert.equal(lorena.moveHasHit, true);

  let canceledToM = false;
  for (let t = 0; t < 10; t++) {
    stepMatch(state, t === 0 ? { ...empty, down: true, a2M: true } : { ...empty, down: true }, empty);
    if (lorena.animId === 'crouchAttack2M') {
      canceledToM = true;
      break;
    }
  }
  assert.equal(canceledToM, true);

  const hpBeforeM = opp.health;
  for (let t = 0; t < 14; t++) {
    stepMatch(state, { ...empty, down: true }, empty);
    if (opp.health < hpBeforeM) break;
  }
  assert.equal(lorena.moveHasHit, true);

  let canceledToSweep = false;
  for (let t = 0; t < 10; t++) {
    stepMatch(state, t === 0 ? { ...empty, down: true, a2H: true } : { ...empty, down: true }, empty);
    if (lorena.animId === 'crouchAttack2') {
      canceledToSweep = true;
      break;
    }
  }
  assert.equal(canceledToSweep, true);
});
