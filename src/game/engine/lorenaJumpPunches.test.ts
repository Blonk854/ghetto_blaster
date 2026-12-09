import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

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
  lorena.facing = facing;
  opp.facing = (facing === 1 ? -1 : 1) as 1 | -1;
  return { state, lorena, opp };
}

function readPngDims(path: string): { width: number; height: number } {
  const buf = fs.readFileSync(path);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('Lorena airAttack1 and forwardAirAttack1 metadata match 3 painted 224x200 2x PNG atlases without altering other fighters', () => {
  const specs = [
    { id: 'airAttack1' as const, file: 'public/assets/animations/lorena/jump-punch.png' },
    { id: 'forwardAirAttack1' as const, file: 'public/assets/animations/lorena/forward-jump-punch.png' },
  ];

  for (const { id, file } of specs) {
    const meta = animationFor('lorena', id);
    assert.equal(meta.frameCount, 3);
    assert.equal(meta.frameWidth, 224);
    assert.equal(meta.frameHeight, 200);
    assert.equal(meta.footPivotX, 96);
    assert.equal(meta.footPivotY, 184);

    const dims = readPngDims(file);
    assert.equal(dims.width, meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
    assert.equal(dims.height, meta.frameHeight * SPRITE_BAKE_SCALE);
  }

  for (const other of ['damian', 'dylan'] as const) {
    const meta = animationFor(other, 'airAttack1');
    assert.equal(meta.frameCount, 4);
    assert.equal(meta.frameWidth, 192);
    assert.equal(meta.frameHeight, 200);
  }
});

test('Neutral and backward jump + J/K/L trigger airAttack1 synced [5, 8, 9], resume neutralJump, and land cleanly in both facings', () => {
  const move = CHARACTERS.lorena.moves.airA1;
  const total = move.startup + move.active + move.recovery;
  assert.deepEqual([move.startup, move.active, move.recovery], [5, 8, 9]);
  assert.equal(move.hitLevel, 'overhead');
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    for (const button of ['a1L', 'a1M', 'a1H'] as const) {
      const { state, lorena } = makeFightingFixture(facing, 360);
      // Launch neutral jump
      stepMatch(state, { ...empty, up: true }, empty);
      assert.equal(lorena.state, 'JUMP');
      assert.equal(lorena.animId, 'neutralJump');
      assert.equal(lorena.vx, 0);

      // Tap punch on next tick (early enough to finish all 22 ticks before touching down)
      const counts = [0, 0, 0];
      for (let t = 0; t < total; t++) {
        stepMatch(state, t === 0 ? { ...empty, [button]: true } : empty, empty);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'airAttack1');
        assert.equal(lorena.vx, 0);
        const expected = lorena.stateFrame < 5 ? 0 : lorena.stateFrame < 13 ? 1 : 2;
        assert.equal(lorena.animFrame, expected);
        counts[lorena.animFrame]++;
      }
      assert.deepEqual(counts, [5, 8, 9]);

      // Mid-air recovery resumes painted neutralJump
      stepMatch(state, empty, empty);
      assert.equal(lorena.state, 'JUMP');
      assert.equal(lorena.animId, 'neutralJump');

      // Continue until touchdown -> jumpLand -> idle
      for (let t = 0; t < 40 && lorena.y < GROUND_Y; t++) {
        stepMatch(state, empty, empty);
      }
      assert.equal(lorena.state, 'LAND');
      assert.equal(lorena.animId, 'jumpLand');
    }

    // Back jump also uses airAttack1 and preserves backward vx
    const backFix = makeFightingFixture(facing, 320);
    const backJump = facing === 1 ? { ...empty, up: true, left: true } : { ...empty, up: true, right: true };
    stepMatch(backFix.state, backJump, empty);
    const launchVx = backFix.lorena.vx;
    assert.ok(launchVx * facing < 0);

    stepMatch(backFix.state, { ...empty, a1M: true }, empty);
    assert.equal(backFix.lorena.state, 'ATTACK');
    assert.equal(backFix.lorena.animId, 'airAttack1');
    assert.equal(backFix.lorena.vx, launchVx);
  }
});

test('Forward jump + J/K/L (even with direction released) triggers forwardAirAttack1 synced [5, 8, 9] and preserves forward momentum', () => {
  const empty = createEmptyInput();
  const expectedVx = CHARACTERS.lorena.jumpVelocityX;

  for (const facing of [1, -1] as const) {
    for (const button of ['a1L', 'a1M', 'a1H'] as const) {
      const { state, lorena } = makeFightingFixture(facing, 420);
      const fwdJump = facing === 1 ? { ...empty, up: true, right: true } : { ...empty, up: true, left: true };
      stepMatch(state, fwdJump, empty);
      assert.equal(lorena.state, 'JUMP');
      assert.equal(lorena.animId, 'forwardJump');
      assert.equal(lorena.vx, facing * expectedVx);

      // Release forward direction mid-air, tap punch — must still pick forwardAirAttack1
      const counts = [0, 0, 0];
      for (let t = 0; t < 22; t++) {
        stepMatch(state, t === 0 ? { ...empty, [button]: true } : empty, empty);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'forwardAirAttack1');
        assert.equal(lorena.vx, facing * expectedVx);
        const expected = lorena.stateFrame < 5 ? 0 : lorena.stateFrame < 13 ? 1 : 2;
        assert.equal(lorena.animFrame, expected);
        counts[lorena.animFrame]++;
      }
      assert.deepEqual(counts, [5, 8, 9]);

      // Mid-air recovery preserves forward momentum and opens into painted forwardJump high-guard frame 6
      stepMatch(state, empty, empty);
      assert.equal(lorena.state, 'JUMP');
      assert.equal(lorena.animId, 'forwardJump');
      assert.equal(lorena.animFrame, 6);
      assert.equal(lorena.vx, facing * expectedVx);
    }
  }
});

test('Late airAttack1 cancels immediately into jumpLand on touchdown', () => {
  const empty = createEmptyInput();
  const { state, lorena } = makeFightingFixture(1, 360);
  stepMatch(state, { ...empty, up: true }, empty);
  // Wait until late descent
  for (let t = 0; t < 36; t++) {
    stepMatch(state, empty, empty);
  }
  assert.ok(lorena.y < GROUND_Y);
  stepMatch(state, { ...empty, a1L: true }, empty);
  assert.equal(lorena.state, 'ATTACK');
  assert.equal(lorena.animId, 'airAttack1');

  let landedEarly = false;
  for (let t = 0; t < 15; t++) {
    stepMatch(state, empty, empty);
    if (String(lorena.state) === 'LAND') {
      landedEarly = true;
      break;
    }
  }
  assert.equal(landedEarly, true);
  assert.equal(lorena.animId, 'jumpLand');
  assert.equal(lorena.currentMove, null);
});

test('Jump Punch (airAttack1) connects air-to-air on active frame 1 in both facings', () => {
  const empty = createEmptyInput();
  const expectedDamage = CHARACTERS.lorena.moves.airA1.damage;

  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 118);
    // Both jump straight up
    stepMatch(state, { ...empty, up: true }, { ...empty, up: true });
    for (let t = 0; t < 10; t++) {
      stepMatch(state, empty, empty);
    }
    const startHp = opp.health;
    let hitAnimFrame = -1;
    for (let t = 0; t < 16; t++) {
      stepMatch(state, t === 0 ? { ...empty, a1M: true } : empty, empty);
      if (opp.health < startHp) {
        hitAnimFrame = lorena.animFrame;
        break;
      }
    }
    assert.equal(startHp - opp.health, expectedDamage, `facing=${facing} air-to-air damage`);
    assert.equal(hitAnimFrame, 1, `facing=${facing} must connect on active frame 1`);
    assert.equal(opp.state, 'KNOCKDOWN');
  }
});

test('Forward Jump Punch (forwardAirAttack1) hits overhead beating crouch guard and is blocked by stand guard in both facings', () => {
  const empty = createEmptyInput();
  const expectedDamage = CHARACTERS.lorena.moves.airA1.damage;

  for (const facing of [1, -1] as const) {
    // 1. Beats crouch guard (overhead)
    const hitFix = makeFightingFixture(facing, 240);
    const fwdJump = facing === 1 ? { ...empty, up: true, right: true } : { ...empty, up: true, left: true };
    const crouchGuard = facing === 1 ? { ...empty, down: true, right: true } : { ...empty, down: true, left: true };
    const startHp = hitFix.opp.health;
    stepMatch(hitFix.state, fwdJump, crouchGuard);
    let hitAnimFrame = -1;
    for (let t = 1; t < 48; t++) {
      // Trigger forward jump punch on descent
      const p1 = t === 32 ? { ...empty, a1H: true } : empty;
      stepMatch(hitFix.state, p1, crouchGuard);
      if (hitFix.opp.health < startHp) {
        hitAnimFrame = hitFix.lorena.animFrame;
        break;
      }
    }
    assert.equal(startHp - hitFix.opp.health, expectedDamage, `facing=${facing} overhead must beat crouch guard`);
    assert.equal(hitFix.lorena.animId, 'forwardAirAttack1');
    assert.equal(hitAnimFrame, 1);
    assert.equal(hitFix.opp.state, 'HITSTUN');

    // 2. Blocked by standing guard
    const blkFix = makeFightingFixture(facing, 240);
    const standGuard = facing === 1 ? { ...empty, right: true } : { ...empty, left: true };
    const blkStartHp = blkFix.opp.health;
    let blocked = false;
    stepMatch(blkFix.state, fwdJump, standGuard);
    for (let t = 1; t < 48; t++) {
      const p1 = t === 32 ? { ...empty, a1H: true } : empty;
      stepMatch(blkFix.state, p1, standGuard);
      if (blkFix.opp.state === 'BLOCK_STAND') {
        blocked = true;
        break;
      }
    }
    assert.equal(blocked, true, `facing=${facing} overhead must be blocked by standing guard`);
    assert.equal(blkFix.opp.health, blkStartHp);
  }
});

test('Airborne QCF + Punch stays forwardAirAttack1 since Kikouken (special1) is grounded-only', () => {
  const empty = createEmptyInput();
  const { state, lorena } = makeFightingFixture(1, 360);
  stepMatch(state, { ...empty, up: true, right: true }, empty);
  stepMatch(state, empty, empty);
  stepMatch(state, { ...empty, down: true }, empty);
  stepMatch(state, { ...empty, down: true, right: true }, empty);
  stepMatch(state, { ...empty, right: true, a1M: true }, empty);
  assert.equal(lorena.state, 'ATTACK');
  assert.equal(lorena.animId, 'forwardAirAttack1');
});

test('Backward jump uses painted 7-frame backwardJump without touching rigged jumpAscent/jumpApex/jumpDescent', () => {
  const empty = createEmptyInput();
  const meta = animationFor('lorena', 'backwardJump');
  assert.equal(meta.frameCount, 7);
  assert.equal(meta.frameDuration, 6);

  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 280);
    const backInput = facing === 1 ? { ...empty, up: true, left: true } : { ...empty, up: true, right: true };
    const seen = new Set<number>();

    for (let t = 0; t < 60; t++) {
      stepMatch(state, t === 0 ? backInput : empty, empty);
      if (String(lorena.state) === 'LAND') {
        assert.equal(String(lorena.animId), 'jumpLand');
        break;
      }
      assert.equal(String(lorena.state), 'JUMP');
      assert.equal(String(lorena.animId), 'backwardJump');
      seen.add(lorena.animFrame);
    }

    assert.equal(String(lorena.state), 'LAND');
    assert.deepEqual([...seen].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6]);
  }
});

