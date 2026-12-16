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

test('Stomp Kick keeps the heel planted through compression and folds into the jump tuck', () => {
  const meta = animationFor('lorena', 'stompKick');
  assert.equal(meta.frameCount, 17);
  assert.equal(meta.frameWidth, 192);
  assert.equal(meta.frameHeight, 200);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 184);

  const png = readPngDims('public/assets/animations/lorena/stomp-kick-v2.png');
  assert.equal(png.width, 192 * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.height, 200 * SPRITE_BAKE_SCALE);
  const poses = Array.from({ length: meta.frameCount }, (_, i) => buildPose('lorena', 'stompKick', i, meta.frameCount));
  assert.ok(poses.every(p => !p.groundFeet));
  assert.deepEqual(poses[0], poses[14]);
  for (let i = 1; i <= 5; i++) assert.ok(poses[i].frontFoot.y > poses[i - 1].frontFoot.y);
  for (let i = 5; i <= 7; i++) assert.deepEqual(poses[i].frontFoot, poses[8].frontFoot);
  assert.ok(poses[8].pelvis.y > poses[7].pelvis.y + 7);
  assert.ok(poses[9].pelvis.y > poses[8].pelvis.y);
  for (let i = 10; i <= 13; i++) {
    assert.ok(poses[i].projectedJoints!.farKnee.y < poses[i - 1].projectedJoints!.farKnee.y);
    assert.ok(poses[i].frontFoot.y < poses[i - 1].frontFoot.y);
  }
});

test('Airborne Down + M. Kick (S + I) triggers stompKick synced [5, 11, 8] in neutral, back, and forward jumps', () => {
  const empty = createEmptyInput();
  const expectedVx = CHARACTERS.lorena.jumpVelocityX;

  for (const facing of [1, -1] as const) {
    for (const dir of ['neutral', 'back', 'forward'] as const) {
      const { state, lorena } = makeFightingFixture(facing, 420);
      const jumpDir =
        dir === 'forward'
          ? facing === 1
            ? { right: true }
            : { left: true }
          : dir === 'back'
            ? facing === 1
              ? { left: true }
              : { right: true }
            : {};
      stepMatch(state, { ...empty, up: true, ...jumpDir }, empty);
      for (let t = 0; t < 4; t++) stepMatch(state, empty, empty);

      const sequence = [0, 1, 2, 3, 4, 5, 5, 5, 6, 6, 6, 6, 6, 7, 7, 7, 10, 11, 12, 13, 14, 14,
        ...(dir === 'forward' ? [15, 16] : [14, 14])];
      for (let t = 0; t < 24; t++) {
        stepMatch(
          state,
          t === 0 ? { ...empty, down: true, a2M: true } : empty,
          empty,
        );
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'stompKick');
        assert.equal(lorena.animFrame, sequence[t]);
      }
      const move = lorena.currentMove!;
      assert.deepEqual([move.startup, move.active, move.recovery], [5, 11, 8]);
      assert.deepEqual(move.hitbox, { x: -26, y: -76, w: 54, h: 82 });
      assert.equal(lorena.moveHasHit, false);

      stepMatch(state, empty, empty);
      assert.equal(lorena.state, 'JUMP');
      if (dir === 'forward') {
        assert.equal(lorena.animId, 'forwardJump');
        assert.equal(lorena.animFrame, 18);
        assert.equal(lorena.vx, facing * expectedVx);
      } else {
        assert.equal(lorena.animId, 'neutralJump');
        assert.equal(lorena.vx, dir === 'back' ? -facing * expectedVx : 0);
      }
    }
  }
});

test('Every active tick can start a single stomp, freeze on the sneaker and rebound immediately', () => {
  const empty = createEmptyInput();
  const scale = CHARACTERS.lorena.spriteScale;
  for (const facing of [1, -1] as const) {
    for (let contact = 5; contact < 16; contact++) {
      const { state, lorena, opp } = makeFightingFixture(facing, 140);
      const hp = opp.health;
      stepMatch(state, { ...empty, up: true, left: facing < 0, right: facing > 0 }, empty);
      for (let i = 1; i < 16; i++) stepMatch(state, empty, empty);
      for (let t = 0; t <= contact; t++) {
        opp.invulnFrames = t < contact ? 2 : 0;
        stepMatch(state, t ? empty : { ...empty, down: true, a2M: true }, empty);
      }
      assert.equal(hp - opp.health, 56, `contact on tick ${contact + 1}`);
      assert.equal(lorena.animFrame, 8);
      assert.equal(lorena.vy, -10.8);
      const foot = buildPose('lorena', 'stompKick', lorena.animFrame, 17).frontFoot;
      const spark = state.hitsparks.find(p => p.kind === 'flare')!;
      const box = getWorldBox(lorena, lorena.currentMove!.hitbox);
      assert.ok(spark.x >= box.left && spark.x <= box.right && spark.y >= box.top && spark.y <= box.bottom);
      assert.ok(Math.abs(spark.x - lorena.x - facing * foot.x * scale) < 1);
      assert.ok(Math.abs(spark.y - lorena.y - foot.y * scale) < 1);
      const y = lorena.y;
      assert.equal(state.hitstopFrames, 6);
      for (let i = 0; i < 6; i++) {
        stepMatch(state, empty, empty);
        assert.equal(lorena.animFrame, 8);
        assert.equal(lorena.y, y);
      }
      for (let frame = 9; frame <= 14; frame++) {
        stepMatch(state, empty, empty);
        assert.equal(lorena.animFrame, frame);
        assert.ok(lorena.y < y);
      }
      assert.equal(hp - opp.health, 56);
    }
  }
});

test('Airborne Down + L. Kick or H. Kick still trigger regular jump kicks instead of stompKick', () => {
  const empty = createEmptyInput();
  const cases = [
    { fwd: false, btn: 'a2L' as const, expected: 'airAttack2' },
    { fwd: false, btn: 'a2H' as const, expected: 'airAttack2H' },
    { fwd: true, btn: 'a2L' as const, expected: 'forwardAirAttack2' },
    { fwd: true, btn: 'a2H' as const, expected: 'forwardAirAttack2H' },
  ];

  for (const c of cases) {
    const { state, lorena } = makeFightingFixture(1, 420);
    stepMatch(state, { ...empty, up: true, ...(c.fwd ? { right: true } : {}) }, empty);
    for (let t = 0; t < 4; t++) stepMatch(state, empty, empty);

    stepMatch(state, { ...empty, down: true, [c.btn]: true }, empty);
    assert.equal(lorena.state, 'ATTACK');
    assert.equal(lorena.animId, c.expected);
  }
});

test('A falling neutral or backward miss opens the tuck without ending recovery early', () => {
  const empty = createEmptyInput();
  for (const left of [false, true]) {
    const { state, lorena } = makeFightingFixture(1, 420);
    stepMatch(state, { ...empty, up: true, left }, empty);
    for (let t = 1; t < 12; t++) stepMatch(state, empty, empty);
    stepMatch(state, { ...empty, down: true, a2M: true }, empty);
    for (let t = 1; t < 22; t++) stepMatch(state, empty, empty);
    assert.equal(lorena.animFrame, 14);
    for (const frame of [9, 10]) {
      stepMatch(state, empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'neutralJump');
      assert.equal(lorena.animFrame, frame);
    }
    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'JUMP');
  }
});

test('Late stompKick cancels immediately into jumpLand on touchdown', () => {
  const empty = createEmptyInput();
  for (const fwd of [false, true]) {
    const { state, lorena } = makeFightingFixture(1, 420);
    stepMatch(state, { ...empty, up: true, ...(fwd ? { right: true } : {}) }, empty);
    for (let t = 0; t < 36; t++) stepMatch(state, empty, empty);
    assert.ok(lorena.y < GROUND_Y);

    stepMatch(state, { ...empty, down: true, a2M: true }, empty);
    assert.equal(lorena.state, 'ATTACK');
    assert.equal(lorena.animId, 'stompKick');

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

test('Stomp Kick hits overhead beating crouch block and rebounds upward on both hit and stand block in both facings', () => {
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    const fwd = facing === 1 ? { right: true } : { left: true };
    const oppBack = facing === 1 ? { right: true } : { left: true };

    // 1. Overhead hit vs crouch block + upward bounce
    {
      const { state, lorena, opp } = makeFightingFixture(facing, 200);
      const startHp = opp.health;
      let hitVy: number | null = null;
      stepMatch(state, { ...empty, up: true, ...fwd }, { ...empty, down: true, ...oppBack });
      for (let t = 1; t <= 46; t++) {
        const p1 = t === 28 ? { ...empty, down: true, a2M: true } : empty;
        const p2 = { ...empty, down: true, ...oppBack };
        stepMatch(state, p1, p2);
        if (opp.health < startHp) {
          hitVy = lorena.vy;
          break;
        }
      }
      assert.equal(lorena.animId, 'stompKick');
      assert.equal(startHp - opp.health, 56);
      assert.ok(hitVy !== null && hitVy === -10.8, `Expected bounceVy -10.8 on hit, got ${hitVy}`);
    }

    // 2. Blocked by standing guard (0 dmg) + STILL rebounds upward
    {
      const { state, lorena, opp } = makeFightingFixture(facing, 200);
      const startHp = opp.health;
      let blockVy: number | null = null;
      stepMatch(state, { ...empty, up: true, ...fwd }, empty);
      for (let t = 1; t <= 46; t++) {
        const p1 = t === 28 ? { ...empty, down: true, a2M: true } : empty;
        const p2 = t >= 26 ? { ...empty, ...oppBack } : empty;
        stepMatch(state, p1, p2);
        if (String(opp.state) === 'BLOCK_STAND') {
          blockVy = lorena.vy;
          break;
        }
      }
      assert.equal(opp.health, startHp);
      assert.equal(lorena.animFrame, 8);
      assert.equal(state.hitstopFrames, 4);
      for (let i = 0; i < 5; i++) stepMatch(state, empty, empty);
      assert.equal(lorena.animFrame, 9);
      assert.ok(blockVy !== null && blockVy === -10.8, `Expected bounceVy -10.8 on block, got ${blockVy}`);
    }
  }
});

test('Stomp Kick bounce gives enough air time to chain a second mid-air stompKick', () => {
  const empty = createEmptyInput();
  const { state, lorena, opp } = makeFightingFixture(1, 200);
  const startHp = opp.health;

  stepMatch(state, { ...empty, up: true, right: true }, empty);
  let hitTick = -1;
  for (let t = 1; t <= 46; t++) {
    const p1 = t === 28 ? { ...empty, down: true, a2M: true } : empty;
    stepMatch(state, p1, empty);
    if (opp.health < startHp) {
      hitTick = t;
      break;
    }
  }
  assert.ok(hitTick > 0, 'First stomp kick should connect');
  assert.equal(lorena.vy, -10.8);

  // Wait out hitstop + remaining attack frames until Lorena returns to JUMP while airborne
  let recoveredAirborne = false;
  for (let t = 0; t < 40; t++) {
    stepMatch(state, empty, empty);
    if (String(lorena.state) === 'JUMP' && lorena.y < GROUND_Y) {
      recoveredAirborne = true;
      break;
    }
  }
  assert.equal(recoveredAirborne, true, 'Lorena should recover mid-air after bouncing');

  // Re-enter stompKick mid-air off the rebound
  stepMatch(state, { ...empty, down: true, a2M: true }, empty);
  assert.equal(lorena.state, 'ATTACK');
  assert.equal(lorena.animId, 'stompKick');
});
