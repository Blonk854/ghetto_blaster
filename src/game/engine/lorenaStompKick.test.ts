import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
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

test('Lorena stompKick metadata matches the painted 2x PNG atlas (1152x400, 3 frames)', () => {
  const meta = animationFor('lorena', 'stompKick');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.frameWidth, 192);
  assert.equal(meta.frameHeight, 200);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 184);

  const png = readPngDims('public/assets/animations/lorena/stomp-kick.png');
  assert.equal(png.width, 192 * SPRITE_BAKE_SCALE * 3);
  assert.equal(png.height, 200 * SPRITE_BAKE_SCALE);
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

      const counts = [0, 0, 0];
      for (let t = 0; t < 24; t++) {
        stepMatch(
          state,
          t === 0 ? { ...empty, down: true, a2M: true } : empty,
          empty,
        );
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'stompKick');
        counts[lorena.animFrame] += 1;
      }
      assert.deepEqual(counts, [5, 11, 8]);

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
