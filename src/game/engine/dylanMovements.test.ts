import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

function readPngDims(path: string): { width: number; height: number } {
  const buf = fs.readFileSync(path);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('Dylan painted sprite metadata matches 2x PNG atlases without altering other fighters', () => {
  const specs = [
    { id: 'idle' as const, file: 'public/assets/animations/dylan/idle.png', fc: 4, fw: 192, fh: 200, py: 184, dur: 7, loop: true },
    { id: 'walkForward' as const, file: 'public/assets/animations/dylan/walking.png', fc: 8, fw: 192, fh: 200, py: 184, dur: 4, loop: true },
    { id: 'walkBackward' as const, file: 'public/assets/animations/dylan/walking.png', fc: 8, fw: 192, fh: 200, py: 184, dur: 4, loop: true },
    { id: 'neutralJump' as const, file: 'public/assets/animations/dylan/jump.png', fc: 3, fw: 192, fh: 216, py: 200, dur: 10, loop: false },
    { id: 'forwardJump' as const, file: 'public/assets/animations/dylan/forward-jump.png', fc: 7, fw: 192, fh: 216, py: 200, dur: 6, loop: false },
    { id: 'jumpLand' as const, file: 'public/assets/animations/dylan/jump-land.png', fc: 1, fw: 192, fh: 200, py: 184, dur: 3, loop: false },
  ];

  for (const s of specs) {
    const meta = animationFor('dylan', s.id);
    assert.equal(meta.frameCount, s.fc);
    assert.equal(meta.frameWidth, s.fw);
    assert.equal(meta.frameHeight, s.fh);
    assert.equal(meta.footPivotX, 96);
    assert.equal(meta.footPivotY, s.py);
    assert.equal(meta.frameDuration, s.dur);
    assert.equal(meta.loop, s.loop);

    const png = readPngDims(s.file);
    assert.equal(png.width, s.fw * SPRITE_BAKE_SCALE * s.fc);
    assert.equal(png.height, s.fh * SPRITE_BAKE_SCALE);
  }

  assert.equal(animationFor('damian', 'idle').frameCount, 6);
  assert.equal(animationFor('damian', 'walkForward').frameCount, 6);
  assert.equal(animationFor('damian', 'neutralJump').frameCount, 2);
  assert.equal(animationFor('damian', 'forwardJump').frameCount, 6);
  assert.equal(animationFor('damian', 'jumpLand').frameCount, 2);
});

test('Dylan neutral jump visits all 3 height-synced painted frames and lands in jumpLand', () => {
  const empty = createEmptyInput();
  const state = createMatchState('dylan', 'damian', 'medium');
  state.phase = 'FIGHTING';
  state.fighters.forEach((f) => {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  });
  const dylan = state.fighters[0];

  stepMatch(state, { ...empty, up: true }, empty);
  assert.equal(String(dylan.state), 'JUMP');
  assert.equal(String(dylan.animId), 'neutralJump');

  const jumpFrames: number[] = [];
  let landed = false;
  for (let t = 0; t < 60; t++) {
    stepMatch(state, empty, empty);
    if (String(dylan.state) === 'JUMP') {
      assert.equal(String(dylan.animId), 'neutralJump');
      assert.ok(dylan.animFrame >= 0 && dylan.animFrame < 3);
      jumpFrames.push(dylan.animFrame);
    } else if (String(dylan.state) === 'LAND') {
      landed = true;
      assert.equal(String(dylan.animId), 'jumpLand');
      assert.equal(dylan.animFrame, 0);
      assert.equal(dylan.y, GROUND_Y);
      break;
    }
  }

  assert.equal(landed, true);
  assert.equal(jumpFrames.includes(0), true);
  assert.equal(jumpFrames.includes(1), true);
  assert.equal(jumpFrames.includes(2), true);
  // Apex is frame 2 flanked by ascent/descent frames 0 and 1
  const firstApex = jumpFrames.indexOf(2);
  assert.ok(firstApex > 0 && jumpFrames.lastIndexOf(2) < jumpFrames.length - 1);
});

test('Dylan forward jump visits all 7 flip frames sequentially in both facings and lands in jumpLand -> idle', () => {
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    const state = createMatchState('dylan', 'damian', 'medium');
    state.phase = 'FIGHTING';
    state.fighters.forEach((f) => {
      f.state = 'IDLE';
      f.animId = 'idle';
      f.invulnFrames = 0;
    });
    const [dylan, damian] = state.fighters;
    dylan.x = 500;
    damian.x = facing === 1 ? 760 : 240;
    dylan.facing = facing;

    const jumpInput = facing === 1 ? { ...empty, up: true, right: true } : { ...empty, up: true, left: true };
    stepMatch(state, jumpInput, empty);
    assert.equal(String(dylan.state), 'JUMP');
    assert.equal(String(dylan.animId), 'forwardJump');
    assert.ok(dylan.vx * facing > 0);

    const seenFrames: number[] = [dylan.animFrame];
    let sawLand = false;
    let returnedIdle = false;
    for (let t = 0; t < 60; t++) {
      stepMatch(state, empty, empty);
      if (String(dylan.state) === 'JUMP') {
        assert.equal(String(dylan.animId), 'forwardJump');
        assert.ok(dylan.animFrame >= 0 && dylan.animFrame <= 6);
        if (seenFrames[seenFrames.length - 1] !== dylan.animFrame) {
          assert.equal(dylan.animFrame, seenFrames[seenFrames.length - 1] + 1);
          seenFrames.push(dylan.animFrame);
        }
      } else if (String(dylan.state) === 'LAND') {
        sawLand = true;
        assert.equal(String(dylan.animId), 'jumpLand');
        assert.equal(dylan.y, GROUND_Y);
      } else if (sawLand && String(dylan.state) === 'IDLE') {
        returnedIdle = true;
        assert.equal(String(dylan.animId), 'idle');
        break;
      }
    }

    assert.deepEqual(seenFrames, [0, 1, 2, 3, 4, 5, 6]);
    assert.equal(sawLand, true);
    assert.equal(returnedIdle, true);
  }
});

test('Dylan backward jump does not trigger forwardJump and air attack during forwardJump recovers to frame 6', () => {
  const empty = createEmptyInput();
  const state = createMatchState('dylan', 'damian', 'medium');
  state.phase = 'FIGHTING';
  state.fighters.forEach((f) => {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  });
  const [dylan, damian] = state.fighters;
  dylan.x = 500;
  damian.x = 760;

  // Backward jump uses jumpAscent/jumpApex/jumpDescent rather than forwardJump
  stepMatch(state, { ...empty, up: true, left: true }, empty);
  assert.equal(String(dylan.state), 'JUMP');
  assert.notEqual(String(dylan.animId), 'forwardJump');

  // Reset and test forwardJump -> early air jab recovery while still airborne
  const state2 = createMatchState('dylan', 'damian', 'medium');
  state2.phase = 'FIGHTING';
  state2.fighters.forEach((f) => {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  });
  const [d2, opp2] = state2.fighters;
  d2.x = 500;
  opp2.x = 800;

  stepMatch(state2, { ...empty, up: true, right: true }, empty);
  assert.equal(String(d2.animId), 'forwardJump');
  // Trigger air attack on tick 2
  stepMatch(state2, { ...empty, a1L: true }, empty);
  assert.equal(String(d2.state), 'ATTACK');

  let recoveredToFwdJump = false;
  for (let t = 0; t < 40; t++) {
    stepMatch(state2, empty, empty);
    if (String(d2.state) === 'JUMP') {
      recoveredToFwdJump = true;
      assert.equal(String(d2.animId), 'forwardJump');
      assert.equal(d2.animFrame, 6);
      break;
    }
  }
  assert.equal(recoveredToFwdJump, true);
});

test('Dylan walkForward and walkBackward cycle cleanly across 8 frames', () => {
  const empty = createEmptyInput();
  const state = createMatchState('dylan', 'damian', 'medium');
  state.phase = 'FIGHTING';
  state.fighters.forEach((f) => {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  });
  const [dylan, damian] = state.fighters;
  dylan.x = 500;
  damian.x = 760;

  const fwdFrames = new Set<number>();
  for (let t = 0; t < 34; t++) {
    stepMatch(state, { ...empty, right: true }, empty);
    assert.equal(String(dylan.animId), 'walkForward');
    fwdFrames.add(dylan.animFrame);
  }
  assert.deepEqual([...fwdFrames].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);

  const backFrames = new Set<number>();
  for (let t = 0; t < 34; t++) {
    stepMatch(state, { ...empty, left: true }, empty);
    assert.equal(String(dylan.animId), 'walkBackward');
    backFrames.add(dylan.animFrame);
  }
  assert.deepEqual([...backFrames].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);
});
