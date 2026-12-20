import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHARACTERS } from '../characters';
import { buildPose } from '../sprites/poseBuilder';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { MoveButton } from '../types';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

function makeFightingFixture(
  facing: 1 | -1,
  distance: number,
  p2Char: 'damian' | 'soy' = 'damian'
) {
  const state = createMatchState('lorena', p2Char, 'medium');
  state.phase = 'FIGHTING';
  state.fighters.forEach((f) => {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  });
  const [lorena, opp] = state.fighters;
  lorena.x = facing === 1 ? 260 : 700;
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

function inputQcfPunch(
  state: ReturnType<typeof createMatchState>,
  facing: 1 | -1,
  btn: Extract<MoveButton, 'a1L' | 'a1M' | 'a1H'>,
  p2Input = createEmptyInput()
) {
  const empty = createEmptyInput();
  const fwd = facing === 1 ? { right: true } : { left: true };
  stepMatch(state, { ...empty, down: true }, p2Input);
  stepMatch(state, { ...empty, down: true, ...fwd }, p2Input);
  stepMatch(state, { ...empty, ...fwd, [btn]: true }, p2Input);
}

test('Kikouken fits its 2x sheet and keeps a planted foot through the arch, release and recoil', () => {
  const meta = animationFor('lorena', 'special1');
  assert.equal(meta.frameCount, 19);
  assert.equal(meta.frameWidth, 224);
  assert.equal(meta.frameHeight, 216);
  assert.equal(meta.footPivotX, 112);
  assert.equal(meta.footPivotY, 200);
  assert.equal(meta.frameDurations?.length, meta.frameCount);
  assert.equal(meta.frameDurations?.reduce((sum, ticks) => sum + ticks, 0), 35);

  const png = readPngDims('public/assets/animations/lorena/kikouken-v3.png');
  assert.equal(png.width, meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.height, meta.frameHeight * SPRITE_BAKE_SCALE);

  const poses = Array.from({ length: meta.frameCount }, (_, i) => buildPose('lorena', 'special1', i, meta.frameCount));
  for (const pose of poses) {
    assert.ok(pose.groundFeet);
    assert.deepEqual(pose.backFoot, poses[0].backFoot);
    assert.equal(pose.backFoot.y, 0);
    assert.equal(pose.smear?.kind, undefined);
  }
  assert.ok(poses[5].torsoLean < 0 && poses[5].frontFoot.y < -50);
  assert.ok(poses[8].backHand.y < poses[8].projectedJoints!.head.y);
  assert.ok(poses.slice(8).every(p => p.frontFoot.y === 0));
  assert.ok(poses[11].handOpenFront && poses[11].handOpenBack);
  assert.ok(poses[13].projectedJoints!.nearElbow.y > poses[11].projectedJoints!.nearElbow.y);
  assert.ok(poses[15].backHand.x < poses[11].backHand.x - 35);
  assert.ok(!poses[18].handOpenFront && poses[18].torsoLean < poses[11].torsoLean);

  // Damian uses the painted Bouncer Barge. Dylan still uses the default.
  for (const [other, width, height] of [['damian', 248, 224], ['dylan', 192, 200]] as const) {
    const otherMeta = animationFor(other, 'special1');
    assert.equal(otherMeta.frameCount, 6);
    assert.equal(otherMeta.frameWidth, width);
    assert.equal(otherMeta.frameHeight, height);
  }
});

test('QCF + J/K/L launches on tick 13, recoils and returns to IDLE on both sides', () => {
  const empty = createEmptyInput();
  const timeline = [
    0, 1, 2, 3, 4, 5, 5, 6, 7, 8, 9, 10,
    11, 11, 11, 12, 12, 13, 13, 13, 14, 14, 14, 15, 15, 15,
    16, 16, 16, 17, 17, 17, 18, 18, 18,
  ];
  const variants = [
    { btn: 'a1L' as const, speed: 5.4, lifetime: 58 },
    { btn: 'a1M' as const, speed: 7.2, lifetime: 76 },
    { btn: 'a1H' as const, speed: 9.2, lifetime: 96 },
  ];

  for (const facing of [1, -1] as const) {
    for (const v of variants) {
      const { state, lorena } = makeFightingFixture(facing, 420);
      inputQcfPunch(state, facing, v.btn);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'special1');
      assert.equal(lorena.currentMove?.name, 'Kikouken');

      const meta = animationFor('lorena', 'special1');
      const scale = SPRITE_BAKE_SCALE / CHARACTERS.lorena.spriteScale;
      for (let t = 0; t < 35; t++) {
        assert.equal(lorena.animId, 'special1');
        assert.equal(lorena.animFrame, timeline[t], `tick ${t + 1}`);
        assert.equal(state.projectiles.length, t < 12 ? 0 : 1);
        if (t === 12) {
          const orb = state.projectiles[0]!;
          assert.equal(orb.vx, v.speed * facing);
          assert.equal(orb.framesLeft, v.lifetime - 1);
          // Undo the first tick of travel to compare the launch point with the painted palm.
          const x = meta.footPivotX * SPRITE_BAKE_SCALE + (orb.x - orb.vx - lorena.x) * facing * scale;
          const y = meta.footPivotY * SPRITE_BAKE_SCALE + (orb.y - lorena.y) * scale;
          assert.ok(Math.abs(x - 365) <= 2 && Math.abs(y - 197) <= 2, `launch at (${x}, ${y})`);
        }
        stepMatch(state, empty, empty);
      }

      assert.equal(String(lorena.state), 'IDLE');
      assert.equal(String(lorena.animId), 'idle');
    }
  }
});

test('Lorena limits active Kikouken orbs to one on screen and triggers hitstun, chip block, and fireball clash cleanly', () => {
  const empty = createEmptyInput();

  // 1. One active orb on screen -> QCF + Punch falls back to normal punch
  {
    const { state, lorena } = makeFightingFixture(1, 500);
    inputQcfPunch(state, 1, 'a1L');
    for (let t = 0; t < 40 && String(lorena.state) === 'ATTACK'; t++) {
      stepMatch(state, empty, empty);
    }
    assert.equal(state.projectiles.length, 1);
    inputQcfPunch(state, 1, 'a1M');
    assert.notEqual(String(lorena.animId), 'special1');
    assert.equal(state.projectiles.length, 1);
  }

  // 2. Unblocked hitstun & guarded chip block
  for (const guarding of [false, true]) {
    const { state, opp } = makeFightingFixture(1, 260);
    const guardInput = guarding ? { ...empty, right: true } : empty;
    const startHp = opp.health;
    inputQcfPunch(state, 1, 'a1H', guardInput);

    let reacted = false;
    for (let t = 0; t < 60; t++) {
      stepMatch(state, empty, guardInput);
      if (guarding && String(opp.state) === 'BLOCK_STAND') {
        reacted = true;
        break;
      }
      if (!guarding && String(opp.state) === 'HITSTUN') {
        reacted = true;
        break;
      }
    }
    assert.equal(reacted, true, `expected opp to react cleanly when guarding=${guarding}`);
    assert.equal(startHp - opp.health, guarding ? 14 : 78);
  }

  // 3. Fireball clash vs Soy Hadouken
  {
    const { state } = makeFightingFixture(1, 320, 'soy');
    const p1Down = { ...empty, down: true };
    const p1Df = { ...empty, down: true, right: true };
    const p1FwdP = { ...empty, right: true, a1M: true };
    const p2Down = { ...empty, down: true };
    const p2Df = { ...empty, down: true, left: true };
    const p2FwdP = { ...empty, left: true, a1M: true };

    stepMatch(state, p1Down, p2Down);
    stepMatch(state, p1Df, p2Df);
    stepMatch(state, p1FwdP, p2FwdP);

    let clashed = false;
    let sawBoth = false;
    for (let t = 0; t < 50; t++) {
      stepMatch(state, empty, empty);
      if (state.projectiles.length === 2) sawBoth = true;
      if (sawBoth && state.projectiles.length === 0) {
        clashed = true;
        break;
      }
    }
    assert.equal(clashed, true, 'Kikouken and Hadouken should clash and cancel out cleanly');
  }
});
