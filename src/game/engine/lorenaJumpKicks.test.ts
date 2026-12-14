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

test('Lorena jump kick metadata match all four painted 2x PNG atlases without altering other fighters', () => {
  const specs = [
    {
      id: 'airAttack2' as const,
      file: 'public/assets/animations/lorena/jump-kick.png',
      frameCount: 5,
      frameWidth: 224,
      frameHeight: 216,
      footPivotY: 200,
    },
    {
      id: 'airAttack2H' as const,
      file: 'public/assets/animations/lorena/jump-heavy-kick.png',
      frameCount: 6,
      frameWidth: 224,
      frameHeight: 216,
      footPivotY: 200,
    },
    {
      id: 'forwardAirAttack2' as const,
      file: 'public/assets/animations/lorena/forward-jump-kick.png',
      frameCount: 3,
      frameWidth: 224,
      frameHeight: 200,
      footPivotY: 184,
    },
    {
      id: 'forwardAirAttack2H' as const,
      file: 'public/assets/animations/lorena/forward-jump-heavy-kick.png',
      frameCount: 6,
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

  // Other fighters retain default airAttack2 dimensions
  for (const other of ['damian', 'dylan'] as const) {
    const meta = animationFor(other, 'airAttack2');
    assert.equal(meta.frameCount, 4);
    assert.equal(meta.frameWidth, 192);
    assert.equal(meta.frameHeight, 200);
  }
});

test('Neutral and backward jump + U/I trigger airAttack2 synced [3, 3, 8, 5, 5] and resume neutralJump', () => {
  const empty = createEmptyInput();
  const expectedVx = CHARACTERS.lorena.jumpVelocityX;

  for (const facing of [1, -1] as const) {
    for (const backJump of [false, true]) {
      for (const btn of ['a2L', 'a2M'] as const) {
        const { state, lorena } = makeFightingFixture(facing, 360);
        const backInput = backJump
          ? facing === 1
            ? { left: true }
            : { right: true }
          : {};
        stepMatch(state, { ...empty, up: true, ...backInput }, empty);
        for (let t = 0; t < 4; t++) stepMatch(state, empty, empty);

        const counts = [0, 0, 0, 0, 0];
        for (let t = 0; t < 24; t++) {
          stepMatch(state, t === 0 ? { ...empty, [btn]: true } : empty, empty);
          assert.equal(lorena.state, 'ATTACK');
          assert.equal(lorena.animId, 'airAttack2');
          counts[lorena.animFrame] += 1;
        }
        assert.deepEqual(counts, [3, 3, 8, 5, 5]);

        stepMatch(state, empty, empty);
        assert.equal(lorena.state, 'JUMP');
        assert.equal(lorena.animId, 'neutralJump');
        assert.equal(lorena.vx, backJump ? -facing * expectedVx : 0);
      }
    }
  }
});

test('Neutral and backward jump + O trigger airAttack2H synced [3, 3, 10, 4, 4, 4] and resume neutralJump', () => {
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    for (const backJump of [false, true]) {
      const { state, lorena } = makeFightingFixture(facing, 360);
      const backInput = backJump
        ? facing === 1
          ? { left: true }
          : { right: true }
        : {};
      stepMatch(state, { ...empty, up: true, ...backInput }, empty);
      for (let t = 0; t < 3; t++) stepMatch(state, empty, empty);

      const counts = [0, 0, 0, 0, 0, 0];
      for (let t = 0; t < 28; t++) {
        stepMatch(state, t === 0 ? { ...empty, a2H: true } : empty, empty);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'airAttack2H');
        counts[lorena.animFrame] += 1;
      }
      assert.deepEqual(counts, [3, 3, 10, 4, 4, 4]);

      stepMatch(state, empty, empty);
      assert.equal(lorena.state, 'JUMP');
      assert.equal(lorena.animId, 'neutralJump');
    }
  }
});

test('Forward jump + U/I (with direction released) triggers forwardAirAttack2 synced [5, 12, 10] and keeps momentum', () => {
  const empty = createEmptyInput();
  const expectedVx = CHARACTERS.lorena.jumpVelocityX;

  for (const facing of [1, -1] as const) {
    for (const btn of ['a2L', 'a2M'] as const) {
      const { state, lorena } = makeFightingFixture(facing, 420);
      const fwd = facing === 1 ? { right: true } : { left: true };
      stepMatch(state, { ...empty, up: true, ...fwd }, empty);
      for (let t = 0; t < 3; t++) stepMatch(state, empty, empty);

      const counts = [0, 0, 0];
      for (let t = 0; t < 27; t++) {
        stepMatch(state, t === 0 ? { ...empty, [btn]: true } : empty, empty);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'forwardAirAttack2');
        counts[lorena.animFrame] += 1;
      }
      assert.deepEqual(counts, [5, 12, 10]);

      stepMatch(state, empty, empty);
      assert.equal(lorena.state, 'JUMP');
      assert.equal(lorena.animId, 'forwardJump');
      assert.equal(lorena.animFrame, 18);
      assert.equal(lorena.vx, facing * expectedVx);
    }
  }
});

test('Forward jump + O (with direction released) triggers forwardAirAttack2H double kick synced [3, 3, 5, 2, 5, 8]', () => {
  const empty = createEmptyInput();
  const expectedVx = CHARACTERS.lorena.jumpVelocityX;

  for (const facing of [1, -1] as const) {
    const { state, lorena } = makeFightingFixture(facing, 420);
    const fwd = facing === 1 ? { right: true } : { left: true };
    stepMatch(state, { ...empty, up: true, ...fwd }, empty);
    for (let t = 0; t < 3; t++) stepMatch(state, empty, empty);

    const counts = [0, 0, 0, 0, 0, 0];
    for (let t = 0; t < 26; t++) {
      stepMatch(state, t === 0 ? { ...empty, a2H: true } : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'forwardAirAttack2H');
      counts[lorena.animFrame] += 1;
    }
    assert.deepEqual(counts, [3, 3, 5, 2, 5, 8]);

    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'JUMP');
    assert.equal(lorena.animId, 'forwardJump');
    assert.equal(lorena.animFrame, 18);
    assert.equal(lorena.vx, facing * expectedVx);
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

test('Air-to-air Jump Kick (airAttack2) and Jump Heavy Kick (airAttack2H) connect on active frame 2 in both facings', () => {
  const empty = createEmptyInput();
  for (const { btn, expectedAnim, expectedDmg } of [
    { btn: 'a2L' as const, expectedAnim: 'airAttack2', expectedDmg: 74 },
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
      assert.equal(hitFrame, 2);
      assert.equal(startHp - opp.health, expectedDmg);
    }
  }
});

test('Forward Jump Kick (forwardAirAttack2) hits overhead beating crouch block and is blocked by stand block in both facings', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const fwd = facing === 1 ? { right: true } : { left: true };
    const oppBack = facing === 1 ? { right: true } : { left: true };

    // 1. Beats crouch guard (overhead)
    {
      const { state, lorena, opp } = makeFightingFixture(facing, 260);
      const startHp = opp.health;
      stepMatch(state, { ...empty, up: true, ...fwd }, { ...empty, down: true, ...oppBack });
      for (let t = 1; t <= 44; t++) {
        const p1 = t === 30 ? { ...empty, a2M: true } : empty;
        const p2 = { ...empty, down: true, ...oppBack };
        stepMatch(state, p1, p2);
        if (opp.health < startHp) break;
      }
      assert.equal(lorena.animId, 'forwardAirAttack2');
      assert.equal(startHp - opp.health, 78);
    }

    // 2. Blocked cleanly by standing guard
    {
      const { state, opp } = makeFightingFixture(facing, 260);
      const startHp = opp.health;
      let blocked = false;
      stepMatch(state, { ...empty, up: true, ...fwd }, { ...empty, ...oppBack });
      for (let t = 1; t <= 44; t++) {
        const p1 = t === 30 ? { ...empty, a2M: true } : empty;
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
