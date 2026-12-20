import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { MoveButton } from '../types';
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

function inputQcbKick(
  state: ReturnType<typeof createMatchState>,
  facing: 1 | -1,
  btn: Extract<MoveButton, 'a2L' | 'a2M' | 'a2H'>,
  p2Input = createEmptyInput()
) {
  const empty = createEmptyInput();
  const back = facing === 1 ? { left: true } : { right: true };
  stepMatch(state, { ...empty, down: true }, p2Input);
  stepMatch(state, { ...empty, down: true, ...back }, p2Input);
  stepMatch(state, { ...empty, ...back, [btn]: true }, p2Input);
}

test('Lorena Hyaku Retsu Kyaku (special2) metadata matches the 16-frame 2x PNG atlas without altering other fighters', () => {
  const meta = animationFor('lorena', 'special2');
  assert.equal(meta.frameCount, 16);
  assert.equal(meta.frameWidth, 224);
  assert.equal(meta.frameHeight, 216);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 200);

  const png = readPngDims('public/assets/animations/lorena/hyaku-retsu-kyaku-v3.png');
  assert.equal(png.width, 224 * SPRITE_BAKE_SCALE * 16);
  assert.equal(png.height, 216 * SPRITE_BAKE_SCALE);

  for (const [other, frames, width, height] of [['damian', 5, 224, 224], ['dylan', 10, 256, 232]] as const) {
    const otherMeta = animationFor(other, 'special2');
    assert.equal(otherMeta.frameCount, frames);
    assert.equal(otherMeta.frameWidth, width);
    assert.equal(otherMeta.frameHeight, height);
  }
});

test('QCB + L/M/H Kick triggers Hyaku Retsu Kyaku, visits all 16 painted frames, scales speed, stays planted, and returns to IDLE', () => {
  const empty = createEmptyInput();
  const variants = [
    { btn: 'a2L' as const, maxHits: 4, totalTicks: 47, speed: 3 },
    { btn: 'a2M' as const, maxHits: 5, totalTicks: 50, speed: 2 },
    { btn: 'a2H' as const, maxHits: 6, totalTicks: 52, speed: 1.5 },
  ];

  for (const facing of [1, -1] as const) {
    for (const v of variants) {
      const { state, lorena } = makeFightingFixture(facing, 420);
      inputQcbKick(state, facing, v.btn);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'special2');
      assert.equal(lorena.currentMove?.name, 'Hyaku Retsu Kyaku');
      assert.equal(lorena.currentMove?.maxHits, v.maxHits);
      assert.equal(lorena.currentMove?.animTicksPerFrame, v.speed);

      const startX = lorena.x;
      const seenFrames = new Set<number>([lorena.animFrame]);
      for (let t = 1; t < v.totalTicks; t++) {
        stepMatch(state, empty, empty);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'special2');
        assert.equal(lorena.x, startX);
        if (t >= v.totalTicks - lorena.currentMove!.recovery) assert.ok(lorena.animFrame >= 9);
        seenFrames.add(lorena.animFrame);
      }
      assert.equal(lorena.animFrame, 15);
      assert.deepEqual([...seenFrames].sort((a, b) => a - b), Array.from({ length: 16 }, (_, i) => i));

      stepMatch(state, empty, empty);
      assert.equal(String(lorena.state), 'IDLE');
      assert.equal(lorena.animId, 'idle');
    }
  }
});

test('Lightning Kicks resynchronizes the extensions when the opponent enters range late', () => {
  const empty = createEmptyInput();
  const { state, lorena, opp } = makeFightingFixture(1, 300);
  inputQcbKick(state, 1, 'a2M');
  for (let t = 0; t < 8; t++) stepMatch(state, empty, empty);
  assert.equal(lorena.moveHitCount, 0);
  opp.x = lorena.x + 90;
  const contacts: number[] = [];
  for (let t = 0; t < 100 && lorena.state === 'ATTACK'; t++) {
    stepMatch(state, empty, empty);
    if (lorena.moveHitCount > contacts.length) contacts.push(lorena.animFrame);
  }
  assert.deepEqual(contacts, [5, 6, 7, 6, 5]);
});

test('Classic SF2 rapid Kick tapping (4 presses) triggers Hyaku Retsu Kyaku and resets cleanly without double-firing', () => {
  const empty = createEmptyInput();
  for (const { btn, expectedHits } of [
    { btn: 'a2L' as const, expectedHits: 4 },
    { btn: 'a2M' as const, expectedHits: 5 },
    { btn: 'a2H' as const, expectedHits: 6 },
  ]) {
    const { state, lorena } = makeFightingFixture(1, 420);
    // 3 rapid taps must NOT trigger special2 yet
    for (let tap = 0; tap < 3; tap++) {
      stepMatch(state, { ...empty, [btn]: true }, empty);
      stepMatch(state, empty, empty);
      stepMatch(state, empty, empty);
      assert.notEqual(lorena.animId, 'special2');
    }
    // 4th rapid tap buffers/triggers special2 with matching button strength
    stepMatch(state, { ...empty, [btn]: true }, empty);
    let enteredSpecial2 = lorena.animId === 'special2';
    for (let t = 0; t < 40 && !enteredSpecial2; t++) {
      stepMatch(state, empty, empty);
      if (String(lorena.animId) === 'special2') enteredSpecial2 = true;
    }
    assert.equal(enteredSpecial2, true, `Expected rapid ${btn} x4 to enter special2`);
    assert.equal(lorena.currentMove?.maxHits, expectedHits);
    assert.equal(lorena.kickMashCount, 0);

    // Wait for move to finish, then confirm a single kick tap triggers a normal kick (not special2 again)
    for (let t = 0; t < 65; t++) {
      stepMatch(state, empty, empty);
      if (String(lorena.state) === 'IDLE') break;
    }
    assert.equal(String(lorena.state), 'IDLE');
    stepMatch(state, { ...empty, [btn]: true }, empty);
    assert.notEqual(lorena.animId, 'special2');
  }
});

test('Hyaku Retsu Kyaku true-combos all L(4)/M(5)/H(6) hits with strong final-hit pushback in both facings', () => {
  const empty = createEmptyInput();
  const cases = [
    { btn: 'a2L' as const, hits: 4, totalDmg: 104 },
    { btn: 'a2M' as const, hits: 5, totalDmg: 120 },
    { btn: 'a2H' as const, hits: 6, totalDmg: 132 },
  ];

  for (const facing of [1, -1] as const) {
    for (const c of cases) {
      const { state, lorena, opp } = makeFightingFixture(facing, 90);
      const startHp = opp.health;
      let maxCombo = 0;
      let finalHitVx = 0;
      let prevHits = 0;

      inputQcbKick(state, facing, c.btn);
      assert.equal(lorena.animId, 'special2');

      for (let t = 0; t < 120; t++) {
        stepMatch(state, empty, empty);
        if (lorena.comboCount > maxCombo) maxCombo = lorena.comboCount;
        if (lorena.moveHitCount > prevHits) {
          assert.equal(lorena.animFrame, [5, 6, 7, 6, 5, 7][prevHits]);
        }
        if (lorena.moveHitCount === c.hits && prevHits < c.hits) {
          finalHitVx = Math.abs(opp.vx);
        }
        prevHits = lorena.moveHitCount;
        if (String(lorena.state) === 'IDLE') break;
      }

      assert.equal(startHp - opp.health, c.totalDmg, `${c.btn} facing=${facing} total damage`);
      assert.equal(maxCombo, c.hits, `${c.btn} facing=${facing} true combo count`);
      assert.ok(finalHitVx >= 9.5, `Expected strong final knockback, got ${finalHitVx}`);
    }
  }
});

test('Hyaku Retsu Kyaku is a multi-hit mid blockstring with chip damage vs both stand and crouch guard in both facings', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const oppBack = facing === 1 ? { right: true } : { left: true };
    for (const crouch of [false, true]) {
      const { state, lorena, opp } = makeFightingFixture(facing, 86);
      const startHp = opp.health;
      const guard = { ...empty, ...oppBack, ...(crouch ? { down: true } : {}) };

      inputQcbKick(state, facing, 'a2M', guard);
      assert.equal(lorena.animId, 'special2');

      let blockedHits = 0;
      let prevHitCount = 0;
      for (let t = 0; t < 120; t++) {
        stepMatch(state, empty, guard);
        if (lorena.moveHitCount > prevHitCount) {
          assert.equal(lorena.animFrame, [5, 6, 7, 6, 5][blockedHits]);
          blockedHits += 1;
          prevHitCount = lorena.moveHitCount;
          assert.equal(String(opp.state), crouch ? 'BLOCK_CROUCH' : 'BLOCK_STAND');
        }
        if (String(lorena.state) === 'IDLE') break;
      }

      assert.equal(blockedHits, 5, `Expected 5 blocked hits (facing=${facing}, crouch=${crouch})`);
      assert.equal(startHp - opp.health, 20, 'Expected 5 x 4 = 20 chip damage on block');
    }
  }
});

test('Standing M. Punch hit-cancels smoothly into Hyaku Retsu Kyaku and airborne kicks never trigger it', () => {
  const empty = createEmptyInput();
  // 1. Hit-cancel a1M -> QCB + a2M
  {
    const { state, lorena, opp } = makeFightingFixture(1, 88);
    const startHp = opp.health;
    stepMatch(state, { ...empty, a1M: true }, empty);
    let hit = false;
    for (let t = 0; t < 15; t++) {
      stepMatch(state, empty, empty);
      if (opp.health < startHp) {
        hit = true;
        break;
      }
    }
    assert.equal(hit, true);
    inputQcbKick(state, 1, 'a2M');
    // Consume remaining hitstop if active
    for (let t = 0; t < 10 && String(lorena.animId) !== 'special2'; t++) {
      stepMatch(state, empty, empty);
    }
    assert.equal(lorena.animId, 'special2');
    let maxCombo = lorena.comboCount;
    for (let t = 0; t < 120; t++) {
      stepMatch(state, empty, empty);
      if (lorena.comboCount > maxCombo) maxCombo = lorena.comboCount;
      if (String(lorena.state) === 'IDLE') break;
    }
    assert.equal(maxCombo, 6, 'Expected 1 (a1M) + 5 (Hyaku Retsu Kyaku) = 6-hit combo');
  }

  // 2. Airborne QCB + Kick stays an air normal, not grounded special2
  {
    const { state, lorena } = makeFightingFixture(1, 300);
    stepMatch(state, { ...empty, up: true }, empty);
    for (let t = 0; t < 5; t++) stepMatch(state, empty, empty);
    assert.ok(lorena.y < GROUND_Y);
    inputQcbKick(state, 1, 'a2M');
    assert.notEqual(lorena.animId, 'special2');
  }
});
