import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHARACTERS } from '../characters';
import { buildPose } from '../sprites/poseBuilder';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { getWorldBox } from './combatHelpers';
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

const forwardPunchHolds = [1, 1, 1, 1, 1, 2, 3, 3, 1, 1, 1, 2, 2, 1, 1];
const jumpPunchHolds = [1, 1, 1, 1, 1, 2, 3, 3, 1, 1, 2, 2, 3];

test('Lorena airAttack1 and forwardAirAttack1 metadata match painted 224x200 2x PNG atlases without altering other fighters', () => {
  const specs = [
    { id: 'airAttack1' as const, frames: jumpPunchHolds.length, file: 'public/assets/animations/lorena/jump-punch-v3.png' },
    { id: 'forwardAirAttack1' as const, frames: forwardPunchHolds.length, file: 'public/assets/animations/lorena/forward-jump-punch-v3.png' },
  ];

  for (const { id, frames, file } of specs) {
    const meta = animationFor('lorena', id);
    assert.equal(meta.frameCount, frames);
    assert.equal(meta.frameWidth, 224);
    assert.equal(meta.frameHeight, 200);
    assert.equal(meta.footPivotX, 96);
    assert.equal(meta.footPivotY, 184);

    const dims = readPngDims(file);
    assert.equal(dims.width, meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
    assert.equal(dims.height, meta.frameHeight * SPRITE_BAKE_SCALE);
  }

  for (const [other, width, height] of [['damian', 208, 216], ['dylan', 192, 200]] as const) {
    const meta = animationFor(other, 'airAttack1');
    assert.equal(meta.frameCount, 3);
    assert.equal(meta.frameWidth, width);
    assert.equal(meta.frameHeight, height);
  }
});

const punchStrengths = [
  { button: 'a1L', startup: 4, active: 6, recovery: 7, damage: 38,
    neutral: [1, 1, 0, 1, 1, 2, 2, 2, 1, 1, 1, 2, 2], forward: [1, 1, 0, 1, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1] },
  { button: 'a1M', startup: 5, active: 8, recovery: 9, damage: 61, neutral: jumpPunchHolds, forward: forwardPunchHolds },
  { button: 'a1H', startup: 8, active: 7, recovery: 13, damage: 90,
    neutral: [2, 2, 1, 2, 1, 2, 3, 2, 2, 2, 3, 3, 3], forward: [2, 2, 1, 2, 1, 2, 3, 2, 2, 2, 2, 2, 2, 2, 1] },
] as const;

test('Neutral and backward jump punches use strength-specific timing and recover into neutral jump', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    for (const { button, startup, active, recovery, damage, neutral } of punchStrengths) {
      const total = startup + active + recovery;
      for (const backward of [false, true]) {
        const { state, lorena } = makeFightingFixture(facing, 360);
        const vx = backward ? -facing * CHARACTERS.lorena.jumpVelocityX : 0;
        stepMatch(state, { ...empty, up: true, left: vx < 0, right: vx > 0 }, empty);
        assert.equal(lorena.state, 'JUMP');
        assert.equal(lorena.animId, backward ? 'backwardJump' : 'neutralJump');
        assert.equal(lorena.vx, vx);

        const sequence = neutral.flatMap((hold, frame) => Array(hold).fill(frame));
        for (let t = 0; t < total; t++) {
          stepMatch(state, t === 0 ? { ...empty, [button]: true } : empty, empty);
          assert.equal(lorena.state, 'ATTACK');
          assert.equal(lorena.animId, 'airAttack1');
          assert.equal(lorena.vx, vx);
          assert.equal(lorena.animFrame, sequence[t]);
          const move = lorena.currentMove!;
          assert.deepEqual([move.startup, move.active, move.recovery, move.damage], [startup, active, recovery, damage]);
          assert.equal(move.hitLevel, 'overhead');
          assert.equal(lorena.animFrame >= 5 && lorena.animFrame <= 7, t >= startup && t < startup + active);
        }
        assert.equal(sequence.length, total);
        assert.deepEqual(animationFor('lorena', 'airAttack1').frameDurations, jumpPunchHolds);

        // Mid-air recovery resumes painted neutralJump
        stepMatch(state, empty, empty);
        assert.equal(lorena.state, 'JUMP');
        assert.equal(lorena.animId, 'neutralJump');
        assert.equal(lorena.vx, vx);

        // Continue until touchdown -> jumpLand -> idle
        for (let t = 0; t < 40 && lorena.y < GROUND_Y; t++) {
          stepMatch(state, empty, empty);
        }
        assert.equal(lorena.state, 'LAND');
        assert.equal(lorena.animId, 'jumpLand');
      }
    }
  }
});

test('Apex Jump Punch unfolds for touchdown without shortening recovery', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 360);
    stepMatch(state, { ...empty, up: true }, empty);
    for (let t = 1; t < 20; t++) stepMatch(state, empty, empty);
    assert.equal(lorena.animFrame, 8);
    for (let t = 0; t < 22; t++) {
      stepMatch(state, t ? empty : { ...empty, a1M: true }, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, t < 19 ? 'airAttack1' : 'neutralJump');
      if (t >= 19) assert.equal(lorena.animFrame, t - 10);
    }
    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'JUMP');
    assert.equal(lorena.animFrame, 11);
  }
});

test('Forward jump punches retain each strength and forward momentum after releasing direction', () => {
  const empty = createEmptyInput();
  const expectedVx = CHARACTERS.lorena.jumpVelocityX;

  for (const facing of [1, -1] as const) {
    for (const { button, startup, active, recovery, damage, forward } of punchStrengths) {
      const { state, lorena } = makeFightingFixture(facing, 420);
      const fwdJump = facing === 1 ? { ...empty, up: true, right: true } : { ...empty, up: true, left: true };
      stepMatch(state, fwdJump, empty);
      assert.equal(lorena.state, 'JUMP');
      assert.equal(lorena.animId, 'forwardJump');
      assert.equal(lorena.vx, facing * expectedVx);

      // Release forward direction mid-air, tap punch — must still pick forwardAirAttack1
      const sequence = forward.flatMap((hold, frame) => Array(hold).fill(frame));
      assert.equal(sequence.length, startup + active + recovery);
      for (let t = 0; t < sequence.length; t++) {
        stepMatch(state, t === 0 ? { ...empty, [button]: true } : empty, empty);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'forwardAirAttack1');
        assert.equal(lorena.vx, facing * expectedVx);
        assert.equal(lorena.animFrame, sequence[t]);
        const move = lorena.currentMove!;
        assert.deepEqual([move.startup, move.active, move.recovery, move.damage], [startup, active, recovery, damage]);
        assert.equal(lorena.animFrame >= 5 && lorena.animFrame <= 7, t >= startup && t < startup + active);
      }
      assert.deepEqual(animationFor('lorena', 'forwardAirAttack1').frameDurations, forwardPunchHolds);

      // Rejoin the high guard on the way down without replaying the somersault.
      stepMatch(state, empty, empty);
      assert.equal(lorena.state, 'JUMP');
      assert.equal(lorena.animId, 'forwardJump');
      assert.equal(lorena.animFrame, 18);
      assert.equal(lorena.vx, facing * expectedVx);
    }
  }
});

test('Jump Punch folds back to its airborne entry pose and holds the knuckles at full reach', () => {
  const poses = jumpPunchHolds.map((_, i) => buildPose('lorena', 'airAttack1', i, jumpPunchHolds.length));
  assert.deepEqual(poses[0], poses.at(-1));
  for (const [i, pose] of poses.entries()) {
    assert.equal(pose.groundFeet, false);
    assert.equal(pose.frontHand.x === 335 / 2 - 96, i >= 5 && i <= 7);
    assert.ok(pose.backFoot.y < 0 && pose.frontFoot.y < 0);
  }
});

test('Jump Punch keeps the horizontal fist and cuff inside the air-to-air box in both facings', () => {
  const meta = animationFor('lorena', 'airAttack1');
  const { spriteScale, moves } = CHARACTERS.lorena;
  for (const facing of [1, -1] as const) {
    const { lorena } = makeFightingFixture(facing, 360);
    const box = getWorldBox(lorena, moves.airA1.hitbox);
    // At x >= 305 the cuff and fist span y = 112-145 across the three 2x strike cells.
    const tip = lorena.x + facing * (348 / SPRITE_BAKE_SCALE - meta.footPivotX) * spriteScale;
    const edge = facing === 1 ? box.right : box.left;
    assert.ok((edge - tip) * facing >= 0 && Math.abs(edge - tip) < 1);
    assert.ok(box.top <= lorena.y + (112 / SPRITE_BAKE_SCALE - meta.footPivotY) * spriteScale);
    assert.ok(box.bottom >= lorena.y + (145 / SPRITE_BAKE_SCALE - meta.footPivotY) * spriteScale);
  }
});

test('Forward Jump Punch tucks, extends down on all strike cells and unfolds for high guard', () => {
  const poses = forwardPunchHolds.map((_, i) => buildPose('lorena', 'forwardAirAttack1', i, forwardPunchHolds.length));
  assert.deepEqual(poses[0], poses[12]);
  for (const [i, pose] of poses.entries()) {
    assert.equal(pose.groundFeet, false);
    assert.equal(pose.frontHand.x >= 75, i >= 5 && i <= 7);
    if (i >= 5 && i <= 7) {
      assert.ok(pose.frontHand.y > pose.pelvis.y);
      assert.ok(pose.frontFoot.y > pose.backFoot.y);
    }
  }
  assert.ok(poses[12].backFoot.y < poses[13].backFoot.y && poses[13].backFoot.y < poses[14].backFoot.y);
});

test('Forward Jump Punch keeps the painted fist inside the overhead box at full reach', () => {
  const empty = createEmptyInput();
  const meta = animationFor('lorena', 'forwardAirAttack1');
  const scale = CHARACTERS.lorena.spriteScale;
  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 420);
    stepMatch(state, { ...empty, up: true, right: facing === 1, left: facing === -1 }, empty);
    stepMatch(state, { ...empty, a1L: true }, empty);
    const move = lorena.currentMove!;
    for (let i = 0; i < move.startup; i++) stepMatch(state, empty, empty);
    assert.equal(lorena.animFrame, 5);
    const box = getWorldBox(lorena, move.hitbox);
    // Across cells 5-7 the fist and cuff span y = 201-247 at x >= 326.
    const tip = lorena.x + facing * (356 / SPRITE_BAKE_SCALE - meta.footPivotX) * scale;
    const edge = facing === 1 ? box.right : box.left;
    assert.ok((edge - tip) * facing >= 0 && Math.abs(edge - tip) < 1);
    assert.ok(box.top <= lorena.y + (201 / SPRITE_BAKE_SCALE - meta.footPivotY) * scale);
    assert.ok(box.bottom >= lorena.y + (247 / SPRITE_BAKE_SCALE - meta.footPivotY) * scale);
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
  for (const facing of [1, -1] as const) for (const { button, startup, damage } of punchStrengths) {
    const { state, lorena, opp } = makeFightingFixture(facing, 118);
    // Both jump straight up
    stepMatch(state, { ...empty, up: true }, { ...empty, up: true });
    for (let t = 0; t < 10; t++) {
      stepMatch(state, empty, empty);
    }
    const startHp = opp.health;
    let hitAnimFrame = -1;
    for (let t = 0; t < 16; t++) {
      stepMatch(state, t === 0 ? { ...empty, [button]: true } : empty, empty);
      if (opp.health < startHp) {
        assert.equal(t, startup);
        hitAnimFrame = lorena.animFrame;
        break;
      }
    }
    assert.equal(startHp - opp.health, damage, `facing=${facing} air-to-air damage`);
    assert.equal(hitAnimFrame, 5, `facing=${facing} must connect on active frame 1`);
    assert.equal(opp.state, 'KNOCKDOWN');
    const spark = state.hitsparks.find(p => p.kind === 'flare');
    assert.ok(spark);
    const scale = SPRITE_BAKE_SCALE / CHARACTERS.lorena.spriteScale;
    const x = 192 + (spark.x - lorena.x) * facing * scale;
    const y = 368 + (spark.y - lorena.y) * scale;
    assert.ok(x >= 320 && x <= 348 && y >= 121 && y <= 143, 'spark on the painted fist');
  }
});

test('Late Forward Jump Punch yields to landing without replaying the flip', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 420);
    stepMatch(state, { ...empty, up: true, right: facing === 1, left: facing === -1 }, empty);
    for (let t = 1; t < 32; t++) stepMatch(state, empty, empty);
    stepMatch(state, { ...empty, a1M: true }, empty);
    const move = lorena.currentMove!;
    assert.deepEqual([move.startup, move.active, move.recovery, move.damage, move.hitLevel], [5, 8, 9, 61, 'overhead']);
    let ticks = 0;
    while (lorena.state === 'ATTACK' && ticks < 22) {
      assert.equal(lorena.animId, 'forwardAirAttack1');
      stepMatch(state, empty, empty);
      ticks++;
    }
    assert.ok(ticks > move.startup && ticks < 22);
    assert.equal(lorena.state, 'LAND');
    assert.equal(lorena.animId, 'jumpLand');
    assert.equal(lorena.currentMove, null);
  }
});

test('Forward Jump Punch (forwardAirAttack1) hits overhead beating crouch guard and is blocked by stand guard in both facings', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) for (const { button, startup, damage } of punchStrengths) {
    // 1. Beats crouch guard (overhead)
    const hitFix = makeFightingFixture(facing, 240);
    const fwdJump = facing === 1 ? { ...empty, up: true, right: true } : { ...empty, up: true, left: true };
    const crouchGuard = facing === 1 ? { ...empty, down: true, right: true } : { ...empty, down: true, left: true };
    const startHp = hitFix.opp.health;
    stepMatch(hitFix.state, fwdJump, crouchGuard);
    let hitAnimFrame = -1;
    for (let t = 1; t < 48; t++) {
      // Trigger forward jump punch on descent
      const p1 = t === 40 - startup ? { ...empty, [button]: true } : empty;
      stepMatch(hitFix.state, p1, crouchGuard);
      if (hitFix.opp.health < startHp) {
        hitAnimFrame = hitFix.lorena.animFrame;
        break;
      }
    }
    assert.equal(startHp - hitFix.opp.health, damage, `facing=${facing} overhead must beat crouch guard`);
    assert.equal(hitFix.lorena.animId, 'forwardAirAttack1');
    assert.ok(hitAnimFrame >= 5 && hitAnimFrame <= 7);
    assert.equal(hitFix.opp.state, 'HITSTUN');
    const spark = hitFix.state.hitsparks.find(p => p.kind === 'flare');
    assert.ok(spark);
    const scale = SPRITE_BAKE_SCALE / CHARACTERS.lorena.spriteScale;
    const x = 192 + (spark.x - hitFix.lorena.x) * facing * scale;
    const y = 368 + (spark.y - hitFix.lorena.y) * scale;
    assert.ok(x >= 333 && x <= 351 && y >= 226 && y <= 241, 'spark on diagonal fist');

    // 2. Blocked by standing guard
    const blkFix = makeFightingFixture(facing, 240);
    const standGuard = facing === 1 ? { ...empty, right: true } : { ...empty, left: true };
    const blkStartHp = blkFix.opp.health;
    let blocked = false;
    stepMatch(blkFix.state, fwdJump, standGuard);
    for (let t = 1; t < 48; t++) {
      const p1 = t === 40 - startup ? { ...empty, [button]: true } : empty;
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
