import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHARACTERS } from '../characters';
import { buildPose } from '../sprites/poseBuilder';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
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

const lightHolds = [1, 1, 1, 1, 4, 2, 2, 1, 1, 1, 1];
const lightFrames = lightHolds.flatMap((ticks, frame) => Array<number>(ticks).fill(frame));

const mediumHolds = [1, 1, 2, 2, 1, 4, 2, 3, 2, 2, 2, 1, 1];
const mediumFrames = mediumHolds.flatMap((ticks, frame) => Array<number>(ticks).fill(frame));

test('Lorena standing light and medium kicks use matching painted cell dimensions', () => {
  for (const animId of ['attack2L', 'attack2M'] as const) {
    const meta = animationFor('lorena', animId);
    const holds = animId === 'attack2L' ? lightHolds : mediumHolds;
    assert.equal(meta.frameCount, holds.length);
    assert.deepEqual(meta.frameDurations, holds);
    assert.equal(meta.frameWidth, 224);
    assert.equal(meta.frameHeight, 216);
    assert.equal(meta.footPivotX, 96);
    assert.equal(meta.footPivotY, 200);
    const file = animId === 'attack2L' ? 'light-kick-v3.png' : 'medium-kick-v3.png';
    const png = readFileSync('public/assets/animations/lorena/' + file);
    assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
    assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  }
});

test('Standing light kick lifts and lowers the front foot while the supporting foot pivots in place', () => {
  const { frameCount } = animationFor('lorena', 'attack2L');
  const poses = Array.from({ length: frameCount }, (_, f) => buildPose('lorena', 'attack2L', f, frameCount));
  for (const [i, pose] of poses.entries()) {
    assert.ok(pose.projectedJoints);
    assert.equal(pose.groundFeet, true);
    assert.equal(pose.backFoot.y, 0);
    if (i !== 4) assert.equal(pose.backFoot.x, poses[0].backFoot.x);
    if (i === 0) continue;
    const dy = pose.frontFoot.y - poses[i - 1].frontFoot.y;
    assert.ok(i <= 4 ? dy < 0 : dy > 0, `shoe height at frame ${i}`);
  }
});

test('Lorena standing L. Kick raises the knee over four ticks and finishes in guard in both facings', () => {
  const move = CHARACTERS.lorena.moves.a2L;
  const totalTicks = move.startup + move.active + move.recovery;
  assert.equal(move.startup, 4);
  assert.equal(move.active, 4);
  assert.equal(move.recovery, 8);
  assert.equal(move.hitLevel, 'mid');

  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 320);
    const empty = createEmptyInput();
    stepMatch(state, empty, empty);

    for (let t = 0; t < totalTicks; t++) {
      stepMatch(state, t === 0 ? { ...empty, a2L: true } : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'attack2L');
      assert.equal(lorena.animFrame, lightFrames[t]);
      assert.equal(lorena.x, 500);
    }

    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'IDLE');
    assert.equal(lorena.animId, 'idle');
  }
});

test('Standing medium kick turns the grounded ankle out and back as the raised shoe follows the high arc', () => {
  const { frameCount } = animationFor('lorena', 'attack2M');
  const poses = Array.from({ length: frameCount }, (_, f) => buildPose('lorena', 'attack2M', f, frameCount));
  for (const [i, pose] of poses.entries()) {
    assert.ok(pose.projectedJoints);
    assert.equal(pose.groundFeet, true);
    assert.equal(pose.backFoot.y, 0);
    if (!i) continue;
    const dx = pose.backFoot.x - poses[i - 1].backFoot.x;
    const dy = pose.frontFoot.y - poses[i - 1].frontFoot.y;
    assert.ok(i <= 5 ? dy < 0 : dy > 0, `shoe height at frame ${i}`);
    assert.ok(i <= 5 ? dx >= 0 : dx <= 0, `pivot at frame ${i}`);
    assert.ok(Math.abs(dx) <= 8);
  }
  assert.ok(poses[5].backFoot.x > poses[0].backFoot.x);
  assert.deepEqual(poses.at(-1)?.backFoot, poses[0].backFoot);
});

test('Standing medium kick extends on ticks 8-11 and recovers in place in both facings', () => {
  const move = CHARACTERS.lorena.moves.a2M;
  const totalTicks = move.startup + move.active + move.recovery;
  assert.equal(move.startup, 7);
  assert.equal(move.active, 4);
  assert.equal(move.recovery, 13);

  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 320);
    const empty = createEmptyInput();
    stepMatch(state, empty, empty);

    for (let t = 0; t < totalTicks; t++) {
      stepMatch(state, t === 0 ? { ...empty, a2M: true } : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'attack2M');
      assert.equal(lorena.animFrame, mediumFrames[t]);
      assert.equal(lorena.x, 500);
    }

    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'IDLE');
    assert.equal(lorena.animId, 'idle');
  }
});

for (const [button, frames, strike, damage] of [
  ['a2L', lightFrames, 4, 44],
  ['a2M', mediumFrames, 5, 75],
] as const) {
  test(`Standing ${button} holds extension through hitstop on any active tick`, () => {
    const move = CHARACTERS.lorena.moves[button];
    const empty = createEmptyInput();
    for (const facing of [1, -1] as const) {
      for (let contact = move.startup; contact < move.startup + move.active; contact++) {
        const { state, lorena, opp } = makeFightingFixture(facing, 100);
        const hp = opp.health;
        if (contact > move.startup) opp.invulnFrames = contact + 1;
        for (let t = 0; t <= contact; t++) {
          assert.equal(opp.health, hp);
          stepMatch(state, t === 0 ? { ...empty, [button]: true } : empty, empty);
        }
        assert.equal(hp - opp.health, damage);
        assert.equal(lorena.animFrame, strike);
        for (let t = 0; t < move.hitstop; t++) {
          stepMatch(state, empty, empty);
          assert.equal(lorena.stateFrame, contact);
          assert.equal(lorena.animFrame, strike);
        }
        for (let t = contact + 1; t < frames.length; t++) {
          stepMatch(state, empty, empty);
          assert.equal(lorena.animFrame, frames[t]);
        }
        stepMatch(state, empty, empty);
        assert.equal(lorena.animId, 'idle');
        assert.equal(hp - opp.health, damage);
      }
    }
  });
}

test('Lorena standing L. Kick and M. Kick connect at full extension at mid and tip range in both facings', () => {
  for (const spec of [
    { button: 'a2L' as const, anim: 'attack2L' as const, distances: [100, 128] },
    { button: 'a2M' as const, anim: 'attack2M' as const, distances: [95, 120] },
  ]) {
    const move = CHARACTERS.lorena.moves[spec.button];
    const totalTicks = move.startup + move.active + move.recovery;

    for (const facing of [1, -1] as const) {
      for (const distance of spec.distances) {
        const { state, lorena, opp } = makeFightingFixture(facing, distance);
        const startHp = opp.health;
        const empty = createEmptyInput();
        let hitFrame = -1;

        for (let t = 0; t < totalTicks + 2; t++) {
          stepMatch(state, t === 0 ? { ...empty, [spec.button]: true } : empty, empty);
          if (opp.health < startHp && hitFrame < 0) {
            hitFrame = lorena.animFrame;
            break;
          }
        }
        assert.equal(lorena.animId, spec.anim);
        assert.equal(startHp - opp.health, move.damage);
        assert.equal(hitFrame, spec.button === 'a2L' ? 4 : 5);
      }
    }
  }
});

for (const facing of [1, -1] as const) {
  test(`Lorena chains light to medium to heavy kick on hit facing ${facing}`, () => {
    const { state, lorena, opp } = makeFightingFixture(facing, 95);
    const startHp = opp.health;
    const empty = createEmptyInput();
    const a2L = CHARACTERS.lorena.moves.a2L;
    const a2M = CHARACTERS.lorena.moves.a2M;

    for (let t = 0; t < 12; t++) {
      stepMatch(state, t === 0 ? { ...empty, a2L: true } : empty, empty);
      if (opp.health < startHp) break;
    }
    assert.equal(lorena.moveHasHit, true);

    let canceledToM = false;
    for (let t = 0; t < 10; t++) {
      stepMatch(state, t === 0 ? { ...empty, a2M: true } : empty, empty);
      if (lorena.animId === 'attack2M') {
        canceledToM = true;
        break;
      }
    }
    assert.equal(canceledToM, true);

    const hpBeforeM = opp.health;
    for (let t = 0; t < a2M.startup + a2M.active + 6; t++) {
      stepMatch(state, empty, empty);
      if (opp.health < hpBeforeM) break;
    }
    assert.equal(lorena.moveHasHit, true);
    assert.equal(startHp - opp.health, a2L.damage + Math.round(a2M.damage * 0.9));

    let canceledToH = false;
    for (let t = 0; t < 10; t++) {
      stepMatch(state, t === 0 ? { ...empty, a2H: true } : empty, empty);
      if (lorena.animId === 'attack2H') {
        canceledToH = true;
        break;
      }
    }
    assert.equal(canceledToH, true);
  });
}
