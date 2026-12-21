import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y } from './constants';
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
  lorena.x = 640;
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

test('Lorena Body Toss (shoulderThrow) metadata matches the 4-frame 2x PNG atlas without altering other fighters', () => {
  const meta = animationFor('lorena', 'shoulderThrow');
  assert.equal(meta.frameCount, 4);
  assert.equal(meta.frameWidth, 224);
  assert.equal(meta.frameHeight, 200);
  assert.equal(meta.footPivotX, 112);
  assert.equal(meta.footPivotY, 184);
  assert.equal(meta.frameDuration, 5);

  const png = readPngDims('public/assets/animations/lorena/body-toss.png');
  assert.equal(png.width, 224 * SPRITE_BAKE_SCALE * 4);
  assert.equal(png.height, 200 * SPRITE_BAKE_SCALE);
  const air = animationFor('lorena', 'airBodyToss');
  assert.deepEqual(readPngDims('public/assets/animations/lorena/air-body-toss.png'), {
    width: air.frameCount * air.frameWidth * SPRITE_BAKE_SCALE,
    height: air.frameHeight * SPRITE_BAKE_SCALE,
  });
  assert.equal(air.frameCount, 4);
  assert.equal(air.footPivotX, meta.footPivotX);
  assert.equal(air.footPivotY, meta.footPivotY);

  for (const [other, count, width, height] of [
    ['soy', 9, 192, 216], ['damian', 5, 192, 200], ['dylan', 8, 288, 216],
  ] as const) {
    const otherMeta = animationFor(other, 'shoulderThrow');
    assert.equal(otherMeta.frameCount, count);
    assert.equal(otherMeta.frameWidth, width);
    assert.equal(otherMeta.frameHeight, height);
  }
});

test('Grounded Body Toss (close Forward/Back + K, Back + L) beats block, visits all 4 frames, reverses on Back, and returns to IDLE', () => {
  const empty = createEmptyInput();
  const variants = [
    { dir: 'fwd' as const, btn: 'a1M' as const, expectSign: 1 },
    { dir: 'back' as const, btn: 'a1M' as const, expectSign: -1 },
    { dir: 'back' as const, btn: 'a1H' as const, expectSign: -1 },
  ];

  for (const crouchGuard of [false, true]) {
    for (const facing of [1, -1] as const) {
      for (const v of variants) {
        const { state, lorena, opp } = makeFightingFixture(facing, 70);
        const startHp = opp.health;
        const holdKey =
          (v.dir === 'fwd' && facing === 1) || (v.dir === 'back' && facing === -1)
            ? { right: true }
            : { left: true };
        const oppGuard = {
          ...empty,
          ...(facing === 1 ? { right: true } : { left: true }),
          down: crouchGuard,
        };

        stepMatch(state, { ...empty, ...holdKey, [v.btn]: true }, oppGuard);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'shoulderThrow');
        assert.equal(lorena.currentMove?.name, 'Body Toss');
        assert.equal(lorena.currentMove?.isCommandGrab, true);

        const seen = new Set<number>([lorena.animFrame]);
        let throwVx = 0;
        let knockedDown = false;
        for (let t = 0; t < 60; t++) {
          stepMatch(state, empty, oppGuard);
          if (String(lorena.animId) === 'shoulderThrow') {
            seen.add(lorena.animFrame);
          }
          if (!knockedDown && String(opp.state) === 'KNOCKDOWN') {
            knockedDown = true;
            throwVx = opp.vx;
          }
          if (String(lorena.state) === 'IDLE') break;
        }

        assert.equal(knockedDown, true, `${v.dir}+${v.btn} crouch=${crouchGuard} facing=${facing} must beat guard & knock down`);
        assert.equal(startHp - opp.health, 115);
        assert.equal(
          Math.sign(throwVx),
          facing * v.expectSign,
          `${v.dir} throw facing=${facing} should launch with sign ${facing * v.expectSign}, got vx=${throwVx}`
        );
        assert.deepEqual([...seen].sort((a, b) => a - b), [0, 1, 2, 3]);
        assert.equal(String(lorena.state), 'IDLE');
        assert.equal(String(lorena.animId), 'idle');
      }
    }
  }
});

test('Air Body Toss grabs close airborne opponents in both facings and reverses direction when holding Back', () => {
  const empty = createEmptyInput();
  for (const dir of ['fwd', 'back'] as const) {
    for (const facing of [1, -1] as const) {
      const { state, lorena, opp } = makeFightingFixture(facing, 64);
      // Put both fighters cleanly airborne at equal jump height
      lorena.y = GROUND_Y - 96;
      lorena.vy = -2;
      lorena.state = 'JUMP';
      lorena.animId = 'neutralJump';
      opp.y = GROUND_Y - 96;
      opp.vy = -2;
      opp.state = 'JUMP';
      opp.animId = 'neutralJump';

      const startHp = opp.health;
      const holdKey =
        (dir === 'fwd' && facing === 1) || (dir === 'back' && facing === -1)
          ? { right: true }
          : { left: true };

      stepMatch(state, { ...empty, ...holdKey, a1M: true }, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'airBodyToss');
      assert.equal(lorena.currentMove?.name, 'Air Body Toss');
      assert.equal(lorena.currentMove?.isAirGrab, true);

      let knockedDown = false;
      let throwVx = 0;
      for (let t = 0; t < 20; t++) {
        stepMatch(state, empty, empty);
        if (!knockedDown && String(opp.state) === 'KNOCKDOWN') {
          knockedDown = true;
          throwVx = opp.vx;
          break;
        }
      }

      assert.equal(knockedDown, true, `air ${dir} throw facing=${facing} should knock down airborne opponent`);
      assert.equal(startHp - opp.health, 120);
      assert.equal(Math.sign(throwVx), facing * (dir === 'fwd' ? 1 : -1));
    }
  }
});

test('Body Toss carries across the shoulder, releases in the chosen direction and impacts on touchdown', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) for (const back of [false, true]) {
    for (const height of [0, 96, 24]) for (const slot of [0, 1] as const) {
      const state = createMatchState(slot ? 'soy' : 'lorena', slot ? 'lorena' : 'damian', 'medium');
      state.phase = 'FIGHTING';
      const l = state.fighters[slot], target = state.fighters[1 - slot];
      for (const f of state.fighters) {
        f.state = height ? 'JUMP' : 'IDLE';
        f.animId = height ? 'neutralJump' : 'idle';
        f.facing = f === l ? facing : facing === 1 ? -1 : 1;
        f.x = 450 + (f === l ? 0 : 70 * facing);
        f.y = GROUND_Y - height;
        f.vy = height === 24 ? 4 : height ? -2 : 0;
      }
      const direction = back ? -facing : facing;
      const press = { ...empty, a1M: true, right: direction > 0, left: direction < 0 };
      let overShoulder = false, releaseX = 0, impacts = 0;
      const airFrames = new Set<number>();
      for (let i = 0; i < 55; i++) {
        const previousY = target.y;
        stepMatch(state, i === 0 && slot === 0 ? press : empty, i === 0 && slot === 1 ? press : empty);
        if (l.animId === 'airBodyToss') airFrames.add(l.animFrame);
        if (target.state !== 'KNOCKDOWN') continue;
        if (Math.abs(target.x - l.x) < 20 && target.y < l.y - 65) {
          overShoulder = true;
          assert.equal(l.animFrame, 1);
        }
        if (target.vy > 0 && !releaseX) {
          assert.ok(overShoulder);
          assert.equal(l.animFrame, 2);
          assert.ok((target.x - l.x) * direction > 80);
          releaseX = target.x;
        }
        if (previousY < GROUND_Y && target.y === GROUND_Y) {
          impacts++;
          assert.ok(releaseX && (target.x - releaseX) * direction > 0);
          assert.ok(state.audioEvents.includes('land'));
          assert.ok(state.effects.some(fx => fx.kind === 'dust' && fx.frame === 0 && fx.x === target.x));
          assert.equal(target.animFrame, target.charId === 'soy' ? 2 : 3);
        }
      }
      assert.equal(impacts, 1);
      if (height === 96) assert.deepEqual([...airFrames], [0, 1, 2, 3]);
    }
  }
});

test('Corner Body Toss finishes the carry and landing even on KO', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) for (const back of [false, true]) {
    const { state, lorena, opp } = makeFightingFixture(facing, 70);
    const direction = back ? -facing : facing;
    const wall = direction > 0 ? ARENA_RIGHT : ARENA_LEFT;
    lorena.x = wall - (back ? 0 : 70 * direction);
    opp.x = lorena.x + 70 * facing;
    opp.health = 1;
    let lifted = false, landed = false;
    for (let i = 0; i < 45; i++) {
      stepMatch(state, i ? empty : { ...empty, a1M: true, right: direction > 0, left: direction < 0 }, empty);
      for (const f of state.fighters) assert.ok(f.x >= ARENA_LEFT && f.x <= ARENA_RIGHT);
      if (opp.y < GROUND_Y - 80) lifted = true;
      if (lifted && state.audioEvents.includes('land')) {
        assert.equal(opp.y, GROUND_Y);
        assert.equal(opp.x, wall);
        landed = true;
      }
    }
    assert.ok(landed);
    assert.equal(state.p1Rounds, 1);
    assert.equal(lorena.animId, 'victory');
  }
});

test('Body Toss preserves out-of-range punches, neutral close punches, crouching punches, Double Palm, and jump punches vs grounded foes', () => {
  const empty = createEmptyInput();

  // 1. Out of throw range -> normal attack1M
  {
    const { state, lorena } = makeFightingFixture(1, 140);
    stepMatch(state, { ...empty, right: true, a1M: true }, empty);
    assert.equal(lorena.animId, 'attack1M');
  }

  // 2. Neutral close a1M -> normal attack1M
  {
    const { state, lorena } = makeFightingFixture(1, 68);
    stepMatch(state, { ...empty, a1M: true }, empty);
    assert.equal(lorena.animId, 'attack1M');
  }

  // 3. Close Forward + a1H -> preserves Double Palm (forwardAttack1H)
  {
    const { state, lorena } = makeFightingFixture(1, 72);
    stepMatch(state, { ...empty, right: true, a1H: true }, empty);
    assert.equal(lorena.animId, 'forwardAttack1H');
  }

  // 4. Close crouching Forward + a1M -> crouchAttack1
  {
    const { state, lorena } = makeFightingFixture(1, 68);
    stepMatch(state, { ...empty, down: true, right: true, a1M: true }, empty);
    assert.equal(lorena.animId, 'crouchAttack1');
  }

  // 5. Airborne close Forward + a1M vs grounded opponent -> normal airAttack1
  {
    const { state, lorena } = makeFightingFixture(1, 64);
    lorena.y = GROUND_Y - 80;
    lorena.state = 'JUMP';
    lorena.animId = 'neutralJump';
    stepMatch(state, { ...empty, right: true, a1M: true }, empty);
    assert.equal(lorena.animId, 'airAttack1');
  }
});
