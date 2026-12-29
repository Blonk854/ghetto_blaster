import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHARACTERS } from '../characters';
import { buildPose } from '../sprites/poseBuilder';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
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

const punchHolds = [1, 1, 1, 1, 4, 1, 1, 1, 2, 1, 2];
const lightKickHolds = [1, 1, 1, 1, 4, 1, 1, 1, 1, 1, 1, 2];
const mediumKickHolds = [1, 1, 1, 1, 1, 1, 4, 1, 1, 1, 1, 1, 2, 1, 2, 2];
const heavyKickHolds = [1, 1, 1, 1, 1, 1, 1, 5, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3];

test('Lorena crouch attacks share the 224x200 cell and foot pivot', () => {
  for (const animId of ['crouchAttack1', 'crouchAttack2L', 'crouchAttack2M', 'crouchAttack2'] as const) {
    const meta = animationFor('lorena', animId);
    const counts = { crouchAttack1: punchHolds.length, crouchAttack2L: lightKickHolds.length, crouchAttack2M: mediumKickHolds.length, crouchAttack2: heavyKickHolds.length };
    assert.equal(meta.frameCount, counts[animId]);
    assert.equal(meta.frameWidth, 224);
    assert.equal(meta.frameHeight, 200);
    assert.equal(meta.footPivotX, 96);
    assert.equal(meta.footPivotY, 184);
  }
});

test('Crouch Punch rotates the shoulder and retracts the fist without moving the knees or shoes', () => {
  const meta = animationFor('lorena', 'crouchAttack1');
  assert.deepEqual(meta.frameDurations, punchHolds);
  const atlas = readFileSync('public/assets/animations/lorena/crouch-punch-v3.png');
  assert.equal(atlas.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(atlas.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  const poses = punchHolds.map((_, f) => buildPose('lorena', 'crouchAttack1', f, meta.frameCount));
  const guard = poses[0];
  assert.ok(guard.projectedJoints);
  assert.deepEqual(poses[10], guard);
  for (const [i, pose] of poses.entries()) {
    assert.ok(pose.projectedJoints);
    assert.deepEqual(pose.projectedJoints.nearKnee, guard.projectedJoints.nearKnee);
    assert.deepEqual(pose.projectedJoints.farKnee, guard.projectedJoints.farKnee);
    assert.deepEqual(pose.frontFoot, guard.frontFoot);
    assert.deepEqual(pose.backFoot, guard.backFoot);
    if (i < 2) continue;
    const prev = poses[i - 1];
    const dx = pose.backHand.x - prev.backHand.x;
    const turn = pose.projectedJoints.nearShoulder.x - prev.projectedJoints!.nearShoulder.x;
    assert.ok(i <= 4 ? dx > 0 && turn > 0 : dx < 0 && turn <= 0);
  }
});

test('Crouching punches keep the low hurtbox and align contact with each strength in both facings', () => {
  const crouchHeight = Math.round(CHARACTERS.lorena.pushHeight * 0.68);
  for (const facing of [1, -1] as const) {
    for (const [button, startup, active, recovery, damage, holds] of [
      ['a1L', 4, 4, 8, 41, punchHolds],
      ['a1M', 6, 4, 11, 64, [1, 2, 2, 1, 4, 1, 2, 2, 2, 2, 2]],
      ['a1H', 9, 5, 16, 92, [2, 3, 2, 2, 5, 2, 3, 3, 3, 3, 2]],
    ] as const) {
      const punchFrames = holds.flatMap((ticks, frame) => Array<number>(ticks).fill(frame));
      const totalTicks = startup + active + recovery;
      const { state, lorena } = makeFightingFixture(facing, 320);
      const empty = createEmptyInput();
      stepMatch(state, { ...empty, down: true }, empty);

      assert.equal(totalTicks, punchFrames.length);
      for (let t = 0; t < totalTicks; t++) {
        stepMatch(state, t === 0 ? { ...empty, down: true, [button]: true } : { ...empty, down: true }, empty);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'crouchAttack1');
        const hb = getFighterHurtbox(lorena);
        assert.equal(hb.bottom - hb.top, crouchHeight);
        assert.equal(lorena.animFrame, punchFrames[t]);
        const move = lorena.currentMove!;
        assert.deepEqual([move.startup, move.active, move.recovery, move.damage], [startup, active, recovery, damage]);
        assert.equal(move.hitLevel, 'mid');
        assert.equal(lorena.animFrame === 4, t >= startup && t < startup + active);
      }

      stepMatch(state, { ...empty, down: true }, empty);
      assert.equal(lorena.state, 'CROUCH');
      assert.equal(lorena.animId, 'crouchIdle');
    }
  }
});

test('Crouch Punch hits on extension, holds through hitstop and chains into crouching medium kick', () => {
  const empty = createEmptyInput();
  const down = { ...empty, down: true };
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 90);
    const hp = opp.health;
    stepMatch(state, down, empty);
    for (let tick = 1; tick <= 5; tick++) {
      stepMatch(state, { ...down, a1L: tick === 1 }, empty);
      assert.equal(hp - opp.health, tick === 5 ? 41 : 0);
    }
    assert.equal(lorena.animFrame, 4);
    assert.equal(state.hitstopFrames, 4);
    for (let tick = 0; tick < 4; tick++) {
      stepMatch(state, down, empty);
      assert.equal(lorena.animFrame, 4);
    }
    stepMatch(state, { ...down, a2M: true }, empty);
    assert.equal(lorena.animId, 'crouchAttack2M');
  }
});

test('Crouching punches chain light to medium to heavy, restarting the shared sheet on each hit', () => {
  const empty = createEmptyInput();
  const down = { ...empty, down: true };
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 78);
    stepMatch(state, down, empty);
    for (const [button, startup, damage, pause] of [
      ['a1L', 4, 41, 4], ['a1M', 6, 64, 6], ['a1H', 9, 92, 9],
    ] as const) {
      const hp = opp.health;
      stepMatch(state, { ...down, [button]: true }, empty);
      assert.equal(lorena.animId, 'crouchAttack1');
      assert.equal(lorena.animFrame, 0);
      for (let t = 0; t < startup; t++) {
        assert.equal(opp.health, hp);
        stepMatch(state, down, empty);
      }
      assert.equal(hp - opp.health, damage);
      assert.equal(state.hitstopFrames, pause);
      assert.equal(lorena.animFrame, 4);
      while (state.hitstopFrames) stepMatch(state, down, empty);
    }
    stepMatch(state, { ...down, a1L: true }, empty);
    assert.equal(lorena.currentMove?.damage, 92);
  }
});

test('Crouching punches respect both guards and share the painted fist reach', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) for (const button of ['a1L', 'a1M', 'a1H'] as const) {
    for (const guard of ['stand', 'duck', 'miss'] as const) {
      const { state, lorena, opp } = makeFightingFixture(facing, guard === 'miss' ? 127 : 100);
      const input = { ...empty, down: guard === 'duck', left: facing < 0, right: facing > 0 };
      for (let t = 0; t < 15; t++) {
        stepMatch(state, { ...empty, down: true, [button]: t === 0 }, guard === 'miss' ? empty : input);
        if (lorena.moveHasHit) break;
      }
      assert.equal(opp.health, opp.maxHealth);
      if (guard === 'miss') assert.equal(lorena.moveHasHit, false);
      else assert.equal(opp.state, guard === 'duck' ? 'BLOCK_CROUCH' : 'BLOCK_STAND');
    }
  }
});

test('Crouch Light Kick loads both hands before extension and folds the knee before lift-off', () => {
  const meta = animationFor('lorena', 'crouchAttack2L');
  assert.deepEqual(meta.frameDurations, lightKickHolds);
  const sheet = readFileSync('public/assets/animations/lorena/crouch-light-kick-v4.png');
  assert.equal(sheet.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(sheet.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  const poses = lightKickHolds.map((_, f) => buildPose('lorena', 'crouchAttack2L', f, meta.frameCount));
  const plant = poses[2];
  assert.equal(plant.frontHand.y, -3);
  assert.equal(plant.backHand.y, -3);
  assert.deepEqual(poses[1].frontFoot, plant.frontFoot);
  assert.deepEqual(poses[7], plant);
  for (let i = 3; i <= 7; i++) {
    const p = poses[i], prev = poses[i - 1];
    assert.deepEqual(p.frontHand, plant.frontHand);
    assert.deepEqual(p.backHand, plant.backHand);
    const dx = p.frontFoot.x - prev.frontFoot.x;
    const dy = p.projectedJoints!.farKnee.y - prev.projectedJoints!.farKnee.y;
    assert.ok(i <= 4 ? dx > 0 && dy > 0 : dx < 0 && dy < 0);
  }
  for (let i = 8; i < poses.length; i++) {
    assert.ok(poses[i].frontHand.y < poses[i - 1].frontHand.y);
    assert.ok(poses[i].backHand.y < poses[i - 1].backHand.y);
    assert.deepEqual(poses[i].frontFoot, plant.frontFoot);
  }
});

test('Crouch Light Kick holds the low strike on ticks 5-8 and throughout hitstop in both facings', () => {
  const empty = createEmptyInput(), down = { ...empty, down: true };
  const frames = [0, 1, 2, 3, 4, 4, 4, 4, 5, 6, 7, 8, 9, 10, 11, 11];
  for (const facing of [1, -1] as const) {
    for (const distance of [112, 340]) {
      const { state, lorena, opp } = makeFightingFixture(facing, distance);
      const hp = opp.health;
      stepMatch(state, down, empty);
      for (const [t, frame] of frames.entries()) {
        stepMatch(state, { ...down, a2L: t === 0 }, empty);
        assert.equal(lorena.animId, 'crouchAttack2L');
        assert.equal(lorena.animFrame, frame);
        const move = lorena.currentMove!;
        assert.deepEqual([move.startup, move.active, move.recovery], [4, 4, 8]);
        assert.equal(move.hitLevel, 'low');
        assert.deepEqual(move.hitbox, { x: 24, y: -32, w: 50, h: 32 });
        const hb = getFighterHurtbox(lorena);
        assert.equal(hb.bottom - hb.top, Math.round(CHARACTERS.lorena.pushHeight * 0.68));
        assert.equal(hp - opp.health, distance === 112 && t >= 4 ? 42 : 0);
        if (distance === 112 && t === 4) {
          assert.equal(state.hitstopFrames, 4);
          for (let j = 0; j < 4; j++) {
            stepMatch(state, down, empty);
            assert.equal(lorena.animFrame, 4);
          }
        }
      }
      stepMatch(state, down, empty);
      assert.equal(lorena.state, 'CROUCH');
      assert.equal(lorena.animId, 'crouchIdle');
    }
  }
});

test('Crouch Medium Kick turns on the planted palm and folds the leg before pushing up', () => {
  const meta = animationFor('lorena', 'crouchAttack2M');
  assert.deepEqual(meta.frameDurations, mediumKickHolds);
  const sheet = readFileSync('public/assets/animations/lorena/crouch-medium-kick-v3.png');
  assert.equal(sheet.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(sheet.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  const poses = mediumKickHolds.map((_, f) => buildPose('lorena', 'crouchAttack2M', f, meta.frameCount));
  const plant = poses[2];
  assert.equal(plant.backHand.y, -1.5);
  assert.ok(poses[4].chestTurn < plant.chestTurn);
  assert.deepEqual(poses[12], plant);
  for (let i = 3; i <= 12; i++) {
    const p = poses[i], prev = poses[i - 1];
    assert.deepEqual(p.backHand, plant.backHand);
    assert.ok(p.handOpenBack);
    if (i >= 4 && i <= 10) assert.deepEqual(p.backFoot, poses[6].backFoot);
    const dx = p.frontFoot.x - prev.frontFoot.x;
    const dy = p.projectedJoints!.farKnee.y - prev.projectedJoints!.farKnee.y;
    assert.ok(i <= 6 ? dx > 0 && dy > 0 : dx < 0 && dy < 0);
    assert.ok(p.frontFootTilt !== undefined && p.frontFootTilt >= -0.23 && p.frontFootTilt <= 0);
  }
  assert.ok(poses[13].backHand.y < plant.backHand.y);
  assert.equal(poses[15].handOpenBack, false);
});

test('Crouch Medium Kick hits on tick 7 and holds the sweep through hitstop in both directions', () => {
  const empty = createEmptyInput(), down = { ...empty, down: true };
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 124);
    const hp = opp.health;
    stepMatch(state, down, empty);
    for (let tick = 1; tick <= 7; tick++) {
      stepMatch(state, { ...down, a2M: tick === 1 }, empty);
      assert.equal(hp - opp.health, tick === 7 ? 68 : 0);
    }
    const move = lorena.currentMove!;
    assert.deepEqual([move.startup, move.active, move.recovery], [6, 4, 12]);
    assert.equal(move.hitLevel, 'low');
    assert.deepEqual(move.hitbox, { x: 24, y: -34, w: 60, h: 35 });
    assert.equal(state.hitstopFrames, 6);
    for (let i = 0; i < 6; i++) {
      stepMatch(state, down, empty);
      assert.equal(lorena.animFrame, 6);
    }
  }
});

test('Crouch Heavy Kick anchors the palm through the sweep and lands before pushing off', () => {
  const meta = animationFor('lorena', 'crouchAttack2');
  assert.deepEqual(meta.frameDurations, heavyKickHolds);
  const sheet = readFileSync('public/assets/animations/lorena/crouch-heavy-kick-v3.png');
  assert.equal(sheet.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(sheet.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  const poses = heavyKickHolds.map((_, i) => buildPose('lorena', 'crouchAttack2', i, meta.frameCount));
  const plant = poses[2], strike = poses[7];
  assert.equal(plant.backHand.y, -1.5);
  assert.ok(poses[1].backHand.y < plant.backHand.y);
  for (let i = 2; i <= 14; i++) {
    const p = poses[i];
    assert.deepEqual(p.backHand, plant.backHand);
    assert.ok(p.handOpenBack);
    assert.equal(p.groundFeet, i === 2 || i >= 13);
    if (i >= 5 && i <= 13) {
      assert.ok(i <= 7 ? p.frontFoot.x > poses[i - 1].frontFoot.x : p.frontFoot.x < poses[i - 1].frontFoot.x);
    }
  }
  const { nearShoulder, nearElbow } = strike.projectedJoints!;
  assert.ok(Math.abs(nearShoulder.x - strike.backHand.x) <= 5);
  assert.ok(nearElbow.x < nearShoulder.x && nearElbow.y > nearShoulder.y);
  assert.ok(poses[15].backHand.y < plant.backHand.y);
  assert.equal(poses[17].handOpenBack, false);
  assert.deepEqual(poses[17].frontFoot, plant.frontFoot);
});

test('Crouch Heavy Kick hits low on tick 8 and freezes at full extension in both directions', () => {
  const empty = createEmptyInput(), down = { ...empty, down: true };
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 128);
    const hp = opp.health;
    stepMatch(state, down, empty);
    for (let tick = 1; tick <= 8; tick++) {
      stepMatch(state, { ...down, a2H: tick === 1 }, empty);
      assert.equal(hp - opp.health, tick === 8 ? 88 : 0);
    }
    const move = lorena.currentMove!;
    assert.deepEqual([move.startup, move.active, move.recovery], [7, 5, 18]);
    assert.equal(move.hitLevel, 'low');
    assert.deepEqual(move.hitbox, { x: 26, y: -76, w: 64, h: 46 });
    assert.equal(opp.state, 'KNOCKDOWN');
    assert.equal(state.hitstopFrames, 7);
    for (let i = 0; i < 7; i++) {
      stepMatch(state, down, empty);
      assert.equal(lorena.animFrame, 7);
    }
  }
});

test('Lorena Crouch Kicks M/H sync [6,4,12] and [7,5,18] with crouching hurtbox in both facings', () => {
  const crouchHeight = Math.round(CHARACTERS.lorena.pushHeight * 0.68);
  const empty = createEmptyInput();
  const specs = [
    { button: 'a2M' as const, anim: 'crouchAttack2M' as const, durations: [6, 4, 12] },
    { button: 'a2H' as const, anim: 'crouchAttack2' as const, durations: [7, 5, 18] },
  ];

  for (const facing of [1, -1] as const) {
    for (const spec of specs) {
      const total = spec.durations[0] + spec.durations[1] + spec.durations[2];
      const { state, lorena } = makeFightingFixture(facing, 340);
      stepMatch(state, { ...empty, down: true }, empty);

      const holds = spec.button === 'a2M' ? mediumKickHolds : heavyKickHolds;
      const frames = holds.flatMap((n, i) => Array<number>(n).fill(i));
      assert.equal(frames.length, total);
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
        assert.equal(lorena.animFrame, frames[t]);
        const [startup, active] = spec.durations;
        assert.equal(lorena.animFrame === (spec.button === 'a2M' ? 6 : 7), t >= startup && t < startup + active);
      }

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
      assert.equal(hitFrame, { a2L: 4, a2M: 6, a2H: 7 }[spec.button]);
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

test('Lorena chains Crouch L. Kick -> Crouch M. Kick -> Crouch H. Kick Sweep', () => {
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
