import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { MoveButton } from '../types';
import { CHARGE_REQUIRED_FRAMES, GROUND_Y } from './constants';
import { resolveCombatCollisions } from './combatCollision';
import { getFighterHurtbox } from './combatHelpers';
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
  lorena.x = facing === 1 ? 360 : 920;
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

function inputQcfKick(
  state: ReturnType<typeof createMatchState>,
  facing: 1 | -1,
  btn: Extract<MoveButton, 'a2L' | 'a2M' | 'a2H'>,
  p2Input = createEmptyInput()
) {
  const empty = createEmptyInput();
  const fwd = facing === 1 ? { right: true } : { left: true };
  stepMatch(state, { ...empty, down: true }, p2Input);
  stepMatch(state, { ...empty, down: true, ...fwd }, p2Input);
  stepMatch(state, { ...empty, ...fwd, [btn]: true }, p2Input);
}

function inputChargeDownUpKick(
  state: ReturnType<typeof createMatchState>,
  btn: Extract<MoveButton, 'a2L' | 'a2M' | 'a2H'>,
  p2Input = createEmptyInput()
) {
  const empty = createEmptyInput();
  for (let i = 0; i < CHARGE_REQUIRED_FRAMES; i++) {
    stepMatch(state, { ...empty, down: true }, p2Input);
  }
  stepMatch(state, { ...empty, up: true, [btn]: true }, p2Input);
}

test('Lorena Spinning Bird Kick (special3) metadata matches the 33-frame 2x PNG atlas without altering other fighters', () => {
  const meta = animationFor('lorena', 'special3');
  assert.equal(meta.frameCount, 33);
  assert.equal(meta.frameWidth, 224);
  assert.equal(meta.frameHeight, 216);
  assert.equal(meta.footPivotX, 112);
  assert.equal(meta.footPivotY, 200);
  assert.equal(meta.frameDuration, 2);

  const png = readPngDims('public/assets/animations/lorena/spinning-bird-kick-v3.png');
  assert.equal(png.width, meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.height, 216 * SPRITE_BAKE_SCALE);

  const soy = animationFor('soy', 'special3');
  assert.equal(soy.frameCount, 12);
  assert.equal(soy.frameWidth, 192);
  assert.equal(soy.frameHeight, 272);
  const damian = animationFor('damian', 'special3');
  assert.equal(damian.frameCount, 10);
  assert.equal(damian.frameWidth, 256);
  assert.equal(damian.frameHeight, 256);
  const dylan = animationFor('dylan', 'special3');
  assert.equal(dylan.frameCount, 6);
  assert.equal(dylan.frameWidth, 192);
  assert.equal(dylan.frameHeight, 200);
});

test('QCF + L/M/H Kick holds position on startup, glides through all eight spin angles and lands in guard', () => {
  const empty = createEmptyInput();
  const variants = [
    { btn: 'a2L' as const, startup: 12, active: 24, recovery: 13, maxHits: 3, vx: 3.8 },
    { btn: 'a2M' as const, startup: 14, active: 36, recovery: 15, maxHits: 4, vx: 4.5 },
    { btn: 'a2H' as const, startup: 16, active: 40, recovery: 17, maxHits: 5, vx: 5.2 },
  ];

  for (const facing of [1, -1] as const) {
    for (const v of variants) {
      const { state, lorena } = makeFightingFixture(facing, 520);
      inputQcfKick(state, facing, v.btn);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'special3');
      assert.equal(lorena.currentMove?.name, 'Spinning Bird Kick');
      assert.equal(lorena.currentMove?.maxHits, v.maxHits);
      assert.equal(lorena.currentMove?.velocityX, v.vx);

      const startX = lorena.x;
      const seenFrames = new Set<number>([lorena.animFrame]);
      const seenSpinFrames = new Set<number>();
      const totalTicks = v.startup + v.active + v.recovery;

      for (let t = 1; t < totalTicks; t++) {
        stepMatch(state, empty, empty);
        assert.equal(String(lorena.state), 'ATTACK');
        assert.equal(String(lorena.animId), 'special3');
        seenFrames.add(lorena.animFrame);
        if (t < v.startup) {
          assert.equal(lorena.x, startX, `expected stationary startup at tick ${t}`);
          assert.ok(lorena.animFrame >= 0 && lorena.animFrame < 12, `startup frame ${lorena.animFrame}`);
        } else if (t < v.startup + v.active) {
          assert.ok(
            lorena.animFrame >= 12 && lorena.animFrame < 20,
            `expected spin loop frame 12..19 at tick ${t}, got ${lorena.animFrame}`
          );
          seenSpinFrames.add(lorena.animFrame);
        } else {
          assert.ok(
            lorena.animFrame >= 20 && lorena.animFrame <= 32,
            `expected recovery frame 20..32 at tick ${t}, got ${lorena.animFrame}`
          );
        }
      }

      const travel = (lorena.x - startX) * facing;
      assert.ok(travel > v.active * v.vx * 0.9, `expected forward helicopter glide, got ${travel}`);
      assert.deepEqual([...seenSpinFrames], [12, 13, 14, 15, 16, 17, 18, 19]);
      assert.deepEqual([...seenFrames], Array.from({ length: 33 }, (_, i) => i));
      assert.equal(lorena.animFrame, 32);

      stepMatch(state, empty, empty);
      assert.equal(String(lorena.state), 'IDLE');
      assert.equal(String(lorena.animId), 'idle');
      assert.equal(lorena.y, GROUND_Y);
    }
  }
});

test('Both sneakers reach 123 world units only on full extension, even if the first hit is late', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    for (const side of [1, -1]) {
      for (const gap of [122, 124]) {
        const { state, lorena, opp } = makeFightingFixture(facing, 300);
        inputQcfKick(state, facing, 'a2M');
        const hurt = getFighterHurtbox(opp);
        opp.x = lorena.x + facing * side * (gap + (hurt.right - hurt.left) / 2);
        // Enter range on the first angled drawing. Collision precedes the display update.
        for (let t = 2; t <= 8; t++) {
          lorena.stateFrame = lorena.currentMove!.startup + t;
          resolveCombatCollisions(state, [empty, empty]);
          assert.equal(lorena.moveHitCount, t === 8 && gap === 122 ? 1 : 0);
        }
      }
    }
  }
});

test('Classic SF2 Charge Down -> Up + Kick triggers Spinning Bird Kick in both facings and consumes down charge', () => {
  for (const facing of [1, -1] as const) {
    for (const { btn, expectedHits } of [
      { btn: 'a2L' as const, expectedHits: 3 },
      { btn: 'a2M' as const, expectedHits: 4 },
      { btn: 'a2H' as const, expectedHits: 5 },
    ]) {
      const { state, lorena } = makeFightingFixture(facing, 480);
      inputChargeDownUpKick(state, btn);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'special3');
      assert.equal(lorena.currentMove?.maxHits, expectedHits);
      assert.equal(lorena.chargeDownWindow, 0);
      assert.equal(lorena.y, GROUND_Y);
    }
  }
});

test('Spinning Bird Kick L/M/H connects as a true multi-hit combo ending in KNOCKDOWN in both facings', () => {
  const empty = createEmptyInput();
  const cases = [
    { btn: 'a2L' as const, hits: 3, damage: 90 },
    { btn: 'a2M' as const, hits: 4, damage: 112 },
    { btn: 'a2H' as const, hits: 5, damage: 130 },
  ];

  for (const facing of [1, -1] as const) {
    for (const c of cases) {
      const { state, lorena, opp } = makeFightingFixture(facing, 115);
      const startHp = opp.health;
      inputQcfKick(state, facing, c.btn);
      assert.equal(lorena.animId, 'special3');

      let maxCombo = 0;
      let knockedDown = false;
      let extensions = 0;
      for (let t = 0; t < 160; t++) {
        const hp = opp.health;
        const previous = lorena.animFrame;
        stepMatch(state, empty, empty);
        if (lorena.animFrame !== previous && (lorena.animFrame === 12 || lorena.animFrame === 16)) {
          extensions++;
          assert.ok(opp.health < hp, 'each new split should connect at close range');
        }
        if (opp.health < hp || state.hitstopFrames > 0) {
          assert.equal(lorena.animFrame, lorena.moveHitCount % 2 ? 12 : 16);
        }
        if (lorena.comboCount > maxCombo) maxCombo = lorena.comboCount;
        if (String(opp.state) === 'KNOCKDOWN') knockedDown = true;
        if (String(lorena.state) === 'IDLE') break;
      }

      assert.equal(extensions, c.hits);
      assert.equal(maxCombo, c.hits, `${c.btn} facing ${facing}: expected ${c.hits}-hit combo, got ${maxCombo}`);
      assert.equal(
        startHp - opp.health,
        c.damage,
        `${c.btn} facing ${facing}: expected ${c.damage} damage, got ${startHp - opp.health}`
      );
      assert.equal(knockedDown, true, `${c.btn} facing ${facing}: final hit must knock down`);
    }
  }
});

test('Spinning Bird Kick L/M/H delivers true chip blockstrings vs both standing and crouching guard', () => {
  const empty = createEmptyInput();
  const cases = [
    { btn: 'a2L' as const, chip: 15 },
    { btn: 'a2M' as const, chip: 20 },
    { btn: 'a2H' as const, chip: 25 },
  ];

  for (const crouchGuard of [false, true]) {
    for (const facing of [1, -1] as const) {
      for (const c of cases) {
        const { state, lorena, opp } = makeFightingFixture(facing, 105);
        const startHp = opp.health;
        // Opponent holds back (away from Lorena)
        const guard = {
          ...empty,
          ...(facing === 1 ? { right: true } : { left: true }),
          down: crouchGuard,
        };
        inputQcfKick(state, facing, c.btn);
        assert.equal(lorena.animId, 'special3');

        for (let t = 0; t < 160; t++) {
          // Hold guard early enough to take ordinary chip on the first kick.
          stepMatch(state, empty, t >= 7 ? guard : empty);
          assert.notEqual(String(opp.state), 'HITSTUN', 'must stay blocked');
          assert.notEqual(String(opp.state), 'KNOCKDOWN', 'must not knock down through guard');
          if (String(lorena.state) === 'IDLE') break;
        }

        assert.equal(
          startHp - opp.health,
          c.chip,
          `${c.btn} crouch=${crouchGuard} facing=${facing}: expected ${c.chip} chip, got ${startHp - opp.health}`
        );
      }
    }
  }
});

test('Spinning Bird Kick does not hijack QCF+Punch (special1), QCB+Kick (special2), or airborne kicks', () => {
  const empty = createEmptyInput();

  // 1. QCF + Punch -> special1 (Crescent Spin)
  {
    const { state, lorena } = makeFightingFixture(1, 380);
    stepMatch(state, { ...empty, down: true }, empty);
    stepMatch(state, { ...empty, down: true, right: true }, empty);
    stepMatch(state, { ...empty, right: true, a1M: true }, empty);
    assert.equal(lorena.animId, 'special1');
  }

  // 2. QCB + Kick -> special2 (Hyaku Retsu Kyaku)
  {
    const { state, lorena } = makeFightingFixture(1, 380);
    stepMatch(state, { ...empty, down: true }, empty);
    stepMatch(state, { ...empty, down: true, left: true }, empty);
    stepMatch(state, { ...empty, left: true, a2M: true }, empty);
    assert.equal(lorena.animId, 'special2');
  }

  // 3. Airborne QCF + Kick stays a normal jump kick (not special3)
  {
    const { state, lorena } = makeFightingFixture(1, 380);
    stepMatch(state, { ...empty, up: true }, empty);
    stepMatch(state, empty, empty);
    inputQcfKick(state, 1, 'a2M');
    assert.notEqual(lorena.animId, 'special3');
    assert.equal(lorena.animId, 'airAttack2');
  }
});
