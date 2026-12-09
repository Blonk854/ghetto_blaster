import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

function readPngDims(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function makeFightingFixture(facing: 1 | -1, x = 400) {
  const empty = createEmptyInput();
  const state = createMatchState('dylan', 'soy', 'medium');
  const [dylan, soy] = state.fighters;
  for (let t = 0; t < ROUND_INTRO_FRAMES + 2; t++) {
    stepMatch(state, empty, empty);
    if (String(state.phase) === 'FIGHTING') break;
  }
  dylan.x = x;
  soy.x = facing === 1 ? 820 : 120;
  stepMatch(state, empty, empty);
  assert.equal(dylan.facing, facing);
  return { state, dylan, soy };
}

test('Dylan jump and jumpLand metadata match 2x PNG atlases without altering other fighters', () => {
  const jumpMeta = animationFor('dylan', 'neutralJump');
  assert.equal(jumpMeta.frameCount, 3);
  assert.equal(jumpMeta.frameWidth, 192);
  assert.equal(jumpMeta.frameHeight, 216);
  assert.equal(jumpMeta.footPivotX, 96);
  assert.equal(jumpMeta.footPivotY, 200);

  const jumpPng = readPngDims('public/assets/animations/dylan/jump.png');
  assert.equal(jumpPng.width, 192 * SPRITE_BAKE_SCALE * 3);
  assert.equal(jumpPng.height, 216 * SPRITE_BAKE_SCALE);

  const landMeta = animationFor('dylan', 'jumpLand');
  assert.equal(landMeta.frameCount, 1);
  assert.equal(landMeta.frameWidth, 192);
  assert.equal(landMeta.frameHeight, 200);
  assert.equal(landMeta.footPivotX, 96);
  assert.equal(landMeta.footPivotY, 184);

  const landPng = readPngDims('public/assets/animations/dylan/jump-land.png');
  assert.equal(landPng.width, 192 * SPRITE_BAKE_SCALE);
  assert.equal(landPng.height, 200 * SPRITE_BAKE_SCALE);

  // Other fighters keep their own metadata unchanged
  assert.equal(animationFor('soy', 'neutralJump').frameCount, 2);
  assert.equal(animationFor('lorena', 'neutralJump').frameCount, 2);
  assert.equal(animationFor('lorena', 'jumpLand').frameCount, 1);
  assert.equal(animationFor('damian', 'neutralJump').frameCount, 2);
});

test('Dylan straight-up jump plays [0 -> 1 -> 2 -> 1 -> 0] across the arc, lands in jumpLand, and returns to idle in both facings', () => {
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    const { state, dylan } = makeFightingFixture(facing, facing === 1 ? 300 : 660);

    // Takeoff
    stepMatch(state, { ...empty, up: true }, empty);
    assert.equal(String(dylan.state), 'JUMP');
    assert.equal(String(dylan.animId), 'neutralJump');
    assert.equal(dylan.vx, 0);

    const timeline: Array<{ frame: number; y: number; vy: number }> = [
      { frame: dylan.animFrame, y: dylan.y, vy: dylan.vy },
    ];

    for (let t = 0; t < 60 && dylan.y < GROUND_Y; t++) {
      stepMatch(state, empty, empty);
      if (dylan.y < GROUND_Y) {
        assert.equal(String(dylan.state), 'JUMP');
        assert.equal(String(dylan.animId), 'neutralJump');
        timeline.push({ frame: dylan.animFrame, y: dylan.y, vy: dylan.vy });
      }
    }

    // Touchdown -> LAND (jumpLand)
    assert.equal(dylan.y, GROUND_Y);
    assert.equal(String(dylan.state), 'LAND');
    assert.equal(String(dylan.animId), 'jumpLand');
    assert.equal(dylan.animFrame, 0);

    // Collapse run sequence to verify [0, 1, 2, 1, 0]
    const compressed: Array<{ frame: number; ticks: number }> = [];
    for (const sample of timeline) {
      const last = compressed[compressed.length - 1];
      if (!last || last.frame !== sample.frame) {
        compressed.push({ frame: sample.frame, ticks: 1 });
      } else {
        last.ticks += 1;
      }
    }
    assert.deepEqual(
      compressed.map((s) => s.frame),
      [0, 1, 2, 1, 0],
      `Expected symmetrical [0, 1, 2, 1, 0] neutral jump progression for facing ${facing}`
    );

    if (facing === 1) {
      console.log('Dylan neutralJump arc timeline:', compressed);
    }

    // Finish landing lag -> IDLE
    for (let t = 0; t < 6 && String(dylan.state) === 'LAND'; t++) {
      stepMatch(state, empty, empty);
    }
    assert.equal(String(dylan.state), 'IDLE');
    assert.equal(String(dylan.animId), 'idle');
  }
});

test('Dylan diagonal jump keeps directional momentum and neutral jump recovers to neutralJump after early air attack or jumpLand on late air attack', () => {
  const empty = createEmptyInput();
  const { state, dylan } = makeFightingFixture(1, 300);

  // Diagonal forward jump keeps procedural ascent/apex/descent until forwardJump is painted
  stepMatch(state, { ...empty, up: true, right: true }, empty);
  assert.equal(String(dylan.state), 'JUMP');
  assert.equal(String(dylan.animId), 'jumpAscent');
  assert.equal(dylan.vx, CHARACTERS.dylan.jumpVelocityX);
  for (let t = 0; t < 60 && dylan.y < GROUND_Y; t++) {
    stepMatch(state, empty, empty);
  }
  assert.equal(String(dylan.state), 'LAND');
  assert.equal(String(dylan.animId), 'jumpLand');

  // Recover to idle before neutral air-attack check
  for (let t = 0; t < 6; t++) stepMatch(state, empty, empty);
  assert.equal(String(dylan.state), 'IDLE');

  // Early air punch during neutralJump resumes neutralJump mid-air
  stepMatch(state, { ...empty, up: true }, empty);
  assert.equal(String(dylan.animId), 'neutralJump');
  stepMatch(state, { ...empty, a1L: true }, empty);
  assert.equal(String(dylan.state), 'ATTACK');

  const move = CHARACTERS.dylan.moves.airA1;
  const total = move.startup + move.active + move.recovery;
  for (let t = 0; t < total; t++) {
    stepMatch(state, empty, empty);
  }
  assert.equal(String(dylan.state), 'JUMP');
  assert.equal(String(dylan.animId), 'neutralJump');
  assert.ok(dylan.y < GROUND_Y);

  // Land then test late air punch cancelling straight into jumpLand
  for (let t = 0; t < 40 && String(dylan.state) !== 'IDLE'; t++) {
    stepMatch(state, empty, empty);
  }
  stepMatch(state, { ...empty, up: true }, empty);
  for (let t = 0; t < 28; t++) {
    stepMatch(state, empty, empty);
  }
  stepMatch(state, { ...empty, a1L: true }, empty);
  assert.equal(String(dylan.state), 'ATTACK');
  for (let t = 0; t < 20 && dylan.y < GROUND_Y; t++) {
    stepMatch(state, empty, empty);
  }
  assert.equal(String(dylan.state), 'LAND');
  assert.equal(String(dylan.animId), 'jumpLand');
});
