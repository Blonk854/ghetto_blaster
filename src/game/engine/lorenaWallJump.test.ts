import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHARACTERS } from '../characters';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createMatchCamera, stepMatchCamera } from './camera';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, STAGE_HEIGHT } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

function makeFightingState() {
  const state = createMatchState('lorena', 'damian', 'medium');
  state.phase = 'FIGHTING';
  for (const f of state.fighters) {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  }
  return state;
}

function positionAirborneNearWall(
  state: ReturnType<typeof makeFightingState>,
  side: 'left' | 'right'
) {
  const [lorena, opp] = state.fighters;
  lorena.state = 'JUMP';
  lorena.stateFrame = 8;
  lorena.animId = 'jumpAscent';
  lorena.animFrame = 0;
  lorena.y = GROUND_Y - 96;
  lorena.vx = side === 'left' ? -3 : 3;
  lorena.vy = -1.5;
  lorena.wallJumpUsed = false;
  lorena.prevInput = createEmptyInput();
  if (side === 'left') {
    lorena.x = ARENA_LEFT + 12;
    lorena.facing = -1;
    opp.x = ARENA_RIGHT - 180;
  } else {
    lorena.x = ARENA_RIGHT - 12;
    lorena.facing = 1;
    opp.x = ARENA_LEFT + 180;
  }
  return lorena;
}

const wallFrames = [0, 0, 1, 1, 2, 3, 4, 4, 5, 6, 6, 7, 7];

test('Lorena wallJump sheet matches the inspector and leaves other fighters unchanged', () => {
  const meta = animationFor('lorena', 'wallJump');
  const png = readFileSync('public/assets/animations/lorena/wall-jump-v3.png');
  assert.deepEqual([meta.frameWidth, meta.frameHeight, meta.footPivotX, meta.footPivotY, meta.loop],
    [192, 200, 96, 184, false]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.deepEqual(Array.from({ length: meta.frameCount }, (_, i) => frameTicks(meta, i)), [2, 2, 1, 1, 2, 1, 2, 2]);
  assert.equal(animationFor('damian', 'wallJump').frameCount, 3);
});

for (const side of ['left', 'right'] as const) {
  test(`${side} wall jump plants, pushes off, joins the dive and lands`, () => {
    const state = makeFightingState();
    const f = positionAirborneNearWall(state, side);
    const { wallJumpVx, wallJumpVy, gravity, spriteScale } = CHARACTERS.lorena;
    const y = f.y;
    const x = side === 'left' ? ARENA_LEFT : ARENA_RIGHT;
    const dir = side === 'left' ? 1 : -1;
    const empty = createEmptyInput();
    const flip = animationFor('lorena', 'forwardJump');
    const flight = Array.from({ length: 16 }, (_, i) => Array(frameTicks(flip, i + 5)).fill(i + 5)).flat();

    for (let t = 0; t < 75; t++) {
      stepMatch(state, t === 0 ? { ...empty, up: true } : empty, empty);
      const n = Math.max(0, t - 5);
      const height = y + n * wallJumpVy + gravity * n * (n + 1) / 2;
      if (height >= GROUND_Y) {
        assert.equal(f.state, 'LAND');
        assert.equal(f.y, GROUND_Y);
        assert.equal(f.wallJumpUsed, false);
        for (let i = 0; i < 5; i++) {
          assert.equal(f.animId, 'jumpLand');
          assert.equal(f.animFrame, i);
          stepMatch(state, empty, empty);
        }
        assert.equal(f.animId, 'idle');
        return;
      }
      assert.equal(f.state, t < 6 ? 'WALL_JUMP' : 'JUMP');
      assert.equal(f.facing, dir);
      assert.equal(f.wallJumpUsed, true);
      assert.equal(f.vx, n ? dir * wallJumpVx : 0);
      assert.ok(Math.abs(f.vy - (n ? wallJumpVy + n * gravity : 0)) < 1e-6);
      assert.ok(Math.abs(f.x - (x + dir * n * wallJumpVx)) < 1e-6);
      assert.ok(Math.abs(f.y - height) < 1e-6);
      assert.equal(f.animId, t < wallFrames.length ? 'wallJump' : 'forwardJump');
      assert.equal(f.animFrame, wallFrames[t] ?? flight[t - wallFrames.length] ?? 20, `tick ${t}`);
      assert.equal(state.audioEvents.includes('wallJump'), t === 0);
      const dust = state.effects.filter(fx => fx.frame === 0);
      assert.equal(dust.length, t === 0 || t === 6 ? 1 : 0);
      for (const fx of dust) {
        assert.equal(fx.kind, 'wallDust');
        assert.equal(fx.facing, dir);
        assert.equal(fx.x, x - dir * 37 * spriteScale);
        assert.equal(fx.y, y - 29 * spriteScale);
      }
    }
    assert.fail('wall jump never landed');
  });

  test(`A high ${side} wall launch keeps the inversion and floor on screen`, () => {
    const state = makeFightingState();
    const [f, opponent] = state.fighters;
    const empty = createEmptyInput();
    const left = side === 'left';
    f.x = left ? ARENA_LEFT + 110 : ARENA_RIGHT - 110;
    opponent.x = left ? 350 : 610;
    const camera = createMatchCamera(state);
    let inversions = 0;
    for (let tick = -23; tick < 45; tick++) {
      stepMatch(state, { ...empty, up: tick === -23 || tick === 0, left: tick === -23 && left,
        right: tick === -23 && !left }, empty);
      stepMatchCamera(camera, state);
      const projectY = (y: number) => STAGE_HEIGHT / 2 + (y - camera.y) * camera.zoom;
      assert.ok(projectY(GROUND_Y + 6) < STAGE_HEIGHT);
      if (f.animId === 'forwardJump' && f.animFrame === 11) {
        inversions++;
        assert.ok(projectY(f.y - 184 * CHARACTERS.lorena.spriteScale) > 78, 'shoes must clear the names');
      }
    }
    assert.equal(inversions, 3);
  });
}

test('wallJumpUsed blocks a second mid-air wall jump until landing resets it', () => {
  const state = makeFightingState();
  const lorena = positionAirborneNearWall(state, 'left');
  const empty = createEmptyInput();

  // Trigger first wall jump & finish cling
  for (let t = 0; t < 7; t++) {
    stepMatch(state, t === 0 ? { ...empty, up: true } : empty, empty);
  }
  assert.equal(lorena.wallJumpUsed, true);
  assert.equal(lorena.state, 'JUMP');

  // Force fighter back near right wall without touching the ground and tap Up again
  lorena.x = ARENA_RIGHT - 4;
  lorena.y = GROUND_Y - 120;
  lorena.prevInput = empty;
  stepMatch(state, { ...empty, up: true }, empty);
  assert.equal(lorena.state, 'JUMP', 'cannot trigger a second wall jump before landing');
  assert.equal(lorena.animId, 'wallJump');
  assert.equal(lorena.animFrame, 4);

  // Run until landed -> wallJumpUsed resets
  for (let t = 0; t < 75 && lorena.y < GROUND_Y; t++) {
    stepMatch(state, empty, empty);
  }
  assert.equal(lorena.wallJumpUsed, false);

  // Now another airborne jump near the wall can wall jump again
  positionAirborneNearWall(state, 'right');
  stepMatch(state, { ...empty, up: true }, empty);
  assert.equal(lorena.state, 'WALL_JUMP');
  assert.equal(lorena.animId, 'wallJump');
});

test('Cling commits through all 6 ticks on attack tap and supports both buffered and mid-flight air attacks', () => {
  // 1. Tapping a1L during cling holds WALL_JUMP through tick 5, then launches with full momentum into buffered air attack
  {
    const state = makeFightingState();
    const lorena = positionAirborneNearWall(state, 'left');
    const empty = createEmptyInput();

    stepMatch(state, { ...empty, up: true }, empty);
    stepMatch(state, { ...empty, a1L: true }, empty);
    for (let t = 2; t < 6; t++) {
      assert.equal(lorena.state, 'WALL_JUMP', `tick ${t - 1} must stay in WALL_JUMP cling`);
      assert.equal(lorena.animId, 'wallJump');
      stepMatch(state, empty, empty);
    }
    assert.equal(lorena.state, 'WALL_JUMP');

    // Launch tick: carries full forward wall-jump momentum even when buffered air attack fires
    stepMatch(state, empty, empty);
    assert.equal(lorena.vx, CHARACTERS.lorena.wallJumpVx);
    assert.equal(lorena.vy, CHARACTERS.lorena.wallJumpVy);
    assert.equal(lorena.state, 'ATTACK');
    assert.equal(lorena.animId, 'forwardAirAttack1');
  }

  // 2. The leg extension can be interrupted immediately by an air kick.
  {
    const state = makeFightingState();
    const lorena = positionAirborneNearWall(state, 'left');
    const empty = createEmptyInput();

    for (let t = 0; t < 7; t++) {
      stepMatch(state, t === 0 ? { ...empty, up: true } : empty, empty);
    }
    assert.equal(lorena.state, 'JUMP');
    assert.equal(lorena.animId, 'wallJump');
    assert.equal(lorena.animFrame, 4);

    stepMatch(state, { ...empty, a2L: true }, empty);
    assert.equal(lorena.state, 'ATTACK');
    assert.equal(lorena.animId, 'forwardAirAttack2');
    assert.ok(lorena.vx > 0);
  }
});
