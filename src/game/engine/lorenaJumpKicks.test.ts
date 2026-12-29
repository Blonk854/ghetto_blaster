import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { buildPose } from '../sprites/poseBuilder';
import { getWorldBox } from './combatHelpers';
import { GROUND_Y } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const jumpKickHolds = [1, 1, 1, 1, 1, 1, 2, 3, 3, 1, 1, 1, 1, 1, 2, 3];
const forwardHolds = [1, 1, 1, 1, 1, 3, 5, 4, 1, 1, 1, 2, 2, 2, 1];
const forwardHeavyHolds = [1, 1, 1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 2, 1, 1];
const heavyHolds = [1, 1, 1, 1, 1, 1, 2, 3, 3, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2];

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

test('Lorena jump kick metadata match all four painted 2x PNG atlases without altering other fighters', () => {
  const specs = [
    {
      id: 'airAttack2' as const,
      file: 'public/assets/animations/lorena/jump-kick-v2.png',
      frameCount: jumpKickHolds.length,
      frameWidth: 224,
      frameHeight: 216,
      footPivotY: 200,
    },
    {
      id: 'airAttack2H' as const,
      file: 'public/assets/animations/lorena/jump-heavy-kick-v3.png',
      frameCount: heavyHolds.length,
      frameWidth: 224,
      frameHeight: 216,
      footPivotY: 200,
    },
    {
      id: 'forwardAirAttack2' as const,
      file: 'public/assets/animations/lorena/forward-jump-kick-v3.png',
      frameCount: forwardHolds.length,
      frameWidth: 224,
      frameHeight: 200,
      footPivotY: 184,
    },
    {
      id: 'forwardAirAttack2H' as const,
      file: 'public/assets/animations/lorena/forward-jump-heavy-kick-v3.png',
      frameCount: forwardHeavyHolds.length,
      frameWidth: 224,
      frameHeight: 216,
      footPivotY: 200,
    },
  ];

  for (const s of specs) {
    const meta = animationFor('lorena', s.id);
    assert.equal(meta.frameCount, s.frameCount);
    assert.equal(meta.frameWidth, s.frameWidth);
    assert.equal(meta.frameHeight, s.frameHeight);
    assert.equal(meta.footPivotX, 96);
    assert.equal(meta.footPivotY, s.footPivotY);
    const png = readPngDims(s.file);
    assert.equal(png.width, s.frameWidth * SPRITE_BAKE_SCALE * s.frameCount);
    assert.equal(png.height, s.frameHeight * SPRITE_BAKE_SCALE);
  }

  // Other fighters retain their own airAttack2 dimensions.
  for (const [other, count, width, height] of [['damian', 5, 240, 256], ['dylan', 3, 224, 200]] as const) {
    const meta = animationFor(other, 'airAttack2');
    assert.equal(meta.frameCount, count);
    assert.equal(meta.frameWidth, width);
    assert.equal(meta.frameHeight, height);
  }
});

test('Neutral and backward jump kicks hold the vertical strike for six or eight ticks and resume neutral jump', () => {
  const empty = createEmptyInput();
  assert.deepEqual(animationFor('lorena', 'airAttack2').frameDurations, jumpKickHolds);
  const expectedVx = CHARACTERS.lorena.jumpVelocityX;

  for (const facing of [1, -1] as const) {
    for (const backJump of [false, true]) {
      for (const [btn, startup, active, recovery, damage, holds] of [
        ['a2L', 5, 6, 8, 46, [1, 1, 0, 1, 1, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 2]],
        ['a2M', 6, 8, 10, 74, jumpKickHolds],
      ] as const) {
        const sequence = holds.flatMap((hold, frame) => Array(hold).fill(frame));
        assert.equal(sequence.length, startup + active + recovery);
        const { state, lorena } = makeFightingFixture(facing, 360);
        const backInput = backJump
          ? facing === 1
            ? { left: true }
            : { right: true }
          : {};
        stepMatch(state, { ...empty, up: true, ...backInput }, empty);

        for (let t = 0; t < sequence.length; t++) {
          stepMatch(state, t === 0 ? { ...empty, [btn]: true } : empty, empty);
          assert.equal(lorena.state, 'ATTACK');
          assert.equal(lorena.animId, 'airAttack2');
          assert.equal(lorena.animFrame, sequence[t]);
          const move = lorena.currentMove!;
          assert.deepEqual([move.startup, move.active, move.recovery, move.damage], [startup, active, recovery, damage]);
          assert.equal(move.hitLevel, 'overhead');
          assert.equal(lorena.animFrame >= 6 && lorena.animFrame <= 8, t >= startup && t < startup + active);
          assert.equal(lorena.vx, backJump ? -facing * expectedVx : 0);
        }

        stepMatch(state, empty, empty);
        assert.equal(lorena.state, 'JUMP');
        assert.equal(lorena.animId, 'neutralJump');
        assert.equal(lorena.vx, backJump ? -facing * expectedVx : 0);
      }
    }
  }
});

test('Jump Kick folds into the same tuck and lifts the sneaker inside the live box in both facings', () => {
  const poses = jumpKickHolds.map((_, i) => buildPose('lorena', 'airAttack2', i, jumpKickHolds.length));
  assert.deepEqual(poses[0], poses.at(-1));
  const { spriteScale, moves } = CHARACTERS.lorena;
  for (const facing of [1, -1] as const) {
    const { lorena } = makeFightingFixture(facing, 360);
    const box = getWorldBox(lorena, moves.airA2.hitbox);
    for (const [i, pose] of poses.entries()) {
      assert.equal(pose.groundFeet, false);
      const foot = pose.backFoot;
      assert.equal(foot.y < pose.projectedJoints!.head.y, i >= 6 && i <= 8);
      if (i < 6 || i > 8) continue;
      const x = lorena.x + facing * foot.x * spriteScale;
      const y = lorena.y + foot.y * spriteScale;
      assert.ok(x >= box.left && x <= box.right && y >= box.top && y <= box.bottom);
    }
  }
});

test('Apex Jump Kick unfolds through descent frames without shortening recovery', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 360);
    stepMatch(state, { ...empty, up: true }, empty);
    for (let t = 1; t < 19; t++) stepMatch(state, empty, empty);
    assert.equal(lorena.animFrame, 8);
    for (let t = 0; t < 24; t++) {
      stepMatch(state, t ? empty : { ...empty, a2M: true }, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, t < 21 ? 'airAttack2' : 'neutralJump');
      if (t >= 21) assert.equal(lorena.animFrame, t - 12);
    }
    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'JUMP');
    assert.equal(lorena.animId, 'neutralJump');
  }
});

test('Jump Heavy Kick stays airborne and rolls back into the jump without changing momentum', () => {
  const empty = createEmptyInput();
  const sequence = heavyHolds.flatMap((hold, frame) => Array(hold).fill(frame));
  assert.deepEqual(animationFor('lorena', 'airAttack2H').frameDurations, heavyHolds);
  const poses = heavyHolds.map((_, i) => buildPose('lorena', 'airAttack2H', i, heavyHolds.length));
  assert.deepEqual(poses[0], poses.at(-1));
  for (const pose of poses) {
    assert.equal(pose.groundFeet, false);
    assert.ok(Math.max(pose.frontFoot.y, pose.backFoot.y) < -20);
  }
  assert.ok(poses[12].projectedJoints!.head.y > poses[12].pelvis.y);
  for (const facing of [1, -1] as const) {
    for (const backJump of [false, true]) {
      const { state, lorena } = makeFightingFixture(facing, 360);
      const vx = backJump ? -facing * CHARACTERS.lorena.jumpVelocityX : 0;
      stepMatch(state, { ...empty, up: true, left: vx < 0, right: vx > 0 }, empty);
      for (let t = 0; t < 28; t++) {
        stepMatch(state, t ? empty : { ...empty, a2H: true }, empty);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'airAttack2H');
        assert.equal(lorena.animFrame, sequence[t]);
        assert.equal(lorena.vx, vx);
        const move = lorena.currentMove!;
        assert.deepEqual([move.startup, move.active, move.recovery, move.hitLevel], [6, 10, 12, 'overhead']);
      }
      stepMatch(state, empty, empty);
      assert.equal(lorena.state, 'JUMP');
      assert.equal(lorena.animId, 'neutralJump');
      assert.equal(lorena.vx, vx);
    }
  }
});

test('Jump Heavy Kick unfolds during the last two recovery ticks when descending', () => {
  const empty = createEmptyInput();
  const { state, lorena } = makeFightingFixture(1, 360);
  stepMatch(state, { ...empty, up: true }, empty);
  for (let t = 1; t < 15; t++) stepMatch(state, empty, empty);
  for (let t = 0; t < 28; t++) {
    stepMatch(state, t ? empty : { ...empty, a2H: true }, empty);
    assert.equal(lorena.state, 'ATTACK');
    assert.equal(lorena.animId, t < 26 ? 'airAttack2H' : 'neutralJump');
    if (t >= 26) assert.equal(lorena.animFrame, t - 17);
  }
  stepMatch(state, empty, empty);
  assert.equal(lorena.state, 'JUMP');
  assert.equal(lorena.animFrame, 11);
});

test('Late Jump Heavy Kick finishes the roll or retracts before touchdown in either direction', () => {
  const empty = createEmptyInput();
  const strike = heavyHolds.flatMap((hold, frame) => Array(hold).fill(frame)).slice(0, 16);
  for (const facing of [1, -1] as const) {
    for (const back of [false, true]) {
      const touchdown = 46; // Neutral and backward jumps share the same arc.
      for (let ticks = 1; ticks < 12; ticks++) {
        const delay = touchdown - strike.length - ticks;
        const { state, lorena } = makeFightingFixture(facing, 360);
        const jump = { ...empty, up: true, left: back && facing === 1, right: back && facing === -1 };
        for (let t = 0; t < delay; t++) stepMatch(state, t === 0 ? jump : empty, empty);
        const recovery: number[] = [];
        for (let t = 0; t < strike.length + ticks; t++) {
          stepMatch(state, t === 0 ? { ...empty, a2H: true } : empty, empty);
          assert.equal(lorena.state, 'ATTACK');
          if (t < strike.length) {
            assert.equal(lorena.animId, 'airAttack2H');
            assert.equal(lorena.animFrame, strike[t]);
          } else if (lorena.animId === 'airAttack2H') {
            recovery.push(lorena.animFrame);
          }
        }
        assert.ok(recovery.length > 0);
        if (ticks >= 8) {
          assert.ok(recovery.includes(12), 'enough time to invert');
          assert.ok(recovery.every((frame, i) => !i || frame > recovery[i - 1]), 'keep rotating');
        } else {
          assert.ok(recovery.every((frame, i) => frame < (i ? recovery[i - 1] : 9)), 'pull the heel back');
        }
        if (ticks > 1) {
          assert.equal(lorena.animId, 'neutralJump');
          assert.equal(lorena.animFrame, 11);
        } else {
          assert.equal(lorena.animFrame, 4, 'one tick to bring the torso upright');
        }
        stepMatch(state, empty, empty);
        assert.equal(lorena.animId, 'jumpLand');
        assert.equal(lorena.y, GROUND_Y);
        assert.equal(lorena.currentMove, null);
      }
    }
  }
});

test('Jump Heavy Kick places the flare on the sweeping sneaker on every active tick', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    for (let contact = 6; contact < 16; contact++) {
      const { state, lorena, opp } = makeFightingFixture(facing, 112);
      stepMatch(state, { ...empty, up: true }, { ...empty, up: true });
      const hp = opp.health;
      for (let t = 0; t <= contact; t++) {
        opp.invulnFrames = t < contact ? 2 : 0;
        stepMatch(state, t ? empty : { ...empty, a2H: true }, empty);
      }
      assert.equal(hp - opp.health, 98);
      const foot = buildPose('lorena', 'airAttack2H', lorena.animFrame, heavyHolds.length).backFoot;
      const spark = state.hitsparks.find(p => p.kind === 'flare')!;
      const box = getWorldBox(lorena, lorena.currentMove!.hitbox);
      assert.ok(spark.x >= box.left && spark.x <= box.right && spark.y >= box.top && spark.y <= box.bottom);
      assert.ok(Math.abs(spark.x - lorena.x - facing * foot.x * CHARACTERS.lorena.spriteScale) < 1);
      assert.ok(Math.abs(spark.y - lorena.y - foot.y * CHARACTERS.lorena.spriteScale) < 1);
    }
  }
});

test('Forward jump kicks retain light or medium timing and momentum after releasing direction', () => {
  const empty = createEmptyInput();
  const expectedVx = CHARACTERS.lorena.jumpVelocityX;

  for (const facing of [1, -1] as const) {
    for (const [btn, startup, active, recovery, damage, holds] of [
      ['a2L', 4, 8, 7, 48, [1, 1, 0, 1, 1, 2, 4, 2, 1, 1, 1, 1, 1, 1, 1]],
      ['a2M', 5, 12, 10, 78, forwardHolds],
    ] as const) {
      const { state, lorena } = makeFightingFixture(facing, 420);
      const fwd = facing === 1 ? { right: true } : { left: true };
      stepMatch(state, { ...empty, up: true, ...fwd }, empty);
      for (let t = 0; t < 3; t++) stepMatch(state, empty, empty);

      const counts = forwardHolds.map(() => 0);
      assert.deepEqual(animationFor('lorena', 'forwardAirAttack2').frameDurations, forwardHolds);
      for (let t = 0; t < startup + active + recovery; t++) {
        stepMatch(state, t === 0 ? { ...empty, [btn]: true } : empty, empty);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'forwardAirAttack2');
        const move = lorena.currentMove!;
        assert.deepEqual([move.startup, move.active, move.recovery, move.damage], [startup, active, recovery, damage]);
        assert.equal(lorena.animFrame >= 5 && lorena.animFrame <= 7, t >= startup && t < startup + active);
        assert.equal(lorena.vx, facing * expectedVx);
        counts[lorena.animFrame] += 1;
      }
      assert.deepEqual(counts, holds);

      stepMatch(state, empty, empty);
      assert.equal(lorena.state, 'JUMP');
      assert.equal(lorena.animId, 'forwardJump');
      assert.equal(lorena.animFrame, 18);
      assert.equal(lorena.vx, facing * expectedVx);
    }
  }
});

test('Forward Jump Kick keeps the fist in guard and the spark on the leading sneaker', () => {
  const empty = createEmptyInput();
  const scale = CHARACTERS.lorena.spriteScale;
  for (const facing of [1, -1] as const) for (const [btn, start, end, damage] of [
    ['a2L', 4, 12, 48], ['a2M', 5, 17, 78],
  ] as const) {
    for (let contact = start; contact < end; contact++) {
      const { state, lorena, opp } = makeFightingFixture(facing, 112 + contact * CHARACTERS.lorena.jumpVelocityX);
      stepMatch(state, { ...empty, up: true, left: facing < 0, right: facing > 0 }, { ...empty, up: true });
      const hp = opp.health;
      for (let t = 0; t <= contact; t++) {
        opp.invulnFrames = t < contact ? 2 : 0;
        stepMatch(state, t ? empty : { ...empty, [btn]: true }, empty);
      }
      assert.equal(hp - opp.health, damage);
      const pose = buildPose('lorena', 'forwardAirAttack2', lorena.animFrame, forwardHolds.length);
      assert.equal(pose.groundFeet, false);
      assert.ok(pose.frontHand.x < pose.projectedJoints!.farKnee.x);
      assert.ok(pose.frontFoot.x > pose.backFoot.x + 60);
      const spark = state.hitsparks.find(p => p.kind === 'flare')!;
      const box = getWorldBox(lorena, lorena.currentMove!.hitbox);
      assert.ok(spark.x >= box.left && spark.x <= box.right && spark.y >= box.top && spark.y <= box.bottom);
      assert.ok(Math.abs(spark.x - lorena.x - facing * pose.frontFoot.x * scale) < 1);
      assert.ok(Math.abs(spark.y - lorena.y - pose.frontFoot.y * scale) < 1);
    }
  }
});

test('Forward jump + O keeps momentum through the high kick, leg switch and recovery', () => {
  const empty = createEmptyInput();
  const expectedVx = CHARACTERS.lorena.jumpVelocityX;
  const sequence = forwardHeavyHolds.flatMap((ticks, frame) => Array(ticks).fill(frame));
  assert.deepEqual(animationFor('lorena', 'forwardAirAttack2H').frameDurations, forwardHeavyHolds);
  const poses = forwardHeavyHolds.map((_, frame) => buildPose('lorena', 'forwardAirAttack2H', frame, forwardHeavyHolds.length));
  assert.ok(poses.every(p => !p.groundFeet && Math.max(p.backFoot.y, p.frontFoot.y) < 0));
  assert.deepEqual(poses[0], poses[18]);
  assert.ok(poses[7].backFoot.y < poses[7].projectedJoints!.head.y);
  assert.ok(poses[12].frontFoot.x > poses[7].backFoot.x + 15);
  assert.ok(poses[12].frontFoot.y > poses[7].backFoot.y + 10);
  assert.ok(poses[16].frontFoot.x < poses[13].frontFoot.x - 35);

  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 420);
    const fwd = facing === 1 ? { right: true } : { left: true };
    stepMatch(state, { ...empty, up: true, ...fwd }, empty);
    for (let t = 0; t < 3; t++) stepMatch(state, empty, empty);

    for (let t = 0; t < 26; t++) {
      stepMatch(state, t === 0 ? { ...empty, a2H: true } : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'forwardAirAttack2H');
      assert.equal(lorena.animFrame, sequence[t]);
      assert.equal(lorena.animFrame >= 6 && lorena.animFrame <= 13, t >= 6 && t < 18);
      assert.equal(lorena.vx, facing * expectedVx);
    }
    const move = lorena.currentMove!;
    assert.deepEqual([move.startup, move.active, move.recovery, move.hitLevel], [6, 12, 8, 'overhead']);
    assert.deepEqual(move.hitbox, { x: 10, y: -188, w: 68, h: 112 });

    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'JUMP');
    assert.equal(lorena.animId, 'forwardJump');
    assert.equal(lorena.animFrame, 18);
    assert.equal(lorena.vx, facing * expectedVx);
  }
});

test('Forward Jump Heavy Kick lands once on either sneaker and holds that pose in hitstop', () => {
  const empty = createEmptyInput();
  const { spriteScale, jumpVelocityX } = CHARACTERS.lorena;
  for (const facing of [1, -1] as const) {
    for (let contact = 6; contact < 18; contact++) {
      const { state, lorena, opp } = makeFightingFixture(facing, 100 + contact * jumpVelocityX);
      stepMatch(state, { ...empty, up: true, left: facing < 0, right: facing > 0 }, { ...empty, up: true });
      const hp = opp.health;
      for (let t = 0; t <= contact; t++) {
        opp.invulnFrames = t < contact ? 2 : 0;
        stepMatch(state, t ? empty : { ...empty, a2H: true }, empty);
      }
      assert.equal(hp - opp.health, 96);
      const frame = lorena.animFrame;
      const pose = buildPose('lorena', 'forwardAirAttack2H', frame, forwardHeavyHolds.length);
      const foot = contact < 12 ? pose.backFoot : pose.frontFoot;
      const flare = state.hitsparks.find(p => p.kind === 'flare')!;
      const box = getWorldBox(lorena, lorena.currentMove!.hitbox);
      assert.ok(flare.x >= box.left && flare.x <= box.right && flare.y >= box.top && flare.y <= box.bottom);
      assert.ok(Math.abs(flare.x - lorena.x - facing * foot.x * spriteScale) < 1);
      assert.ok(Math.abs(flare.y - lorena.y - foot.y * spriteScale) < 1);
      for (let t = 0; t < 8; t++) {
        stepMatch(state, empty, empty);
        assert.equal(lorena.animFrame, frame);
      }
      for (let t = contact + 1; t < 26; t++) stepMatch(state, empty, empty);
      assert.equal(lorena.animFrame, 20);
      assert.equal(hp - opp.health, 96);
    }
  }
});

test('Late jump kicks cancel immediately into jumpLand on touchdown', () => {
  const empty = createEmptyInput();
  for (const { fwd, btn, expectedAnim } of [
    { fwd: false, btn: 'a2L' as const, expectedAnim: 'airAttack2' },
    { fwd: false, btn: 'a2H' as const, expectedAnim: 'airAttack2H' },
    { fwd: true, btn: 'a2M' as const, expectedAnim: 'forwardAirAttack2' },
    { fwd: true, btn: 'a2H' as const, expectedAnim: 'forwardAirAttack2H' },
  ]) {
    const { state, lorena } = makeFightingFixture(1, 420);
    stepMatch(state, { ...empty, up: true, ...(fwd ? { right: true } : {}) }, empty);
    for (let t = 0; t < 36; t++) stepMatch(state, empty, empty);
    assert.ok(lorena.y < GROUND_Y);

    stepMatch(state, { ...empty, [btn]: true }, empty);
    assert.equal(lorena.state, 'ATTACK');
    assert.equal(lorena.animId, expectedAnim);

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
  }
});

test('Air-to-air Jump Kick (airAttack2) and Jump Heavy Kick (airAttack2H) connect on the first active tick in both facings', () => {
  const empty = createEmptyInput();
  for (const { btn, expectedAnim, expectedDmg } of [
    { btn: 'a2L' as const, expectedAnim: 'airAttack2', expectedDmg: 46 },
    { btn: 'a2M' as const, expectedAnim: 'airAttack2', expectedDmg: 74 },
    { btn: 'a2H' as const, expectedAnim: 'airAttack2H', expectedDmg: 98 },
  ]) {
    for (const facing of [1, -1] as const) {
      const { state, lorena, opp } = makeFightingFixture(facing, 112);
      stepMatch(state, { ...empty, up: true }, { ...empty, up: true });
      for (let t = 0; t < 8; t++) stepMatch(state, empty, empty);
      const startHp = opp.health;
      let hitFrame = -1;
      for (let t = 0; t < 18; t++) {
        stepMatch(state, t === 0 ? { ...empty, [btn]: true } : empty, empty);
        if (opp.health < startHp) {
          hitFrame = lorena.animFrame;
          break;
        }
      }
      assert.equal(lorena.animId, expectedAnim);
      assert.equal(hitFrame, 6);
      assert.equal(startHp - opp.health, expectedDmg);
      if (btn === 'a2L') {
        const spark = state.hitsparks.find(p => p.kind === 'flare');
        assert.ok(spark);
        const scale = SPRITE_BAKE_SCALE / CHARACTERS.lorena.spriteScale;
        const x = 192 + (spark.x - lorena.x) * facing * scale;
        const y = 400 + (spark.y - lorena.y) * scale;
        assert.ok(x >= 311 && x <= 331 && y >= 68 && y <= 94, 'spark on the raised sneaker');
      }
    }
  }
});

test('Forward Jump Kick (forwardAirAttack2) hits overhead beating crouch block and is blocked by stand block in both facings', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) for (const [btn, tick, damage] of [
    ['a2L', 33, 48], ['a2M', 30, 78],
  ] as const) {
    const fwd = facing === 1 ? { right: true } : { left: true };
    const oppBack = facing === 1 ? { right: true } : { left: true };

    // 1. Beats crouch guard (overhead)
    {
      const { state, lorena, opp } = makeFightingFixture(facing, 260);
      const startHp = opp.health;
      stepMatch(state, { ...empty, up: true, ...fwd }, { ...empty, down: true, ...oppBack });
      for (let t = 1; t <= 44; t++) {
        const p1 = t === tick ? { ...empty, [btn]: true } : empty;
        const p2 = { ...empty, down: true, ...oppBack };
        stepMatch(state, p1, p2);
        if (opp.health < startHp) break;
      }
      assert.equal(lorena.animId, 'forwardAirAttack2');
      assert.equal(startHp - opp.health, damage);
    }

    // 2. Blocked cleanly by standing guard
    {
      const { state, opp } = makeFightingFixture(facing, 260);
      const startHp = opp.health;
      let blocked = false;
      stepMatch(state, { ...empty, up: true, ...fwd }, { ...empty, ...oppBack });
      for (let t = 1; t <= 44; t++) {
        const p1 = t === tick ? { ...empty, [btn]: true } : empty;
        const p2 = { ...empty, ...oppBack };
        stepMatch(state, p1, p2);
        if (String(opp.state) === 'BLOCK_STAND') {
          blocked = true;
          break;
        }
      }
      assert.equal(blocked, true);
      assert.equal(opp.health, startHp);
    }
  }
});
