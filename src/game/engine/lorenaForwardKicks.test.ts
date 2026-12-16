import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHARACTERS, CHARACTER_ORDER } from '../characters';
import { buildPose } from '../sprites/poseBuilder';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { getWorldBox } from './combatHelpers';
import { createMatchState, stepMatch } from './simulation';
import { createEmptyInput } from './inputs';

function makeFightingFixture(facing: 1 | -1, distance: number, opponent: keyof typeof CHARACTERS = 'damian') {
  const state = createMatchState('lorena', opponent, 'medium');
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

const flipHolds = [2, 2, 2, 3, 3, 3, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
const flipFrames = flipHolds.flatMap((ticks, frame) => Array<number>(ticks).fill(frame));
const heavyHolds = [4, 3, 3, 3, 6, 2, 1, 2, 1, 2, 1, 2, 1, 1, 1, 2];
const heavyFrames = heavyHolds.flatMap((ticks, frame) => Array<number>(ticks).fill(frame));

test('Lorena forwardAttack2M and forwardAttack2H use 224x216 painted cells', () => {
  const fk = animationFor('lorena', 'forwardAttack2M');
  assert.equal(fk.frameCount, flipHolds.length);
  assert.deepEqual(fk.frameDurations, flipHolds);
  const png = readFileSync('public/assets/animations/lorena/forward-medium-kick-v3.png');
  assert.equal(png.readUInt32BE(16), fk.frameWidth * fk.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), fk.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(fk.frameWidth, 224);
  assert.equal(fk.frameHeight, 216);
  assert.equal(fk.footPivotX, 96);
  assert.equal(fk.footPivotY, 200);

  const nb = animationFor('lorena', 'forwardAttack2H');
  const heavyPng = readFileSync('public/assets/animations/lorena/forward-heavy-kick-v2.png');
  assert.equal(heavyPng.readUInt32BE(16), nb.frameWidth * nb.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(heavyPng.readUInt32BE(20), nb.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(nb.frameCount, heavyHolds.length);
  assert.deepEqual(nb.frameDurations, heavyHolds);
  assert.equal(nb.frameWidth, 224);
  assert.equal(nb.frameHeight, 216);
  assert.equal(nb.footPivotX, 96);
  assert.equal(nb.footPivotY, 200);
});

test('Flip Kick has a complete inspector rig and plants a foot again on tick 27', () => {
  const { frameCount } = animationFor('lorena', 'forwardAttack2M');
  const poses = Array.from({ length: frameCount }, (_, frame) =>
    buildPose('lorena', 'forwardAttack2M', frame, frameCount));
  for (const [tick, frame] of flipFrames.entries()) {
    const pose = poses[frame];
    assert.ok(pose.projectedJoints);
    for (const point of [pose.pelvis, pose.frontHand, pose.backHand, pose.frontFoot, pose.backFoot,
      ...Object.values(pose.projectedJoints)]) {
      assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y), `Missing joint in frame ${frame}`);
    }
    const grounded = tick < 15 || tick >= 26;
    assert.equal(pose.groundFeet, grounded);
    assert.equal(Math.max(pose.frontFoot.y, pose.backFoot.y) === 0, grounded);
  }
});

test('Forward + M. Kick rotates, lands and returns to guard in 30 ticks while neutral/Back keeps attack2M', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const fwdInput = facing === 1 ? { ...empty, right: true, a2M: true } : { ...empty, left: true, a2M: true };
    const backInput = facing === 1 ? { ...empty, left: true, a2M: true } : { ...empty, right: true, a2M: true };

    // Last active tick reaches 54.4 travel + 98.28 heel + 41 Damian hurtbox.
    const { state, lorena, opp } = makeFightingFixture(facing, 194);
    const health = opp.health;
    stepMatch(state, empty, empty);
    const frames: number[] = [];
    for (let t = 0; t < 30; t++) {
      stepMatch(state, t === 0 ? fwdInput : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'forwardAttack2M');
      frames.push(lorena.animFrame);
    }
    assert.deepEqual(frames, flipFrames);
    assert.equal(opp.health, health);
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

test('Flip Kick can connect on each active tick with the spark on the forward sneaker through hitstop', () => {
  const empty = createEmptyInput();
  const meta = animationFor('lorena', 'forwardAttack2M');
  const scale = SPRITE_BAKE_SCALE / CHARACTERS.lorena.spriteScale;
  for (const facing of [1, -1] as const) {
    const kick = { ...empty, right: facing === 1, left: facing === -1, a2M: true };
    for (let tick = 12; tick < 18; tick++) {
      const { state, lorena, opp } = makeFightingFixture(facing, tick === 17 ? 193 : 145);
      const hp = opp.health;
      if (tick > 12) opp.invulnFrames = tick + 1;
      for (let t = 0; t <= tick; t++) {
        assert.equal(opp.health, hp);
        stepMatch(state, t === 0 ? kick : empty, empty);
      }
      const move = lorena.currentMove!;
      assert.deepEqual([move.startup, move.active, move.recovery], [12, 6, 12]);
      assert.equal(hp - opp.health, 80);
      const frame = tick < 15 ? 5 : 6;
      assert.equal(lorena.animFrame, frame);
      const box = getWorldBox(lorena, move.hitbox);
      const spark = state.hitsparks.find(p => p.kind === 'flare');
      assert.ok(spark);
      // Measured in the 448x432 cells. The torso ends well before the ankle.
      const px = (x: number) => meta.footPivotX * SPRITE_BAKE_SCALE + (x - lorena.x) * facing * scale;
      const py = (y: number) => meta.footPivotY * SPRITE_BAKE_SCALE + (y - lorena.y) * scale;
      assert.ok(px(facing === 1 ? box.left : box.right) >= 290);
      assert.ok(px(facing === 1 ? box.right : box.left) <= 354);
      assert.ok(py(box.top) >= 230 && py(box.bottom) <= 264);
      assert.ok(px(spark.x) >= 303 && px(spark.x) <= 353 && py(spark.y) >= 238 && py(spark.y) <= 257);
      for (let i = 0; i < move.hitstop; i++) {
        stepMatch(state, empty, empty);
        assert.equal(lorena.stateFrame, tick);
        assert.equal(lorena.animFrame, frame);
      }
      for (let t = tick + 1; t < 30; t++) {
        stepMatch(state, empty, empty);
        assert.equal(lorena.animId, 'forwardAttack2M');
        assert.equal(lorena.animFrame, flipFrames[t]);
      }
      stepMatch(state, empty, empty);
      assert.equal(lorena.animId, 'idle');
      assert.equal(hp - opp.health, 80);
    }
  }
});

test('Both Flip Kick contact poses beat low guard and respect standing guard across the roster', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const toward = { ...empty, right: facing === 1, left: facing === -1 };
    for (const id of CHARACTER_ORDER) {
      for (const tick of [12, 15]) {
        for (const down of [true, false]) {
          const { state, lorena, opp } = makeFightingFixture(facing, 95, id);
          const hp = opp.health;
          if (tick === 15) opp.invulnFrames = tick + 1;
          for (let t = 0; t <= tick; t++) {
            stepMatch(state, t === 0 ? { ...toward, a2M: true } : empty, { ...toward, down });
          }
          assert.equal(lorena.animFrame, tick === 12 ? 5 : 6);
          assert.equal(opp.state, down ? 'HITSTUN' : 'BLOCK_STAND');
          assert.equal(hp - opp.health, down ? 80 : 0);
        }
      }
    }
  }
});

test('Forward + H. Kick lands and turns into guard in 35 ticks while neutral/Back keeps attack2H', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const fwdInput = facing === 1 ? { ...empty, right: true, a2H: true } : { ...empty, left: true, a2H: true };
    const backInput = facing === 1 ? { ...empty, left: true, a2H: true } : { ...empty, right: true, a2H: true };

    const { state, lorena } = makeFightingFixture(facing, 380);
    stepMatch(state, empty, empty);
    const frames: number[] = [];
    for (let t = 0; t < 35; t++) {
      stepMatch(state, t === 0 ? fwdInput : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'forwardAttack2H');
      frames.push(lorena.animFrame);
    }
    assert.deepEqual(frames, heavyFrames);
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

test('Neck Breaker Kick holds the dive through hitstop and completes recovery after any active tick', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const kick = { ...empty, right: facing === 1, left: facing === -1, a2H: true };
    for (let tick = 13; tick < 19; tick++) {
      const { state, lorena, opp } = makeFightingFixture(facing, 190);
      const hp = opp.health;
      opp.invulnFrames = tick + 1;
      for (let t = 0; t <= tick; t++) {
        assert.equal(opp.health, hp);
        stepMatch(state, t === 0 ? kick : empty, empty);
      }
      const move = lorena.currentMove!;
      assert.deepEqual([move.startup, move.active, move.recovery, move.hitstop], [13, 6, 16, 9]);
      assert.equal(opp.state, 'KNOCKDOWN');
      assert.equal(hp - opp.health, 112);
      assert.equal(lorena.animFrame, 4);
      for (let i = 0; i < move.hitstop; i++) {
        stepMatch(state, empty, empty);
        assert.equal(lorena.stateFrame, tick);
        assert.equal(lorena.animFrame, 4);
      }
      for (let t = tick + 1; t < 35; t++) {
        stepMatch(state, empty, empty);
        assert.equal(lorena.animId, 'forwardAttack2H');
        assert.equal(lorena.animFrame, heavyFrames[t]);
      }
      stepMatch(state, empty, empty);
      assert.equal(lorena.animId, 'idle');
      assert.equal(hp - opp.health, 112);
    }
  }
});

test('Flip Kick hits overhead against crouch guard on frame 5 and Neck Breaker hits knockdown on frame 4', () => {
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
    assert.equal(fkHitFrame, 5);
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
