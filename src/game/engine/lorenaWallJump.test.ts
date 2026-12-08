import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS } from '../characters';
import { animationFor } from '../sprites/spriteMetadata';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y } from './constants';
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

test('Lorena wallJump metadata defines a single 6-tick cell without altering other fighters', () => {
  const lorenaMeta = animationFor('lorena', 'wallJump');
  assert.equal(lorenaMeta.frameCount, 1);
  assert.equal(lorenaMeta.frameDuration, 6);
  assert.equal(lorenaMeta.frameWidth, 192);
  assert.equal(lorenaMeta.frameHeight, 200);
  assert.equal(lorenaMeta.footPivotX, 96);
  assert.equal(lorenaMeta.footPivotY, 184);
  assert.equal(lorenaMeta.loop, false);

  const damianMeta = animationFor('damian', 'wallJump');
  assert.equal(damianMeta.frameCount, 3);
});

test('Left wall jump clings flush for 6 ticks, launches right into painted forwardJump, and lands cleanly', () => {
  const state = makeFightingState();
  const lorena = positionAirborneNearWall(state, 'left');
  const cfg = CHARACTERS.lorena;
  const startY = lorena.y;
  const empty = createEmptyInput();

  // 6 cling ticks (ticks 0..5): snapped to ARENA_LEFT, facing right, zero velocity, wallJump frame 0
  for (let t = 0; t < 6; t++) {
    stepMatch(state, t === 0 ? { ...empty, up: true } : empty, empty);
    assert.equal(lorena.state, 'WALL_JUMP', `tick ${t} should hold WALL_JUMP cling`);
    assert.equal(lorena.animId, 'wallJump', `tick ${t} should show wallJump`);
    assert.equal(lorena.animFrame, 0, `tick ${t} should stay on frame 0`);
    assert.equal(lorena.facing, 1);
    assert.equal(lorena.x, ARENA_LEFT, `tick ${t} should cling flush to ARENA_LEFT`);
    assert.equal(lorena.y, startY, `tick ${t} should not drop during wall cling`);
    assert.equal(lorena.vx, 0);
    assert.equal(lorena.vy, 0);
    assert.equal(lorena.wallJumpUsed, true);
    if (t === 0) {
      assert(state.audioEvents.includes('wallJump'), 'tick 0 should emit wallJump audio cue');
    }
  }

  // Tick 6 launches diagonally right into painted forwardJump
  stepMatch(state, empty, empty);
  assert.equal(lorena.state, 'JUMP');
  assert.equal(lorena.animId, 'forwardJump');
  assert.equal(lorena.facing, 1);
  assert.equal(lorena.vx, cfg.wallJumpVx);
  assert.ok(Math.abs(lorena.vy - (cfg.wallJumpVy + cfg.gravity)) < 1e-6);
  assert.ok(lorena.x > ARENA_LEFT);
  assert.ok(lorena.y < startY);

  const seenFlipFrames: number[] = [lorena.animFrame];
  let landed = false;
  for (let t = 0; t < 70; t++) {
    stepMatch(state, empty, empty);
    const curState: string = lorena.state;
    if (curState === 'LAND') {
      assert.equal(lorena.animId, 'jumpLand');
      assert.equal(lorena.y, GROUND_Y);
      assert.equal(lorena.wallJumpUsed, false);
      landed = true;
      break;
    }
    assert.equal(lorena.animId, 'forwardJump', 'must stay on painted forwardJump through wall-jump arc');
    if (seenFlipFrames[seenFlipFrames.length - 1] !== lorena.animFrame) {
      seenFlipFrames.push(lorena.animFrame);
    }
  }
  assert.equal(landed, true, 'must land cleanly on GROUND_Y');
  assert.deepEqual(seenFlipFrames, [0, 1, 2, 3, 4, 5, 6], 'must play all 7 painted forwardJump frames');

  for (let i = 0; i < 6; i++) stepMatch(state, empty, empty);
  assert.equal(lorena.state, 'IDLE');
  assert.equal(lorena.animId, 'idle');
});

test('Right wall jump mirrors facing=-1, clings flush at ARENA_RIGHT, and launches left into forwardJump', () => {
  const state = makeFightingState();
  const lorena = positionAirborneNearWall(state, 'right');
  const cfg = CHARACTERS.lorena;
  const empty = createEmptyInput();

  for (let t = 0; t < 6; t++) {
    stepMatch(state, t === 0 ? { ...empty, up: true } : empty, empty);
    assert.equal(lorena.state, 'WALL_JUMP');
    assert.equal(lorena.animId, 'wallJump');
    assert.equal(lorena.facing, -1);
    assert.equal(lorena.x, ARENA_RIGHT);
  }

  stepMatch(state, empty, empty);
  assert.equal(lorena.state, 'JUMP');
  assert.equal(lorena.animId, 'forwardJump');
  assert.equal(lorena.facing, -1);
  assert.equal(lorena.vx, -cfg.wallJumpVx);
  assert.ok(lorena.x < ARENA_RIGHT);
});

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
  assert.equal(lorena.animId, 'forwardJump');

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

  // 2. Clean launch enters forwardJump and allows mid-flight airAttack2
  {
    const state = makeFightingState();
    const lorena = positionAirborneNearWall(state, 'left');
    const empty = createEmptyInput();

    for (let t = 0; t < 7; t++) {
      stepMatch(state, t === 0 ? { ...empty, up: true } : empty, empty);
    }
    assert.equal(lorena.state, 'JUMP');
    assert.equal(lorena.animId, 'forwardJump');

    stepMatch(state, { ...empty, a2L: true }, empty);
    assert.equal(lorena.state, 'ATTACK');
    assert.equal(lorena.animId, 'forwardAirAttack2');
    assert.ok(lorena.vx > 0);
  }
});
