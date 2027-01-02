import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import type { MoveData } from '../types';
import { getFighterHurtbox } from './combatHelpers';
import { canChainCancel, resolveNormalMove } from './inputBuffer';
import { GROUND_Y, ROUND_END_FRAMES, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

function readPngDims(path: string): { width: number; height: number } {
  const buf = fs.readFileSync(path);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('Dylan plants on the fight cue, enters guard and can buffer the opener from either side', () => {
  const empty = createEmptyInput();
  const holds = [16, 5, 5, 12, 5, 4, 6, 5, 6, 4];
  assert.deepEqual(animationFor('dylan', 'intro').frameDurations, holds);
  const poses = holds.flatMap((ticks, i) => Array(ticks).fill(i));
  for (const slot of [0, 1] as const) {
    const state = createMatchState(slot ? 'damian' : 'dylan', slot ? 'dylan' : 'damian', 'medium');
    const dylan = state.fighters[slot];
    const x = dylan.x;
    for (let t = 0; t < ROUND_INTRO_FRAMES; t++) {
      assert.equal(dylan.state, 'INTRO');
      assert.equal(dylan.x, x);
      assert.equal(dylan.y, GROUND_Y);
      assert.equal(dylan.facing, slot ? -1 : 1);
      assert.equal(dylan.animId, t < poses.length ? 'intro' : 'idle');
      assert.equal(dylan.animFrame, poses[t] ?? Math.floor((t - poses.length) / 7));
      if (t === 58) {
        assert.equal(dylan.animFrame, 8);
        assert.ok(state.audioEvents.includes('announcerFight'));
      }
      const input = { ...empty, a1L: t === ROUND_INTRO_FRAMES - 3 };
      stepMatch(state, slot ? empty : input, slot ? input : empty);
    }
    assert.equal(state.phase, 'FIGHTING');
    assert.equal(dylan.animId, 'idle');
    assert.equal(dylan.animFrame, 0);
    stepMatch(state, empty, empty);
    assert.equal(dylan.animId, 'attack1L');

    state.phase = 'ROUND_END';
    state.phaseFrame = ROUND_END_FRAMES - 1;
    stepMatch(state, empty, empty);
    const next = state.fighters[slot];
    assert.equal(state.roundNumber, 2);
    assert.deepEqual([next.animId, next.animFrame, next.animTick], ['intro', 0, 0]);
  }
});

test('Dylan painted sprite metadata matches 2x PNG atlases without altering other fighters', () => {
  const specs = [
    { id: 'intro' as const, file: 'public/assets/animations/dylan/intro.png', fc: 10, fw: 192, fh: 200, py: 184, dur: 16, loop: false },
    { id: 'idle' as const, file: 'public/assets/animations/dylan/idle.png', fc: 4, fw: 192, fh: 200, py: 184, dur: 7, loop: true },
    { id: 'walkForward' as const, file: 'public/assets/animations/dylan/walking.png', fc: 8, fw: 192, fh: 200, py: 184, dur: 4, loop: true },
    { id: 'walkBackward' as const, file: 'public/assets/animations/dylan/walking.png', fc: 8, fw: 192, fh: 200, py: 184, dur: 4, loop: true },
    { id: 'crouchDown' as const, file: 'public/assets/animations/dylan/crouch-down.png', fc: 2, fw: 192, fh: 200, py: 184, dur: 3, loop: false },
    { id: 'crouchIdle' as const, file: 'public/assets/animations/dylan/crouch.png', fc: 1, fw: 192, fh: 200, py: 184, dur: 9, loop: true },
    { id: 'crouchUp' as const, file: 'public/assets/animations/dylan/crouch-down.png', fc: 2, fw: 192, fh: 200, py: 184, dur: 3, loop: false },
    { id: 'neutralJump' as const, file: 'public/assets/animations/dylan/jump.png', fc: 3, fw: 192, fh: 216, py: 200, dur: 10, loop: false },
    { id: 'forwardJump' as const, file: 'public/assets/animations/dylan/forward-jump.png', fc: 7, fw: 192, fh: 216, py: 200, dur: 6, loop: false },
    { id: 'jumpAscent' as const, file: 'public/assets/animations/dylan/backward-jump-ascent.png', fc: 6, fw: 192, fh: 216, py: 200, dur: 3, loop: false },
    { id: 'jumpApex' as const, file: 'public/assets/animations/dylan/backward-jump-apex.png', fc: 1, fw: 192, fh: 216, py: 200, dur: 6, loop: false },
    { id: 'jumpDescent' as const, file: 'public/assets/animations/dylan/backward-jump-descent.png', fc: 5, fw: 192, fh: 216, py: 200, dur: 3, loop: false },
    { id: 'jumpLand' as const, file: 'public/assets/animations/dylan/jump-land.png', fc: 1, fw: 192, fh: 200, py: 184, dur: 3, loop: false },
    { id: 'attack1L' as const, file: 'public/assets/animations/dylan/light-punch.png', fc: 3, fw: 192, fh: 200, py: 184, dur: 3, loop: false },
    { id: 'attack1M' as const, file: 'public/assets/animations/dylan/medium-punch.png', fc: 4, fw: 208, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'attack1H' as const, file: 'public/assets/animations/dylan/heavy-punch.png', fc: 5, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'attack2L' as const, file: 'public/assets/animations/dylan/light-kick.png', fc: 3, fw: 208, fh: 200, py: 184, dur: 3, loop: false },
    { id: 'attack2M' as const, file: 'public/assets/animations/dylan/medium-kick.png', fc: 7, fw: 224, fh: 216, py: 200, dur: 4, loop: false },
    { id: 'attack2H' as const, file: 'public/assets/animations/dylan/heavy-kick.png', fc: 7, fw: 224, fh: 232, py: 216, dur: 5, loop: false },
    { id: 'forwardAttack2H' as const, file: 'public/assets/animations/dylan/forward-heavy-kick.png', fc: 8, fw: 224, fh: 216, py: 200, dur: 4, loop: false },
    { id: 'crouchAttack1' as const, file: 'public/assets/animations/dylan/crouch-light-punch.png', fc: 3, fw: 208, fh: 200, py: 184, dur: 3, loop: false },
    { id: 'crouchAttack1M' as const, file: 'public/assets/animations/dylan/crouch-medium-punch.png', fc: 3, fw: 208, fh: 200, py: 184, dur: 3, loop: false },
    { id: 'crouchAttack1H' as const, file: 'public/assets/animations/dylan/crouch-heavy-punch.png', fc: 5, fw: 208, fh: 200, py: 184, dur: 3, loop: false },
    { id: 'crouchAttack2L' as const, file: 'public/assets/animations/dylan/crouch-light-kick.png', fc: 3, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'crouchAttack2M' as const, file: 'public/assets/animations/dylan/crouch-medium-kick.png', fc: 6, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'crouchAttack2' as const, file: 'public/assets/animations/dylan/crouch-heavy-kick.png', fc: 7, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'airAttack1' as const, file: 'public/assets/animations/dylan/jump-light-punch.png', fc: 3, fw: 192, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'airAttack1M' as const, file: 'public/assets/animations/dylan/jump-medium-punch.png', fc: 4, fw: 192, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'airAttack1H' as const, file: 'public/assets/animations/dylan/jump-heavy-punch.png', fc: 6, fw: 192, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'forwardAirAttack1' as const, file: 'public/assets/animations/dylan/forward-jump-light-punch.png', fc: 4, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'forwardAirAttack1M' as const, file: 'public/assets/animations/dylan/forward-jump-medium-punch.png', fc: 5, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'forwardAirAttack1H' as const, file: 'public/assets/animations/dylan/forward-jump-heavy-punch.png', fc: 6, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'airAttack2' as const, file: 'public/assets/animations/dylan/jump-light-kick.png', fc: 3, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'airAttack2M' as const, file: 'public/assets/animations/dylan/jump-medium-kick.png', fc: 5, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'airAttack2H' as const, file: 'public/assets/animations/dylan/jump-heavy-kick.png', fc: 7, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'forwardAirAttack2' as const, file: 'public/assets/animations/dylan/forward-jump-light-kick.png', fc: 4, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'forwardAirAttack2M' as const, file: 'public/assets/animations/dylan/forward-jump-medium-kick.png', fc: 5, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'forwardAirAttack2H' as const, file: 'public/assets/animations/dylan/forward-jump-heavy-kick.png', fc: 6, fw: 224, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'blockStand' as const, file: 'public/assets/animations/dylan/block-stand.png', fc: 1, fw: 192, fh: 200, py: 184, dur: 6, loop: false },
    { id: 'blockCrouch' as const, file: 'public/assets/animations/dylan/block-crouch.png', fc: 1, fw: 192, fh: 200, py: 184, dur: 6, loop: false },
    { id: 'special1' as const, file: 'public/assets/animations/dylan/disc-golf.png', fc: 9, fw: 192, fh: 200, py: 184, dur: 4, loop: false },
    { id: 'special2' as const, file: 'public/assets/animations/dylan/flash-upswing.png', fc: 10, fw: 256, fh: 232, px: 128, py: 216, dur: 4, loop: false },
  ];

  for (const s of specs) {
    const meta = animationFor('dylan', s.id);
    assert.equal(meta.frameCount, s.fc);
    assert.equal(meta.frameWidth, s.fw);
    assert.equal(meta.frameHeight, s.fh);
    assert.equal(meta.footPivotX, s.px ?? 96);
    assert.equal(meta.footPivotY, s.py);
    assert.equal(meta.frameDuration, s.dur);
    assert.equal(meta.loop, s.loop);

    const png = readPngDims(s.file);
    assert.equal(png.width, s.fw * SPRITE_BAKE_SCALE * s.fc);
    assert.equal(png.height, s.fh * SPRITE_BAKE_SCALE);
  }

  assert.equal(animationFor('damian', 'idle').frameCount, 4);
  assert.deepEqual(animationFor('damian', 'idle').frameDurations, [14, 7, 14, 7]);
  assert.equal(animationFor('damian', 'walkForward').frameCount, 4);
  assert.equal(animationFor('damian', 'crouchIdle').frameCount, 1);
  assert.equal(animationFor('damian', 'neutralJump').frameCount, 3);
  assert.deepEqual(animationFor('damian', 'neutralJump').frameDurations, [15, 6, 14]);
  assert.equal(animationFor('damian', 'forwardJump').frameCount, 6);
  assert.equal(animationFor('damian', 'jumpLand').frameCount, 3);
  assert.deepEqual(animationFor('damian', 'jumpLand').frameDurations, [1, 2, 2]);
  assert.equal(animationFor('damian', 'attack1L').frameCount, 3);
  assert.equal(animationFor('damian', 'attack1M').frameCount, 3);
  assert.equal(animationFor('damian', 'attack1H').frameCount, 7);
  assert.equal(animationFor('damian', 'blockStand').frameCount, 1);
  assert.equal(animationFor('damian', 'blockCrouch').frameCount, 1);
});

test('Disc Golf calls out once, releases on the fifth drawing and recovers on both sides', () => {
  const empty = createEmptyInput();
  const expected = [3, 4, 2, 1, 4, 3, 5, 5, 6].flatMap((hold, i) => Array(hold).fill(i));
  for (const facing of [1, -1] as const) {
    for (const button of ['a1L', 'a1M', 'a1H'] as const) {
      const state = createMatchState('dylan', 'damian', 'medium');
      for (let tick = 0; tick < 96; tick++) stepMatch(state, empty, empty);
      const [dylan, target] = state.fighters;
      dylan.x = 480 - facing * 165;
      target.x = 480 + facing * 165;
      const back = facing === 1 ? 'left' : 'right';
      const forward = facing === 1 ? 'right' : 'left';
      for (let tick = 0; tick < 32; tick++) stepMatch(state, { ...empty, down: true, [back]: true }, empty);

      const calls: number[] = [], throws: number[] = [], frames: number[] = [];
      for (let tick = 0; tick < 65; tick++) {
        stepMatch(state, tick === 0 ? { ...empty, [forward]: true, [button]: true } : empty, empty);
        for (const cue of state.audioEvents) {
          if (cue === 'discGolf') calls.push(tick);
          if (cue === 'discThrow') throws.push(tick);
        }
        if (dylan.animId === 'special1') frames.push(dylan.animFrame);
        if (tick < 10) assert.equal(state.projectiles.length, 0);
        if (tick === 10) {
          assert.equal(dylan.currentMove?.name, 'Disc Golf');
          assert.equal(dylan.animFrame, 4);
          assert.equal(state.projectiles.length, 1);
          assert.equal(state.projectiles[0].vx, facing * 8.6);
        }
      }
      assert.deepEqual(calls, [0]);
      assert.deepEqual(throws, [10]);
      assert.deepEqual(frames, expected);
      assert.equal(target.health, CHARACTERS.damian.maxHealth - 80);
      assert.equal(dylan.animId, 'idle');
    }
  }
});

test('Flash Upswing reaches the snap on tick 5 and the landing on tick 34 on both sides', () => {
  const empty = createEmptyInput();
  const expected = [2, 3, 2, 3, 3, 3, 3, 4, 4, 7].flatMap((hold, i) => Array(hold).fill(i));
  for (const facing of [1, -1] as const) {
    for (const button of ['a2L', 'a2M', 'a2H'] as const) {
      const state = createMatchState('dylan', 'damian', 'medium');
      for (let tick = 0; tick < 96; tick++) stepMatch(state, empty, empty);
      const [dylan, target] = state.fighters;
      dylan.x = 480 - 185 * facing;
      target.x = 480 + 185 * facing;
      for (let tick = 0; tick < 32; tick++) stepMatch(state, { ...empty, down: true }, empty);
      for (const [tick, frame] of expected.entries()) {
        stepMatch(state, tick === 0 ? { ...empty, up: true, [button]: true } : empty, empty);
        assert.equal(String(dylan.animId), 'special2');
        assert.equal(dylan.animFrame, frame);
        assert.equal(dylan.facing, facing);
        if (tick === 5) assert.equal(dylan.currentMove?.startup, tick);
      }
      stepMatch(state, empty, empty);
      assert.equal(String(dylan.animId), 'jumpLand');
      assert.equal(dylan.y, GROUND_Y);
      for (let tick = 0; tick < 5; tick++) stepMatch(state, empty, empty);
      assert.equal(String(dylan.animId), 'idle');
    }
  }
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

test('Dylan backward jump plays all 12 poses over 39 ticks and lands on both sides', () => {
  const empty = createEmptyInput();
  const state = createMatchState('dylan', 'dylan', 'medium');
  for (let t = 0; t < ROUND_INTRO_FRAMES; t++) stepMatch(state, empty, empty);
  const starts = state.fighters.map(f => f.x);
  stepMatch(state, { ...empty, up: true, left: true }, { ...empty, up: true, right: true });
  for (const [id, holds] of [
    ['jumpAscent', [3, 3, 3, 3, 3, 2]],
    ['jumpApex', [6]],
    ['jumpDescent', [3, 3, 3, 3, 4]],
  ] as const) {
    assert.deepEqual(animationFor('dylan', id).frameDurations, holds);
    for (const pose of holds.flatMap((ticks, i) => Array(ticks).fill(i))) {
      for (const f of state.fighters) {
        assert.equal(f.state, 'JUMP');
        assert.equal(f.animId, id);
        assert.equal(f.animFrame, pose);
        assert.ok(f.y < GROUND_Y);
      }
      stepMatch(state, empty, empty);
    }
  }
  for (let t = 0; t < 5; t++) {
    for (const [i, f] of state.fighters.entries()) {
      assert.equal(f.animId, 'jumpLand');
      assert.equal(f.y, GROUND_Y);
      assert.ok(Math.abs(f.x - starts[i] + f.facing * 152.1) < 1e-6);
    }
    stepMatch(state, empty, empty);
  }
  for (const f of state.fighters) assert.equal(f.animId, 'idle');
});

test('Dylan recovers upright after interrupting a backward jump with an early punch or kick', () => {
  const empty = createEmptyInput();
  for (const button of ['a1L', 'a2H']) {
    const state = createMatchState('dylan', 'dylan', 'medium');
    for (let t = 0; t < ROUND_INTRO_FRAMES; t++) stepMatch(state, empty, empty);
    stepMatch(state, { ...empty, up: true, left: true }, { ...empty, up: true, right: true });
    const attack = { ...empty, [button]: true };
    stepMatch(state, attack, attack);
    for (const f of state.fighters) assert.equal(f.state, 'ATTACK');
    let recoveryTicks = 0;
    for (let t = 0; t < 45 && state.fighters[0].state !== 'LAND'; t++) {
      stepMatch(state, empty, empty);
      for (const f of state.fighters) {
        if (f.state === 'JUMP') {
          assert.equal(f.animId, 'neutralJump');
          recoveryTicks++;
        }
      }
    }
    assert.ok(recoveryTicks > 0);
    for (const f of state.fighters) assert.equal(f.animId, 'jumpLand');
  }
});

test('Dylan air attack during forwardJump recovers to frame 6', () => {
  const empty = createEmptyInput();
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

test('Dylan crouch plays 6-tick crouchDown, holds 1-frame crouchIdle with reduced hurtbox, and plays 6-tick crouchUp in both facings', () => {
  const empty = createEmptyInput();
  const standHeight = CHARACTERS.dylan.pushHeight;
  const crouchHeight = Math.round(CHARACTERS.dylan.pushHeight * 0.68);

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

    const standHurt = getFighterHurtbox(dylan);
    assert.equal(standHurt.bottom - standHurt.top, standHeight);

    const downFrames: number[] = [];
    for (let t = 0; t < 6; t++) {
      stepMatch(state, { ...empty, down: true }, empty);
      assert.equal(String(dylan.state), 'CROUCH_DOWN');
      assert.equal(String(dylan.animId), 'crouchDown');
      assert.equal(dylan.facing, facing);
      downFrames.push(dylan.animFrame);
      const hurt = getFighterHurtbox(dylan);
      assert.equal(hurt.bottom - hurt.top, crouchHeight);
    }
    assert.deepEqual(downFrames, [0, 0, 1, 1, 1, 1]);

    // Tick 7 enters CROUCH and holds 1-frame crouchIdle while Down remains held
    for (let t = 0; t < 12; t++) {
      stepMatch(state, { ...empty, down: true }, empty);
      assert.equal(String(dylan.state), 'CROUCH');
      assert.equal(String(dylan.animId), 'crouchIdle');
      assert.equal(dylan.animFrame, 0);
      assert.equal(dylan.vx, 0);
      const hurt = getFighterHurtbox(dylan);
      assert.equal(hurt.bottom - hurt.top, crouchHeight);
    }

    // Releasing Down plays 6-tick crouchUp then returns to IDLE
    const upFrames: number[] = [];
    for (let t = 0; t < 6; t++) {
      stepMatch(state, empty, empty);
      assert.equal(String(dylan.state), 'CROUCH_UP');
      assert.equal(String(dylan.animId), 'crouchUp');
      upFrames.push(dylan.animFrame);
    }
    assert.deepEqual(upFrames, [0, 0, 1, 1, 1, 1]);

    stepMatch(state, empty, empty);
    assert.equal(String(dylan.state), 'IDLE');
    assert.equal(String(dylan.animId), 'idle');
    const recoveredHurt = getFighterHurtbox(dylan);
    assert.equal(recoveredHurt.bottom - recoveredHurt.top, standHeight);
  }
});

test('Dylan mid-crouch transition reversal continues from the current half/deep pose and crouch block recovers to crouchIdle', () => {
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

  // Tap down for 1 tick (crouchDown frame 0 = half-crouch), then release immediately -> jumps straight to crouchUp frame 1 (half-crouch)
  stepMatch(state, { ...empty, down: true }, empty);
  assert.equal(String(dylan.state), 'CROUCH_DOWN');
  assert.equal(dylan.animFrame, 0);
  stepMatch(state, empty, empty);
  assert.equal(String(dylan.state), 'CROUCH_UP');
  assert.equal(String(dylan.animId), 'crouchUp');
  assert.equal(dylan.animFrame, 1);

  // Reach full crouch, start standing up (crouchUp frame 0 = deep crouch), then re-press down -> jumps straight to crouchDown frame 1 (deep crouch)
  for (let t = 0; t < 10; t++) stepMatch(state, { ...empty, down: true }, empty);
  assert.equal(String(dylan.state), 'CROUCH');
  stepMatch(state, empty, empty);
  assert.equal(String(dylan.state), 'CROUCH_UP');
  assert.equal(dylan.animFrame, 0);
  stepMatch(state, { ...empty, down: true }, empty);
  assert.equal(String(dylan.state), 'CROUCH_DOWN');
  assert.equal(String(dylan.animId), 'crouchDown');
  assert.equal(dylan.animFrame, 1);

  // Blocking a low attack while holding down-back recovers directly to CROUCH (crouchIdle) while down remains held
  dylan.x = 360;
  damian.x = 450;
  dylan.facing = 1;
  damian.facing = -1;
  const lowStrike: MoveData = {
    id: 'a2L',
    name: 'Test low',
    anim: 'crouchAttack2L',
    startup: 1,
    active: 3,
    recovery: 10,
    damage: 50,
    chipDamage: 5,
    hitstun: 12,
    blockstun: 6,
    hitstop: 3,
    knockbackX: 4,
    knockbackY: 0,
    knockdown: false,
    hitLevel: 'low',
    cancelable: false,
    hitbox: { x: 10, y: -48, w: 110, h: 48 },
  };
  damian.state = 'ATTACK';
  damian.stateFrame = 0;
  damian.currentMove = lowStrike;
  damian.moveHasHit = false;
  damian.animId = lowStrike.anim;
  damian.animFrame = 0;

  stepMatch(state, { ...empty, down: true, left: true }, empty);
  assert.equal(String(dylan.state), 'BLOCK_CROUCH');
  for (let t = 0; t < 16 && String(dylan.state) === 'BLOCK_CROUCH'; t++) {
    stepMatch(state, { ...empty, down: true }, empty);
  }
  assert.equal(String(dylan.state), 'CROUCH');
  assert.equal(String(dylan.animId), 'crouchIdle');
  assert.equal(dylan.animFrame, 0);
});

test('Dylan standing and crouching block work in both facings with chip damage, hurtbox rules, high/low guard, and clean recovery', () => {
  const empty = createEmptyInput();
  const standHeight = CHARACTERS.dylan.pushHeight;
  const crouchHeight = Math.round(CHARACTERS.dylan.pushHeight * 0.68);

  const makeStrike = (hitLevel: MoveData['hitLevel'], overrides: Partial<MoveData> = {}): MoveData => ({
    id: 'a1M',
    name: `Test ${hitLevel}`,
    anim: 'attack1M',
    startup: 1,
    active: 3,
    recovery: 10,
    damage: 60,
    chipDamage: 8,
    hitstun: 14,
    blockstun: 8,
    hitstop: 5,
    knockbackX: 6,
    knockbackY: 0,
    knockdown: false,
    hitLevel,
    cancelable: false,
    hitbox: { x: 10, y: -110, w: 110, h: 105 },
    ...overrides,
  });

  const setup = (facing: 1 | -1, move: MoveData) => {
    const state = createMatchState('dylan', 'damian', 'medium');
    state.phase = 'FIGHTING';
    const [dylan, opp] = state.fighters;
    dylan.state = 'IDLE';
    dylan.animId = 'idle';
    dylan.animFrame = 0;
    dylan.invulnFrames = 0;
    dylan.y = GROUND_Y;
    dylan.x = facing === 1 ? 360 : 540;
    dylan.facing = facing;
    // These chip and recoil fixtures start with Back already held.
    dylan.prevInput = { ...empty, left: facing === 1, right: facing === -1 };

    opp.state = 'ATTACK';
    opp.stateFrame = 0;
    opp.currentMove = move;
    opp.moveHasHit = false;
    opp.animId = move.anim;
    opp.animFrame = 0;
    opp.invulnFrames = 0;
    opp.y = GROUND_Y;
    opp.x = 450;
    opp.facing = facing === 1 ? -1 : 1;
    return state;
  };

  for (const facing of [1, -1] as const) {
    // 1. Standing block against mid/overhead
    const standState = setup(facing, makeStrike('overhead', { damage: 70, chipDamage: 9, blockstun: 8 }));
    const [dStand] = standState.fighters;
    const holdBack = facing === 1 ? { ...empty, left: true } : { ...empty, right: true };
    stepMatch(standState, holdBack, empty);
    assert.equal(String(dStand.state), 'BLOCK_STAND');
    assert.equal(String(dStand.animId), 'blockStand');
    assert.equal(dStand.animFrame, 0);
    assert.equal(dStand.health, CHARACTERS.dylan.maxHealth - 9);
    assert.equal(getFighterHurtbox(dStand).bottom - getFighterHurtbox(dStand).top, standHeight);
    assert.equal(standState.audioEvents.includes('block'), true);
    assert.equal(standState.effects.some((e) => e.kind === 'block'), true);

    for (let t = 0; t < 20 && String(dStand.state) === 'BLOCK_STAND'; t++) {
      stepMatch(standState, empty, empty);
      if (String(dStand.state) === 'BLOCK_STAND') {
        assert.equal(String(dStand.animId), 'blockStand');
        assert.equal(dStand.animFrame, 0);
      }
    }
    assert.equal(String(dStand.state), 'IDLE');
    assert.equal(String(dStand.animId), 'idle');

    // 2. Crouching block against low
    const crouchState = setup(
      facing,
      makeStrike('low', { damage: 55, chipDamage: 6, blockstun: 7, hitbox: { x: 10, y: -48, w: 110, h: 48 } })
    );
    const [dCrouch] = crouchState.fighters;
    const holdDownBack = facing === 1 ? { ...empty, down: true, left: true } : { ...empty, down: true, right: true };
    stepMatch(crouchState, holdDownBack, empty);
    assert.equal(String(dCrouch.state), 'BLOCK_CROUCH');
    assert.equal(String(dCrouch.animId), 'blockCrouch');
    assert.equal(dCrouch.animFrame, 0);
    assert.equal(dCrouch.health, CHARACTERS.dylan.maxHealth - 6);
    assert.equal(getFighterHurtbox(dCrouch).bottom - getFighterHurtbox(dCrouch).top, crouchHeight);

    for (let t = 0; t < 20 && String(dCrouch.state) === 'BLOCK_CROUCH'; t++) {
      stepMatch(crouchState, { ...empty, down: true }, empty);
      if (String(dCrouch.state) === 'BLOCK_CROUCH') {
        assert.equal(String(dCrouch.animId), 'blockCrouch');
        assert.equal(dCrouch.animFrame, 0);
      }
    }
    assert.equal(String(dCrouch.state), 'CROUCH');
    assert.equal(String(dCrouch.animId), 'crouchIdle');
  }

  // 3. Guard mixups + stand-to-crouch blockstring transition
  const overVsCrouch = setup(1, makeStrike('overhead', { damage: 65, chipDamage: 6 }));
  stepMatch(overVsCrouch, { ...empty, down: true, left: true }, empty);
  assert.equal(String(overVsCrouch.fighters[0].state), 'HITSTUN');
  assert.equal(overVsCrouch.fighters[0].health, CHARACTERS.dylan.maxHealth - 65);

  const lowVsStand = setup(1, makeStrike('low', { damage: 50, chipDamage: 5, hitbox: { x: 10, y: -48, w: 110, h: 48 } }));
  stepMatch(lowVsStand, { ...empty, left: true }, empty);
  assert.equal(String(lowVsStand.fighters[0].state), 'HITSTUN');
  assert.equal(lowVsStand.fighters[0].health, CHARACTERS.dylan.maxHealth - 50);

  const chainState = setup(1, makeStrike('high', { damage: 40, chipDamage: 4, blockstun: 12, hitstop: 3 }));
  const [dChain, oppChain] = chainState.fighters;
  stepMatch(chainState, { ...empty, left: true }, empty);
  assert.equal(String(dChain.state), 'BLOCK_STAND');
  assert.equal(String(dChain.animId), 'blockStand');
  chainState.hitstopFrames = 0;
  const lowFollowup = makeStrike('low', { damage: 45, chipDamage: 5, blockstun: 10, hitstop: 3, hitbox: { x: 10, y: -48, w: 110, h: 48 } });
  oppChain.state = 'ATTACK';
  oppChain.stateFrame = 0;
  oppChain.currentMove = lowFollowup;
  oppChain.moveHasHit = false;
  oppChain.animId = lowFollowup.anim;
  stepMatch(chainState, { ...empty, down: true, left: true }, empty);
  assert.equal(String(dChain.state), 'BLOCK_CROUCH');
  assert.equal(String(dChain.animId), 'blockCrouch');
  assert.equal(dChain.animFrame, 0);
  assert.equal(dChain.health, CHARACTERS.dylan.maxHealth - 9);
});

test('Dylan standing L. Punch (attack1L) matches the painted poses in both facings and connects on the second drawing', () => {
  const empty = createEmptyInput();
  const jab = CHARACTERS.dylan.moves.a1L;
  assert.equal(jab.anim, 'attack1L');
  assert.equal(jab.startup, 4);
  assert.equal(jab.active, 3);
  assert.equal(jab.recovery, 8);
  assert.equal(jab.damage, 40);

  for (const facing of [1, -1] as const) {
    // 1. Check every pose on a miss, including the last recovery tick.
    const whiffState = createMatchState('dylan', 'damian', 'medium');
    whiffState.phase = 'FIGHTING';
    const [dWhiff, oppWhiff] = whiffState.fighters;
    dWhiff.state = 'IDLE';
    dWhiff.animId = 'idle';
    dWhiff.invulnFrames = 0;
    dWhiff.x = 500;
    dWhiff.facing = facing;
    oppWhiff.state = 'IDLE';
    oppWhiff.animId = 'idle';
    oppWhiff.invulnFrames = 0;
    oppWhiff.x = facing === 1 ? 820 : 180;
    oppWhiff.facing = facing === 1 ? -1 : 1;

    const frames: number[] = [];
    stepMatch(whiffState, { ...empty, a1L: true }, empty);
    assert.equal(String(dWhiff.state), 'ATTACK');
    assert.equal(String(dWhiff.animId), 'attack1L');
    frames.push(dWhiff.animFrame);

    for (let t = 0; t < 20 && String(dWhiff.state) === 'ATTACK'; t++) {
      stepMatch(whiffState, empty, empty);
      if (String(dWhiff.state) === 'ATTACK') {
        assert.equal(String(dWhiff.animId), 'attack1L');
        frames.push(dWhiff.animFrame);
      }
    }

    const holds = [4, 3, 8];
    assert.deepEqual(animationFor('dylan', jab.anim).frameDurations, holds);
    assert.deepEqual(frames, holds.flatMap((ticks, frame) => Array(ticks).fill(frame)));
    assert.equal(String(dWhiff.state), 'IDLE');
    assert.equal(String(dWhiff.animId), 'idle');

    // 2. Contact timing at close (80px) and tip poke (115px) range
    for (const distance of [80, 115]) {
      const hitState = createMatchState('dylan', 'damian', 'medium');
      hitState.phase = 'FIGHTING';
      const [dHit, oppHit] = hitState.fighters;
      dHit.state = 'IDLE';
      dHit.animId = 'idle';
      dHit.invulnFrames = 0;
      dHit.x = 500;
      dHit.facing = facing;
      oppHit.state = 'IDLE';
      oppHit.animId = 'idle';
      oppHit.invulnFrames = 0;
      oppHit.x = 500 + facing * distance;
      oppHit.facing = facing === 1 ? -1 : 1;

      let connectedTick = -1;
      let frameAtHit = -1;
      for (let t = 0; t < 16; t++) {
        stepMatch(hitState, t === 0 ? { ...empty, a1L: true } : empty, empty);
        if (oppHit.health < CHARACTERS.damian.maxHealth) {
          connectedTick = t;
          frameAtHit = dHit.animFrame;
          break;
        }
      }

      assert.equal(connectedTick, jab.startup, `expected hit on tick ${jab.startup} at dist=${distance}, facing=${facing}`);
      assert.equal(frameAtHit, 1);
      assert.equal(oppHit.health, CHARACTERS.damian.maxHealth - jab.damage);
      assert.equal(String(oppHit.state), 'HITSTUN');
      assert.ok(hitState.hitsparks.length > 0);
      assert.equal(hitState.audioEvents.includes('hitLight'), true);
    }
  }

  // 3. Standing and crouching guard both block standing high jab
  for (const crouchGuard of [false, true]) {
    const blkState = createMatchState('dylan', 'damian', 'medium');
    blkState.phase = 'FIGHTING';
    const [dAtk, oppDef] = blkState.fighters;
    dAtk.state = 'IDLE';
    dAtk.animId = 'idle';
    dAtk.invulnFrames = 0;
    dAtk.x = 400;
    dAtk.facing = 1;
    oppDef.state = crouchGuard ? 'CROUCH' : 'IDLE';
    oppDef.animId = crouchGuard ? 'crouchIdle' : 'idle';
    oppDef.invulnFrames = 0;
    oppDef.x = 490;
    oppDef.facing = -1;

    const p2Guard = crouchGuard ? { ...empty, down: true, right: true } : { ...empty, right: true };
    for (let t = 0; t < 10; t++) {
      stepMatch(blkState, t === 0 ? { ...empty, a1L: true } : empty, p2Guard);
      if (String(oppDef.state) === 'BLOCK_STAND' || String(oppDef.state) === 'BLOCK_CROUCH') break;
    }
    assert.equal(String(oppDef.state), crouchGuard ? 'BLOCK_CROUCH' : 'BLOCK_STAND');
    assert.equal(oppDef.health, CHARACTERS.damian.maxHealth - jab.chipDamage);
  }
});

test('Dylan standing M. Punch (attack1M) Reverse Straight matches the painted poses in both facings and connects on the second drawing', () => {
  const empty = createEmptyInput();
  const backfist = CHARACTERS.dylan.moves.a1M;
  assert.equal(backfist.name, 'Reverse Straight');
  assert.equal(backfist.anim, 'attack1M');
  assert.equal(backfist.startup, 7);
  assert.equal(backfist.active, 5);
  assert.equal(backfist.recovery, 11);
  assert.equal(backfist.damage, 76);

  for (const facing of [1, -1] as const) {
    // 1. Check every pose on a miss, including the last recovery tick.
    const whiffState = createMatchState('dylan', 'damian', 'medium');
    whiffState.phase = 'FIGHTING';
    const [dWhiff, oppWhiff] = whiffState.fighters;
    dWhiff.state = 'IDLE';
    dWhiff.animId = 'idle';
    dWhiff.invulnFrames = 0;
    dWhiff.x = 500;
    dWhiff.facing = facing;
    oppWhiff.state = 'IDLE';
    oppWhiff.animId = 'idle';
    oppWhiff.invulnFrames = 0;
    oppWhiff.x = facing === 1 ? 820 : 180;
    oppWhiff.facing = facing === 1 ? -1 : 1;

    const frames: number[] = [];
    stepMatch(whiffState, { ...empty, a1M: true }, empty);
    assert.equal(String(dWhiff.state), 'ATTACK');
    assert.equal(String(dWhiff.animId), 'attack1M');
    frames.push(dWhiff.animFrame);

    for (let t = 0; t < 28 && String(dWhiff.state) === 'ATTACK'; t++) {
      stepMatch(whiffState, empty, empty);
      if (String(dWhiff.state) === 'ATTACK') {
        assert.equal(String(dWhiff.animId), 'attack1M');
        frames.push(dWhiff.animFrame);
      }
    }

    const holds = [7, 5, 5, 6];
    assert.deepEqual(animationFor('dylan', backfist.anim).frameDurations, holds);
    assert.deepEqual(frames, holds.flatMap((ticks, frame) => Array(ticks).fill(frame)));
    assert.equal(String(dWhiff.state), 'IDLE');
    assert.equal(String(dWhiff.animId), 'idle');

    // 2. Contact timing at close (85px) and tip poke (135px) range
    for (const distance of [85, 135]) {
      const hitState = createMatchState('dylan', 'damian', 'medium');
      hitState.phase = 'FIGHTING';
      const [dHit, oppHit] = hitState.fighters;
      dHit.state = 'IDLE';
      dHit.animId = 'idle';
      dHit.invulnFrames = 0;
      dHit.x = 500;
      dHit.facing = facing;
      oppHit.state = 'IDLE';
      oppHit.animId = 'idle';
      oppHit.invulnFrames = 0;
      oppHit.x = 500 + facing * distance;
      oppHit.facing = facing === 1 ? -1 : 1;

      let connectedTick = -1;
      let frameAtHit = -1;
      for (let t = 0; t < 20; t++) {
        stepMatch(hitState, t === 0 ? { ...empty, a1M: true } : empty, empty);
        if (oppHit.health < CHARACTERS.damian.maxHealth) {
          connectedTick = t;
          frameAtHit = dHit.animFrame;
          break;
        }
      }

      assert.equal(connectedTick, backfist.startup, `expected hit on tick ${backfist.startup} at dist=${distance}, facing=${facing}`);
      assert.equal(frameAtHit, 1);
      assert.equal(oppHit.health, CHARACTERS.damian.maxHealth - backfist.damage);
      assert.equal(String(oppHit.state), 'HITSTUN');
      assert.equal(oppHit.stunFrames, backfist.hitstun);
      assert.ok(hitState.hitsparks.length > 0);
      assert.equal(hitState.audioEvents.includes('hitLight'), true);
    }
  }

  // 3. Standing and crouching guard both block standing mid Spinning Backfist
  for (const crouchGuard of [false, true]) {
    const blkState = createMatchState('dylan', 'damian', 'medium');
    blkState.phase = 'FIGHTING';
    const [dAtk, oppDef] = blkState.fighters;
    dAtk.state = 'IDLE';
    dAtk.animId = 'idle';
    dAtk.invulnFrames = 0;
    dAtk.x = 400;
    dAtk.facing = 1;
    oppDef.state = crouchGuard ? 'CROUCH' : 'IDLE';
    oppDef.animId = crouchGuard ? 'crouchIdle' : 'idle';
    oppDef.invulnFrames = 0;
    oppDef.x = 505;
    oppDef.facing = -1;

    const p2Guard = crouchGuard ? { ...empty, down: true, right: true } : { ...empty, right: true };
    for (let t = 0; t < 12; t++) {
      stepMatch(blkState, t === 0 ? { ...empty, a1M: true } : empty, p2Guard);
      if (String(oppDef.state) === 'BLOCK_STAND' || String(oppDef.state) === 'BLOCK_CROUCH') break;
    }
    assert.equal(String(oppDef.state), crouchGuard ? 'BLOCK_CROUCH' : 'BLOCK_STAND');
    assert.equal(oppDef.health, CHARACTERS.damian.maxHealth - backfist.chipDamage);
  }
});

test('Dylan standing H. Punch (attack1H) Spinning Backfist matches the painted poses in both facings and connects on the third drawing', () => {
  const empty = createEmptyInput();
  const spinBackfist = CHARACTERS.dylan.moves.a1H;
  assert.equal(spinBackfist.name, 'Spinning Backfist');
  assert.equal(spinBackfist.anim, 'attack1H');
  assert.equal(spinBackfist.startup, 13);
  assert.equal(spinBackfist.active, 6);
  assert.equal(spinBackfist.recovery, 20);
  assert.equal(spinBackfist.damage, 116);

  for (const facing of [1, -1] as const) {
    // 1. Check every pose on a miss, including the last recovery tick.
    const whiffState = createMatchState('dylan', 'damian', 'medium');
    whiffState.phase = 'FIGHTING';
    const [dWhiff, oppWhiff] = whiffState.fighters;
    dWhiff.state = 'IDLE';
    dWhiff.animId = 'idle';
    dWhiff.invulnFrames = 0;
    dWhiff.x = 500;
    dWhiff.facing = facing;
    oppWhiff.state = 'IDLE';
    oppWhiff.animId = 'idle';
    oppWhiff.invulnFrames = 0;
    oppWhiff.x = facing === 1 ? 820 : 180;
    oppWhiff.facing = facing === 1 ? -1 : 1;

    const frames: number[] = [];
    stepMatch(whiffState, { ...empty, a1H: true }, empty);
    assert.equal(String(dWhiff.state), 'ATTACK');
    assert.equal(String(dWhiff.animId), 'attack1H');
    frames.push(dWhiff.animFrame);

    for (let t = 0; t < 40 && String(dWhiff.state) === 'ATTACK'; t++) {
      stepMatch(whiffState, empty, empty);
      if (String(dWhiff.state) === 'ATTACK') {
        assert.equal(String(dWhiff.animId), 'attack1H');
        frames.push(dWhiff.animFrame);
      }
    }

    const holds = [6, 7, 6, 9, 11];
    assert.deepEqual(animationFor('dylan', spinBackfist.anim).frameDurations, holds);
    assert.deepEqual(frames, holds.flatMap((ticks, frame) => Array(ticks).fill(frame)));
    assert.equal(String(dWhiff.state), 'IDLE');
    assert.equal(String(dWhiff.animId), 'idle');

    // 2. Contact timing at close (90px) and tip poke (145px) range
    for (const distance of [90, 145]) {
      const hitState = createMatchState('dylan', 'damian', 'medium');
      hitState.phase = 'FIGHTING';
      const [dHit, oppHit] = hitState.fighters;
      dHit.state = 'IDLE';
      dHit.animId = 'idle';
      dHit.invulnFrames = 0;
      dHit.x = 500;
      dHit.facing = facing;
      oppHit.state = 'IDLE';
      oppHit.animId = 'idle';
      oppHit.invulnFrames = 0;
      oppHit.x = 500 + facing * distance;
      oppHit.facing = facing === 1 ? -1 : 1;

      let connectedTick = -1;
      let frameAtHit = -1;
      for (let t = 0; t < 24; t++) {
        stepMatch(hitState, t === 0 ? { ...empty, a1H: true } : empty, empty);
        if (oppHit.health < CHARACTERS.damian.maxHealth) {
          connectedTick = t;
          frameAtHit = dHit.animFrame;
          break;
        }
      }

      assert.equal(connectedTick, spinBackfist.startup, `expected hit on tick ${spinBackfist.startup} at dist=${distance}, facing=${facing}`);
      assert.equal(frameAtHit, 2);
      assert.equal(oppHit.health, CHARACTERS.damian.maxHealth - spinBackfist.damage);
      assert.equal(String(oppHit.state), 'HITSTUN');
      assert.equal(oppHit.stunFrames, spinBackfist.hitstun);
      assert.ok(hitState.hitsparks.length > 0);
      assert.equal(hitState.audioEvents.includes('hitHeavy'), true);
    }
  }

  // 3. Standing and crouching guard both block standing mid Spinning Backfist
  for (const crouchGuard of [false, true]) {
    const blkState = createMatchState('dylan', 'damian', 'medium');
    blkState.phase = 'FIGHTING';
    const [dAtk, oppDef] = blkState.fighters;
    dAtk.state = 'IDLE';
    dAtk.animId = 'idle';
    dAtk.invulnFrames = 0;
    dAtk.x = 400;
    dAtk.facing = 1;
    oppDef.state = crouchGuard ? 'CROUCH' : 'IDLE';
    oppDef.animId = crouchGuard ? 'crouchIdle' : 'idle';
    oppDef.invulnFrames = 0;
    oppDef.x = 515;
    oppDef.facing = -1;

    const p2Guard = crouchGuard ? { ...empty, down: true, right: true } : { ...empty, right: true };
    for (let t = 0; t < 16; t++) {
      stepMatch(blkState, t === 0 ? { ...empty, a1H: true } : empty, p2Guard);
      if (String(oppDef.state) === 'BLOCK_STAND' || String(oppDef.state) === 'BLOCK_CROUCH') break;
    }
    assert.equal(String(oppDef.state), crouchGuard ? 'BLOCK_CROUCH' : 'BLOCK_STAND');
    assert.equal(oppDef.health, CHARACTERS.damian.maxHealth - spinBackfist.chipDamage);
  }
});

test('Dylan Forward + H. Kick (forwardAttack2H) Reverse Spin Kick phase-syncs [4, 3, 3, 4, 5, 5, 5, 8], preserves Flash Upswing/Sweep/neutral HK, and connects heavy on frame 4', () => {
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    const fwdKick = facing === 1 ? { ...empty, right: true, a2H: true } : { ...empty, left: true, a2H: true };
    const backKick = facing === 1 ? { ...empty, left: true, a2H: true } : { ...empty, right: true, a2H: true };
    const downFwdKick = facing === 1 ? { ...empty, down: true, right: true, a2H: true } : { ...empty, down: true, left: true, a2H: true };

    // 1. Whiff timing: exact [4, 3, 3, 4, 5, 5, 5, 8] frames across 37 ticks, forward advance, then IDLE
    const whiffState = createMatchState('dylan', 'damian', 'medium');
    whiffState.phase = 'FIGHTING';
    const [dWhiff, oppWhiff] = whiffState.fighters;
    dWhiff.state = 'IDLE';
    dWhiff.animId = 'idle';
    dWhiff.invulnFrames = 0;
    dWhiff.x = 500;
    dWhiff.facing = facing;
    oppWhiff.state = 'IDLE';
    oppWhiff.animId = 'idle';
    oppWhiff.invulnFrames = 0;
    oppWhiff.x = facing === 1 ? 860 : 140;
    oppWhiff.facing = facing === 1 ? -1 : 1;

    const frames: number[] = [];
    stepMatch(whiffState, fwdKick, empty);
    assert.equal(String(dWhiff.state), 'ATTACK');
    assert.equal(String(dWhiff.animId), 'forwardAttack2H');
    assert.equal(dWhiff.currentMove?.name, 'Reverse Spin Kick');
    frames.push(dWhiff.animFrame);

    for (let t = 0; t < 44 && String(dWhiff.state) === 'ATTACK'; t++) {
      stepMatch(whiffState, empty, empty);
      if (String(dWhiff.state) === 'ATTACK') {
        assert.equal(String(dWhiff.animId), 'forwardAttack2H');
        frames.push(dWhiff.animFrame);
      }
    }

    assert.deepEqual(frames, [
      ...Array(4).fill(0),
      ...Array(3).fill(1),
      ...Array(3).fill(2),
      ...Array(4).fill(3),
      ...Array(5).fill(4),
      ...Array(5).fill(5),
      ...Array(5).fill(6),
      ...Array(8).fill(7),
    ]);
    assert.equal(String(dWhiff.state), 'IDLE');
    assert.equal(String(dWhiff.animId), 'idle');
    assert.ok((dWhiff.x - 500) * facing > 45, 'Reverse Spin Kick advances forward cleanly');

    // 2. Neutral/Back H. Kick stays attack2H, Down-Forward stays crouchAttack2, and Down-charged Up-Forward stays Flash Upswing
    for (const altInput of [{ ...empty, a2H: true }, backKick]) {
      const altState = createMatchState('dylan', 'damian', 'medium');
      altState.phase = 'FIGHTING';
      altState.fighters.forEach((f) => {
        f.state = 'IDLE';
        f.animId = 'idle';
        f.invulnFrames = 0;
      });
      altState.fighters[0].x = 500;
      altState.fighters[1].x = facing === 1 ? 820 : 180;
      altState.fighters[0].facing = facing;
      stepMatch(altState, altInput, empty);
      assert.equal(String(altState.fighters[0].animId), 'attack2H');
    }

    const crouchState = createMatchState('dylan', 'damian', 'medium');
    crouchState.phase = 'FIGHTING';
    crouchState.fighters.forEach((f) => {
      f.state = 'IDLE';
      f.animId = 'idle';
      f.invulnFrames = 0;
    });
    crouchState.fighters[0].x = 500;
    crouchState.fighters[1].x = facing === 1 ? 820 : 180;
    crouchState.fighters[0].facing = facing;
    stepMatch(crouchState, downFwdKick, empty);
    assert.equal(String(crouchState.fighters[0].animId), 'crouchAttack2');

    const flashState = createMatchState('dylan', 'damian', 'medium');
    flashState.phase = 'FIGHTING';
    flashState.fighters.forEach((f) => {
      f.state = 'IDLE';
      f.animId = 'idle';
      f.invulnFrames = 0;
    });
    flashState.fighters[0].x = 500;
    flashState.fighters[1].x = facing === 1 ? 820 : 180;
    flashState.fighters[0].facing = facing;
    flashState.fighters[0].chargeDownWindow = 10;
    const upFwdKick = facing === 1 ? { ...empty, up: true, right: true, a2H: true } : { ...empty, up: true, left: true, a2H: true };
    stepMatch(flashState, upFwdKick, empty);
    assert.equal(String(flashState.fighters[0].animId), 'special2');

    // 3. Contact timing at close (95px) and extended (170px) distance on active frame 4
    for (const distance of [95, 170]) {
      const hitState = createMatchState('dylan', 'damian', 'medium');
      hitState.phase = 'FIGHTING';
      const [dHit, oppHit] = hitState.fighters;
      dHit.state = 'IDLE';
      dHit.animId = 'idle';
      dHit.invulnFrames = 0;
      dHit.x = 500;
      dHit.facing = facing;
      oppHit.state = 'IDLE';
      oppHit.animId = 'idle';
      oppHit.invulnFrames = 0;
      oppHit.x = 500 + facing * distance;
      oppHit.facing = facing === 1 ? -1 : 1;

      let connectedTick = -1;
      let frameAtHit = -1;
      let sawSwingHeavy = false;
      for (let t = 0; t < 24; t++) {
        stepMatch(hitState, t === 0 ? fwdKick : empty, empty);
        if (t === 0) sawSwingHeavy = hitState.audioEvents.includes('swingHeavy');
        if (oppHit.health < CHARACTERS.damian.maxHealth) {
          connectedTick = t;
          frameAtHit = dHit.animFrame;
          break;
        }
      }

      assert.equal(sawSwingHeavy, true);
      assert.equal(connectedTick, 14, `expected hit on tick 14 at dist=${distance}, facing=${facing}`);
      assert.equal(frameAtHit, 4);
      assert.equal(oppHit.health, CHARACTERS.damian.maxHealth - 112);
      assert.equal(String(oppHit.state), 'HITSTUN');
      assert.equal(oppHit.stunFrames, 24);
      assert.ok(hitState.hitsparks.length > 0);
      assert.equal(hitState.audioEvents.includes('hitHeavy'), true);
    }
  }

  // 4. Standing and crouching guard both block standing mid Reverse Spin Kick
  for (const crouchGuard of [false, true]) {
    const blkState = createMatchState('dylan', 'damian', 'medium');
    blkState.phase = 'FIGHTING';
    const [dAtk, oppDef] = blkState.fighters;
    dAtk.state = 'IDLE';
    dAtk.animId = 'idle';
    dAtk.invulnFrames = 0;
    dAtk.x = 400;
    dAtk.facing = 1;
    oppDef.state = crouchGuard ? 'CROUCH' : 'IDLE';
    oppDef.animId = crouchGuard ? 'crouchIdle' : 'idle';
    oppDef.invulnFrames = 0;
    oppDef.x = 535;
    oppDef.facing = -1;

    const p2Guard = crouchGuard ? { ...empty, down: true, right: true } : { ...empty, right: true };
    for (let t = 0; t < 20; t++) {
      stepMatch(blkState, t === 0 ? { ...empty, right: true, a2H: true } : empty, p2Guard);
      if (String(oppDef.state) === 'BLOCK_STAND' || String(oppDef.state) === 'BLOCK_CROUCH') break;
    }
    assert.equal(String(oppDef.state), crouchGuard ? 'BLOCK_CROUCH' : 'BLOCK_STAND');
    assert.equal(oppDef.health, CHARACTERS.damian.maxHealth);
  }

  // 5. Chain cancel from Reverse Straight (a1M) into Reverse Spin Kick (Forward + a2H)
  const chainState = createMatchState('dylan', 'damian', 'medium');
  chainState.phase = 'FIGHTING';
  const [dChain, oppChain] = chainState.fighters;
  dChain.state = 'IDLE';
  dChain.animId = 'idle';
  dChain.invulnFrames = 0;
  dChain.x = 500;
  dChain.facing = 1;
  oppChain.state = 'IDLE';
  oppChain.animId = 'idle';
  oppChain.invulnFrames = 0;
  oppChain.x = 595;
  oppChain.facing = -1;

  for (let t = 0; t < 12; t++) {
    stepMatch(chainState, t === 0 ? { ...empty, a1M: true } : empty, empty);
    if (oppChain.health < CHARACTERS.damian.maxHealth) break;
  }
  chainState.hitstopFrames = 0;
  let canceledToFhk = false;
  for (let t = 0; t < 10; t++) {
    stepMatch(chainState, t === 0 ? { ...empty, right: true, a2H: true } : { ...empty, right: true }, empty);
    if (chainState.fighters[0].animId === 'forwardAttack2H') {
      canceledToFhk = true;
      break;
    }
  }
  assert.equal(canceledToFhk, true);
});

test('Dylan standing M. Kick (attack2M) Side Thrust Kick matches the painted poses in both facings, connects on the third drawing, and chain-cancels on hit', () => {
  const empty = createEmptyInput();
  const sideThrustKick = CHARACTERS.dylan.moves.a2M;
  assert.equal(sideThrustKick.name, 'Side Thrust Kick');
  assert.equal(sideThrustKick.anim, 'attack2M');
  assert.equal(sideThrustKick.startup, 10);
  assert.equal(sideThrustKick.active, 5);
  assert.equal(sideThrustKick.recovery, 15);
  assert.equal(sideThrustKick.hitLevel, 'mid');
  assert.equal(sideThrustKick.damage, 82);

  for (const facing of [1, -1] as const) {
    const fwdKick = facing === 1 ? { ...empty, right: true, a2M: true } : { ...empty, left: true, a2M: true };
    const backKick = facing === 1 ? { ...empty, left: true, a2M: true } : { ...empty, right: true, a2M: true };

    // 1. Check every pose on a miss, including the last recovery tick.
    const whiffState = createMatchState('dylan', 'damian', 'medium');
    whiffState.phase = 'FIGHTING';
    const [dWhiff, oppWhiff] = whiffState.fighters;
    dWhiff.state = 'IDLE';
    dWhiff.animId = 'idle';
    dWhiff.invulnFrames = 0;
    dWhiff.x = 500;
    dWhiff.facing = facing;
    oppWhiff.state = 'IDLE';
    oppWhiff.animId = 'idle';
    oppWhiff.invulnFrames = 0;
    oppWhiff.x = facing === 1 ? 840 : 160;
    oppWhiff.facing = facing === 1 ? -1 : 1;

    const frames: number[] = [];
    stepMatch(whiffState, { ...empty, a2M: true }, empty);
    assert.equal(String(dWhiff.state), 'ATTACK');
    assert.equal(String(dWhiff.animId), 'attack2M');
    frames.push(dWhiff.animFrame);

    for (let t = 0; t < 32 && String(dWhiff.state) === 'ATTACK'; t++) {
      stepMatch(whiffState, empty, empty);
      if (String(dWhiff.state) === 'ATTACK') {
        assert.equal(String(dWhiff.animId), 'attack2M');
        frames.push(dWhiff.animFrame);
      }
    }

    const holds = [4, 6, 5, 4, 4, 4, 3];
    assert.deepEqual(animationFor('dylan', sideThrustKick.anim).frameDurations, holds);
    assert.deepEqual(frames, holds.flatMap((ticks, frame) => Array(ticks).fill(frame)));
    assert.equal(String(dWhiff.state), 'IDLE');
    assert.equal(String(dWhiff.animId), 'idle');

    // Standing directional holds still resolve to standing attack2M
    for (const dirInput of [fwdKick, backKick]) {
      const dirState = createMatchState('dylan', 'damian', 'medium');
      dirState.phase = 'FIGHTING';
      dirState.fighters.forEach((f) => {
        f.state = 'IDLE';
        f.animId = 'idle';
        f.invulnFrames = 0;
      });
      dirState.fighters[0].x = 500;
      dirState.fighters[0].facing = facing;
      dirState.fighters[1].x = facing === 1 ? 840 : 160;
      stepMatch(dirState, dirInput, empty);
      assert.equal(String(dirState.fighters[0].animId), 'attack2M');
    }

    // 2. Contact timing at close (85px) and extended poke (165px) range on active frame 2
    for (const distance of [85, 165]) {
      const hitState = createMatchState('dylan', 'damian', 'medium');
      hitState.phase = 'FIGHTING';
      const [dHit, oppHit] = hitState.fighters;
      dHit.state = 'IDLE';
      dHit.animId = 'idle';
      dHit.invulnFrames = 0;
      dHit.x = 500;
      dHit.facing = facing;
      oppHit.state = 'IDLE';
      oppHit.animId = 'idle';
      oppHit.invulnFrames = 0;
      oppHit.x = 500 + facing * distance;
      oppHit.facing = facing === 1 ? -1 : 1;

      let connectedTick = -1;
      let frameAtHit = -1;
      let sawSwingLight = false;
      for (let t = 0; t < 18; t++) {
        stepMatch(hitState, t === 0 ? { ...empty, a2M: true } : empty, empty);
        if (t === 0) sawSwingLight = hitState.audioEvents.includes('swingLight');
        if (oppHit.health < CHARACTERS.damian.maxHealth) {
          connectedTick = t;
          frameAtHit = dHit.animFrame;
          break;
        }
      }

      assert.equal(sawSwingLight, true);
      assert.equal(connectedTick, sideThrustKick.startup, `expected hit on tick ${sideThrustKick.startup} at dist=${distance}, facing=${facing}`);
      assert.equal(frameAtHit, 2);
      assert.equal(oppHit.health, CHARACTERS.damian.maxHealth - sideThrustKick.damage);
      assert.equal(String(oppHit.state), 'HITSTUN');
      assert.equal(oppHit.stunFrames, sideThrustKick.hitstun);
      assert.ok(hitState.hitsparks.length > 0);
      assert.equal(hitState.audioEvents.includes('hitLight'), true);
    }
  }

  // 3. Standing and crouching guard both block standing mid Side Thrust Kick, and unblocked crouching opponent gets hit
  for (const crouchGuard of [false, true]) {
    const blkState = createMatchState('dylan', 'damian', 'medium');
    blkState.phase = 'FIGHTING';
    const [dAtk, oppDef] = blkState.fighters;
    dAtk.state = 'IDLE';
    dAtk.animId = 'idle';
    dAtk.invulnFrames = 0;
    dAtk.x = 400;
    dAtk.facing = 1;
    oppDef.state = crouchGuard ? 'CROUCH' : 'IDLE';
    oppDef.animId = crouchGuard ? 'crouchIdle' : 'idle';
    oppDef.invulnFrames = 0;
    oppDef.x = 515;
    oppDef.facing = -1;

    const p2Guard = crouchGuard ? { ...empty, down: true, right: true } : { ...empty, right: true };
    for (let t = 0; t < 14; t++) {
      stepMatch(blkState, t === 0 ? { ...empty, a2M: true } : empty, p2Guard);
      if (String(oppDef.state) === 'BLOCK_STAND' || String(oppDef.state) === 'BLOCK_CROUCH') break;
    }
    assert.equal(String(oppDef.state), crouchGuard ? 'BLOCK_CROUCH' : 'BLOCK_STAND');
    assert.equal(oppDef.health, CHARACTERS.damian.maxHealth - sideThrustKick.chipDamage);
  }

  const crouchHitState = createMatchState('dylan', 'lorena', 'medium');
  crouchHitState.phase = 'FIGHTING';
  const [dAtkC, oppCrouch] = crouchHitState.fighters;
  dAtkC.state = 'IDLE';
  dAtkC.animId = 'idle';
  dAtkC.invulnFrames = 0;
  dAtkC.x = 400;
  dAtkC.facing = 1;
  oppCrouch.state = 'CROUCH';
  oppCrouch.animId = 'crouchIdle';
  oppCrouch.invulnFrames = 0;
  oppCrouch.x = 515;
  oppCrouch.facing = -1;
  for (let t = 0; t < 14; t++) {
    stepMatch(crouchHitState, t === 0 ? { ...empty, a2M: true } : empty, { ...empty, down: true });
    if (oppCrouch.health < CHARACTERS.lorena.maxHealth) break;
  }
  assert.equal(oppCrouch.health, CHARACTERS.lorena.maxHealth - sideThrustKick.damage);

  // 4. Chain cancel from Side Thrust Kick (a2M) into Reverse Spin Kick (Forward + a2H) on hit
  const chainState = createMatchState('dylan', 'damian', 'medium');
  chainState.phase = 'FIGHTING';
  const [dChain, oppChain] = chainState.fighters;
  dChain.state = 'IDLE';
  dChain.animId = 'idle';
  dChain.invulnFrames = 0;
  dChain.x = 500;
  dChain.facing = 1;
  oppChain.state = 'IDLE';
  oppChain.animId = 'idle';
  oppChain.invulnFrames = 0;
  oppChain.x = 595;
  oppChain.facing = -1;
  for (let t = 0; t < 12; t++) {
    stepMatch(chainState, t === 0 ? { ...empty, a2M: true } : empty, empty);
    if (oppChain.health < CHARACTERS.damian.maxHealth) break;
  }
  chainState.hitstopFrames = 0;
  let canceledToFhk = false;
  for (let t = 0; t < 10; t++) {
    stepMatch(chainState, t === 0 ? { ...empty, right: true, a2H: true } : { ...empty, right: true }, empty);
    if (chainState.fighters[0].animId === 'forwardAttack2H') {
      canceledToFhk = true;
      break;
    }
  }
  assert.equal(canceledToFhk, true);
});


test('Dylan standing L. Kick (attack2L) Quick Snap Kick matches the painted poses in both facings, connects on the second drawing, and chain-cancels on hit', () => {
  const empty = createEmptyInput();
  const snapKick = CHARACTERS.dylan.moves.a2L;
  assert.equal(snapKick.name, 'Quick Snap Kick');
  assert.equal(snapKick.anim, 'attack2L');
  assert.equal(snapKick.startup, 5);
  assert.equal(snapKick.active, 4);
  assert.equal(snapKick.recovery, 9);
  assert.equal(snapKick.damage, 44);
  assert.equal(snapKick.hitLevel, 'mid');

  for (const facing of [1, -1] as const) {
    // 1. Check every pose on a miss, including the last recovery tick.
    const whiffState = createMatchState('dylan', 'damian', 'medium');
    whiffState.phase = 'FIGHTING';
    const [dWhiff, oppWhiff] = whiffState.fighters;
    dWhiff.state = 'IDLE';
    dWhiff.animId = 'idle';
    dWhiff.invulnFrames = 0;
    dWhiff.x = 500;
    dWhiff.facing = facing;
    oppWhiff.state = 'IDLE';
    oppWhiff.animId = 'idle';
    oppWhiff.invulnFrames = 0;
    oppWhiff.x = facing === 1 ? 820 : 180;
    oppWhiff.facing = facing === 1 ? -1 : 1;

    const frames: number[] = [];
    stepMatch(whiffState, { ...empty, a2L: true }, empty);
    assert.equal(String(dWhiff.state), 'ATTACK');
    assert.equal(String(dWhiff.animId), 'attack2L');
    frames.push(dWhiff.animFrame);

    for (let t = 0; t < 24 && String(dWhiff.state) === 'ATTACK'; t++) {
      stepMatch(whiffState, empty, empty);
      if (String(dWhiff.state) === 'ATTACK') {
        assert.equal(String(dWhiff.animId), 'attack2L');
        frames.push(dWhiff.animFrame);
      }
    }

    const holds = [5, 4, 9];
    assert.deepEqual(animationFor('dylan', snapKick.anim).frameDurations, holds);
    assert.deepEqual(frames, holds.flatMap((ticks, frame) => Array(ticks).fill(frame)));
    assert.equal(String(dWhiff.state), 'IDLE');
    assert.equal(String(dWhiff.animId), 'idle');

    // 2. Contact timing at close (80px) and tip poke (135px) range on active frame 1
    for (const distance of [80, 135]) {
      const hitState = createMatchState('dylan', 'damian', 'medium');
      hitState.phase = 'FIGHTING';
      const [dHit, oppHit] = hitState.fighters;
      dHit.state = 'IDLE';
      dHit.animId = 'idle';
      dHit.invulnFrames = 0;
      dHit.x = 500;
      dHit.facing = facing;
      oppHit.state = 'IDLE';
      oppHit.animId = 'idle';
      oppHit.invulnFrames = 0;
      oppHit.x = 500 + facing * distance;
      oppHit.facing = facing === 1 ? -1 : 1;

      let connectedTick = -1;
      let frameAtHit = -1;
      let sawSwingLight = false;
      for (let t = 0; t < 16; t++) {
        stepMatch(hitState, t === 0 ? { ...empty, a2L: true } : empty, empty);
        if (t === 0) sawSwingLight = hitState.audioEvents.includes('swingLight');
        if (oppHit.health < CHARACTERS.damian.maxHealth) {
          connectedTick = t;
          frameAtHit = dHit.animFrame;
          break;
        }
      }

      assert.equal(sawSwingLight, true);
      assert.equal(connectedTick, snapKick.startup, `expected hit on tick ${snapKick.startup} at dist=${distance}, facing=${facing}`);
      assert.equal(frameAtHit, 1);
      assert.equal(oppHit.health, CHARACTERS.damian.maxHealth - snapKick.damage);
      assert.equal(String(oppHit.state), 'HITSTUN');
      assert.ok(hitState.hitsparks.length > 0);
      assert.equal(hitState.audioEvents.includes('hitLight'), true);
    }
  }

  // 3. Standing and crouching guard both block standing mid Quick Snap Kick, and crouching opponent gets hit if unblocked
  for (const crouchGuard of [false, true]) {
    const blkState = createMatchState('dylan', 'damian', 'medium');
    blkState.phase = 'FIGHTING';
    const [dAtk, oppDef] = blkState.fighters;
    dAtk.state = 'IDLE';
    dAtk.animId = 'idle';
    dAtk.invulnFrames = 0;
    dAtk.x = 400;
    dAtk.facing = 1;
    oppDef.state = crouchGuard ? 'CROUCH' : 'IDLE';
    oppDef.animId = crouchGuard ? 'crouchIdle' : 'idle';
    oppDef.invulnFrames = 0;
    oppDef.x = 495;
    oppDef.facing = -1;

    const p2Guard = crouchGuard ? { ...empty, down: true, right: true } : { ...empty, right: true };
    for (let t = 0; t < 12; t++) {
      stepMatch(blkState, t === 0 ? { ...empty, a2L: true } : empty, p2Guard);
      if (String(oppDef.state) === 'BLOCK_STAND' || String(oppDef.state) === 'BLOCK_CROUCH') break;
    }
    assert.equal(String(oppDef.state), crouchGuard ? 'BLOCK_CROUCH' : 'BLOCK_STAND');
    assert.equal(oppDef.health, CHARACTERS.damian.maxHealth - snapKick.chipDamage);
  }

  const crouchHitState = createMatchState('dylan', 'damian', 'medium');
  crouchHitState.phase = 'FIGHTING';
  const [dAtkC, oppCrouch] = crouchHitState.fighters;
  dAtkC.state = 'IDLE';
  dAtkC.animId = 'idle';
  dAtkC.invulnFrames = 0;
  dAtkC.x = 400;
  dAtkC.facing = 1;
  oppCrouch.state = 'CROUCH';
  oppCrouch.animId = 'crouchIdle';
  oppCrouch.invulnFrames = 0;
  oppCrouch.x = 505;
  oppCrouch.facing = -1;
  for (let t = 0; t < 12; t++) {
    stepMatch(crouchHitState, t === 0 ? { ...empty, a2L: true } : empty, { ...empty, down: true });
    if (oppCrouch.health < CHARACTERS.damian.maxHealth) break;
  }
  assert.equal(oppCrouch.health, CHARACTERS.damian.maxHealth - snapKick.damage);

  // 4. Chain cancel from Quick Snap Kick (a2L) into Reverse Spin Kick (Forward + a2H) on hit
  const chainState = createMatchState('dylan', 'damian', 'medium');
  chainState.phase = 'FIGHTING';
  const [dChain, oppChain] = chainState.fighters;
  dChain.state = 'IDLE';
  dChain.animId = 'idle';
  dChain.invulnFrames = 0;
  dChain.x = 500;
  dChain.facing = 1;
  oppChain.state = 'IDLE';
  oppChain.animId = 'idle';
  oppChain.invulnFrames = 0;
  oppChain.x = 595;
  oppChain.facing = -1;
  for (let t = 0; t < 10; t++) {
    stepMatch(chainState, t === 0 ? { ...empty, a2L: true } : empty, empty);
    if (oppChain.health < CHARACTERS.damian.maxHealth) break;
  }
  chainState.hitstopFrames = 0;
  let canceledToFhk = false;
  for (let t = 0; t < 10; t++) {
    stepMatch(chainState, t === 0 ? { ...empty, right: true, a2H: true } : { ...empty, right: true }, empty);
    if (chainState.fighters[0].animId === 'forwardAttack2H') {
      canceledToFhk = true;
      break;
    }
  }
  assert.equal(canceledToFhk, true);
});

test('Dylan standing H. Kick (attack2H) Standing Roundhouse matches the painted poses in both facings, connects on the third drawing, and blocks mid', () => {
  const empty = createEmptyInput();
  const roundhouse = CHARACTERS.dylan.moves.a2H;
  assert.equal(roundhouse.name, 'Standing Roundhouse');
  assert.equal(roundhouse.anim, 'attack2H');
  assert.equal(roundhouse.startup, 12);
  assert.equal(roundhouse.active, 6);
  assert.equal(roundhouse.recovery, 18);
  assert.equal(roundhouse.damage, 114);
  assert.equal(roundhouse.hitLevel, 'mid');
  assert.equal(roundhouse.knockdown, false);

  for (const facing of [1, -1] as const) {
    // 1. Check every pose on a miss, including the last recovery tick.
    const whiffState = createMatchState('dylan', 'damian', 'medium');
    whiffState.phase = 'FIGHTING';
    const [dWhiff, oppWhiff] = whiffState.fighters;
    dWhiff.state = 'IDLE';
    dWhiff.animId = 'idle';
    dWhiff.invulnFrames = 0;
    dWhiff.x = 500;
    dWhiff.facing = facing;
    oppWhiff.state = 'IDLE';
    oppWhiff.animId = 'idle';
    oppWhiff.invulnFrames = 0;
    oppWhiff.x = facing === 1 ? 820 : 180;
    oppWhiff.facing = facing === 1 ? -1 : 1;

    const frames: number[] = [];
    stepMatch(whiffState, { ...empty, a2H: true }, empty);
    assert.equal(String(dWhiff.state), 'ATTACK');
    assert.equal(String(dWhiff.animId), 'attack2H');
    frames.push(dWhiff.animFrame);

    for (let t = 0; t < 44 && String(dWhiff.state) === 'ATTACK'; t++) {
      stepMatch(whiffState, empty, empty);
      if (String(dWhiff.state) === 'ATTACK') {
        assert.equal(String(dWhiff.animId), 'attack2H');
        frames.push(dWhiff.animFrame);
      }
    }

    const holds = [5, 7, 6, 4, 4, 5, 5];
    assert.deepEqual(animationFor('dylan', roundhouse.anim).frameDurations, holds);
    assert.deepEqual(frames, holds.flatMap((ticks, frame) => Array(ticks).fill(frame)));
    assert.equal(String(dWhiff.state), 'IDLE');
    assert.equal(String(dWhiff.animId), 'idle');

    // 2. Contact timing at close (85px) and extended (145px) range on active frame 2
    for (const distance of [85, 145]) {
      const hitState = createMatchState('dylan', 'damian', 'medium');
      hitState.phase = 'FIGHTING';
      const [dHit, oppHit] = hitState.fighters;
      dHit.state = 'IDLE';
      dHit.animId = 'idle';
      dHit.invulnFrames = 0;
      dHit.x = 500;
      dHit.facing = facing;
      oppHit.state = 'IDLE';
      oppHit.animId = 'idle';
      oppHit.invulnFrames = 0;
      oppHit.x = 500 + facing * distance;
      oppHit.facing = facing === 1 ? -1 : 1;

      let connectedTick = -1;
      let frameAtHit = -1;
      let sawSwingHeavy = false;
      for (let t = 0; t < 24; t++) {
        stepMatch(hitState, t === 0 ? { ...empty, a2H: true } : empty, empty);
        if (t === 0) sawSwingHeavy = hitState.audioEvents.includes('swingHeavy');
        if (oppHit.health < CHARACTERS.damian.maxHealth) {
          connectedTick = t;
          frameAtHit = dHit.animFrame;
          break;
        }
      }

      assert.equal(sawSwingHeavy, true);
      assert.equal(connectedTick, roundhouse.startup, `expected hit on tick ${roundhouse.startup} at dist=${distance}, facing=${facing}`);
      assert.equal(frameAtHit, 2);
      assert.equal(oppHit.health, CHARACTERS.damian.maxHealth - roundhouse.damage);
      assert.equal(String(oppHit.state), 'HITSTUN');
      assert.ok(hitState.hitsparks.length > 0);
      assert.equal(hitState.audioEvents.includes('hitHeavy'), true);
    }
  }

  // 3. Standing and crouching guard both block standing mid Standing Roundhouse
  for (const crouchGuard of [false, true]) {
    const blkState = createMatchState('dylan', 'damian', 'medium');
    blkState.phase = 'FIGHTING';
    const [dAtk, oppDef] = blkState.fighters;
    dAtk.state = 'IDLE';
    dAtk.animId = 'idle';
    dAtk.invulnFrames = 0;
    dAtk.x = 400;
    dAtk.facing = 1;
    oppDef.state = crouchGuard ? 'CROUCH' : 'IDLE';
    oppDef.animId = crouchGuard ? 'crouchIdle' : 'idle';
    oppDef.invulnFrames = 0;
    oppDef.x = 520;
    oppDef.facing = -1;

    const p2Guard = crouchGuard ? { ...empty, down: true, right: true } : { ...empty, right: true };
    for (let t = 0; t < 20; t++) {
      stepMatch(blkState, t === 0 ? { ...empty, a2H: true } : empty, p2Guard);
      if (String(oppDef.state) === 'BLOCK_STAND' || String(oppDef.state) === 'BLOCK_CROUCH') break;
    }
    assert.equal(String(oppDef.state), crouchGuard ? 'BLOCK_CROUCH' : 'BLOCK_STAND');
    assert.equal(oppDef.health, CHARACTERS.damian.maxHealth - roundhouse.chipDamage);
  }
});

test('Dylan chains standing lights through heavies on both sides with full hitstop', () => {
  const empty = createEmptyInput();
  for (const [buttons, contacts, damage] of [
    [['a1L', 'a1M', 'a1H'], [4, 16, 36], 201],
    [['a2L', 'a2M', 'a2H'], [5, 20, 39], 209],
  ] as const) {
    for (const facing of [1, -1] as const) {
      const state = createMatchState('dylan', 'soy', 'medium');
      for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(state, empty, empty);
      const [dylan, soy] = state.fighters;
      dylan.x = 480 - 45 * facing;
      soy.x = 480 + 45 * facing;
      stepMatch(state, empty, empty);
      const hits: number[] = [];
      for (let t = 0; t < 80 && hits.length < 3; t++) {
        const attack = t === 0 || (dylan.moveHasHit && !state.hitstopFrames);
        const before = soy.health;
        stepMatch(state, attack ? { ...empty, [buttons[hits.length]]: true } : empty, empty);
        if (soy.health < before) {
          assert.equal(dylan.currentMove?.id, buttons[hits.length]);
          hits.push(t);
        }
      }
      assert.deepEqual(hits, contacts);
      assert.equal(dylan.comboCount, 3);
      assert.equal(soy.maxHealth - soy.health, damage);
    }
  }
});

test('Dylan jumping normals synchronize each strength with its impact pose and land cleanly', () => {
  const empty = createEmptyInput();
  for (const [button, anim, holds, contact, damage] of [
    ['a1L', 'airAttack1', [4, 6, 7], 1, 46],
    ['a1M', 'airAttack1M', [6, 8, 4, 5], 1, 72],
    ['a1H', 'airAttack1H', [4, 5, 7, 4, 4, 5], 2, 104],
    ['a1L', 'forwardAirAttack1', [4, 6, 3, 4], 1, 46],
    ['a1M', 'forwardAirAttack1M', [3, 3, 8, 4, 5], 2, 72],
    ['a1H', 'forwardAirAttack1H', [4, 5, 7, 4, 4, 5], 2, 104],
    ['a2L', 'airAttack2', [5, 7, 8], 1, 50],
    ['a2M', 'airAttack2M', [3, 4, 9, 5, 5], 2, 80],
    ['a2H', 'airAttack2H', [5, 5, 8, 3, 3, 4, 4], 2, 110],
    ['a2L', 'forwardAirAttack2', [5, 7, 4, 4], 1, 50],
    ['a2M', 'forwardAirAttack2M', [3, 4, 9, 5, 5], 2, 80],
    ['a2H', 'forwardAirAttack2H', [5, 5, 8, 4, 5, 5], 2, 110],
  ] as const) {
    assert.deepEqual(animationFor('dylan', anim).frameDurations, holds);
    const frames = holds.flatMap((n, i) => Array(n).fill(i));
    for (const facing of [1, -1] as const) {
      const directions = anim.startsWith('forwardAir') ? [1] : [0, -1];
      for (const direction of directions) {
        const state = createMatchState('dylan', 'damian', 'medium');
        for (let i = 0; i < 96; i++) stepMatch(state, empty, empty);
        const [p, q] = state.fighters;
        p.x = 480 - facing * 225;
        q.x = 480 + facing * 225;
        p.facing = facing;
        q.facing = facing === 1 ? -1 : 1;
        const travel = direction * facing;
        stepMatch(state, { ...empty, up: true, left: travel < 0, right: travel > 0 }, empty);
        // Leave enough flight for the entire strike, even for the slowest heavy.
        const jumpTicks = 35 - frames.length;
        for (let i = 0; i < jumpTicks; i++) stepMatch(state, empty, empty);
        if (direction >= 0) assert.equal(p.animId, direction === 1 ? 'forwardJump' : 'neutralJump');
        assert.equal(Math.sign(p.vx * facing) || 0, direction);
        for (const [tick, frame] of frames.entries()) {
          stepMatch(state, tick === 0 ? { ...empty, [button]: true } : empty, empty);
          assert.equal(p.animId, anim);
          assert.equal(p.animFrame, frame);
          const move = p.currentMove!;
          assert.equal(move.damage, damage);
          assert.equal(move.hitLevel, 'overhead');
          assert.equal(move.cancelable, false);
          assert.equal(move.knockdown, false);
          assert.equal(move.startup + move.active + move.recovery, frames.length);
          assert.equal(tick >= move.startup && tick < move.startup + move.active, frame === contact);
        }
        for (let i = 0; i < 12 && p.y < GROUND_Y; i++) stepMatch(state, empty, empty);
        assert.equal(p.animId, 'jumpLand');
        for (let i = 0; i < 8; i++) stepMatch(state, empty, empty);
        assert.equal(p.animId, 'idle');
      }
    }
  }
});

test('Dylan crouching normals use distinct sheets with the correct timing and crouch hurtbox', () => {
  const empty = createEmptyInput();
  for (const [button, anim, holds, contact, damage] of [
    ['a1L', 'crouchAttack1', [5, 4, 8], 1, 48],
    ['a1M', 'crouchAttack1M', [7, 5, 12], 1, 74],
    ['a1H', 'crouchAttack1H', [5, 5, 6, 9, 9], 2, 108],
    ['a2L', 'crouchAttack2L', [4, 4, 8], 1, 44],
    ['a2M', 'crouchAttack2M', [3, 4, 5, 4, 4, 5], 2, 72],
    ['a2H', 'crouchAttack2', [4, 5, 6, 5, 5, 5, 5], 2, 102],
  ] as const) {
    assert.deepEqual(animationFor('dylan', anim).frameDurations, holds);
    for (const facing of [1, -1] as const) {
      const state = createMatchState('dylan', 'damian', 'medium');
      state.phase = 'FIGHTING';
      const [p, q] = state.fighters;
      p.x = 480;
      q.x = p.x + facing * 320;
      p.facing = facing;
      q.facing = facing === 1 ? -1 : 1;
      for (const fighter of state.fighters) {
        fighter.state = 'IDLE';
        fighter.animId = 'idle';
        fighter.invulnFrames = 0;
      }
      const down = { ...empty, down: true };
      for (let i = 0; i < 8; i++) stepMatch(state, down, empty);
      const frames = holds.flatMap((n, i) => Array(n).fill(i));
      for (const [tick, frame] of frames.entries()) {
        stepMatch(state, tick === 0 ? { ...down, [button]: true } : down, empty);
        assert.equal(p.animId, anim);
        assert.equal(p.animFrame, frame);
        const move = p.currentMove!;
        assert.equal(move.damage, damage);
        assert.equal(move.hitLevel, button.startsWith('a1') ? 'mid' : 'low');
        assert.equal(move.knockdown, button === 'a2H');
        assert.equal(move.cancelable, !button.endsWith('H'));
        assert.equal(move.startup + move.active + move.recovery, frames.length);
        assert.equal(tick >= move.startup && tick < move.startup + move.active, frame === contact);
        const box = getFighterHurtbox(p);
        assert.equal(box.bottom - box.top, Math.round(CHARACTERS.dylan.pushHeight * 0.68));
      }
      stepMatch(state, down, empty);
      assert.equal(p.animId, 'crouchIdle');
    }
  }
});

for (const context of ['crouch', 'jump', 'forward'] as const) {
  test(`Dylan's ${context} attacks connect at the painted edge on both sides and respect guard`, () => {
    const empty = createEmptyInput();
    const air = context !== 'crouch';
    // Horizontal reach in world pixels from the pivot, rounded to the nearest pixel.
    const reach = {
      crouch: [112, 96, 85, 122, 129, 136],
      jump: [89, 94, 98, 112, 117, 124],
      forward: [94, 91, 101, 105, 126, 131],
    }[context];
    const buttons = ['a1L', 'a1M', 'a1H', 'a2L', 'a2M', 'a2H'] as const;
    for (const facing of [1, -1] as const) for (const [index, button] of buttons.entries()) {
      const startup = (air ? [4, 6, 9, 5, 7, 10] : [5, 7, 10, 4, 7, 9])[index];
      const low = !air && button.startsWith('a2');
      for (const check of ['hit', 'miss', 'guard', 'duck'] as const) {
        const state = createMatchState('dylan', 'damian', 'medium');
        state.phase = 'FIGHTING';
        const [p, q] = state.fighters;
        for (const f of state.fighters) {
          f.state = 'IDLE';
          f.animId = 'idle';
          f.invulnFrames = 0;
        }
        p.facing = facing;
        q.facing = facing === 1 ? -1 : 1;
        p.x = 480 - facing * 160;
        // Takeoff and attack start each spend one tick in place. Input tick 37
        // puts every strike 35 physics steps into the jump, just above the floor.
        const travel = context === 'forward' ? 35 * CHARACTERS.dylan.jumpVelocityX : 0;
        const halfWidth = (CHARACTERS.damian.pushWidth + 8) / 2;
        const retreat = check === 'guard' && !low ? CHARACTERS.damian.walkBackwardSpeed : 0;
        const distance = reach[index] + (check === 'miss' ? 2 : -2) - retreat;
        q.x = p.x + facing * (travel + distance + halfWidth);
        if (air) {
          stepMatch(state, { ...empty, up: true, left: travel > 0 && facing < 0, right: travel > 0 && facing > 0 }, empty);
          for (let t = 1; t < 36 - startup; t++) stepMatch(state, empty, empty);
        }
        const label = `${context} ${button} ${facing} ${check}`;
        const guard = check === 'guard' || check === 'duck';
        for (let t = 0; t <= startup; t++) {
          const back = guard && t === startup;
          stepMatch(state, { ...empty, down: !air, [button]: t === 0 }, {
            ...empty, left: back && facing < 0, right: back && facing > 0,
            down: check === 'duck' || (check === 'guard' && low),
          });
          if (t < startup) assert.equal(q.health, q.maxHealth, label);
        }
        const move = p.currentMove!;
        assert.equal(p.stateFrame, startup, label);
        if (check === 'miss' || (check === 'duck' && move.anim === 'crouchAttack1H')) {
          assert.equal(p.moveHasHit, false, label);
          assert.equal(q.health, q.maxHealth, label);
        } else if (check === 'guard' || (check === 'duck' && !air)) {
          assert.equal(q.state, low || check === 'duck' ? 'BLOCK_CROUCH' : 'BLOCK_STAND', label);
          assert.equal(q.health, q.maxHealth, label);
        } else {
          assert.equal(q.health, q.maxHealth - move.damage, label);
          assert.equal(q.state, low && button === 'a2H' ? 'KNOCKDOWN' : 'HITSTUN', label);
        }
      }
    }
  });
}

test('Dylan can intercept a jump with the crouching uppercut while the two straights pass under it', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) for (const button of ['a1L', 'a1M', 'a1H'] as const) {
    const state = createMatchState('dylan', 'dylan', 'medium');
    state.phase = 'FIGHTING';
    const [p, q] = state.fighters;
    for (const f of state.fighters) {
      f.state = 'IDLE';
      f.animId = 'idle';
      f.invulnFrames = 0;
    }
    p.x = 480;
    q.x = p.x + 95 * facing;
    p.facing = facing;
    q.facing = facing === 1 ? -1 : 1;
    const down = { ...empty, down: true };
    stepMatch(state, down, { ...empty, up: true });
    for (let t = 0; t < 9; t++) stepMatch(state, down, empty);
    for (let t = 0; t <= 11; t++) stepMatch(state, { ...down, [button]: t === 0 }, empty);
    assert.equal(q.health, q.maxHealth - (button === 'a1H' ? 108 : 0));
    assert.equal(q.state, button === 'a1H' ? 'KNOCKDOWN' : 'JUMP');
  }
});

test('Dylan can chain a crouching normal only into a stronger normal', () => {
  const buttons = ['a1L', 'a2L', 'a1M', 'a2M', 'a1H', 'a2H'] as const;
  const moves = buttons.map(button => resolveNormalMove(CHARACTERS.dylan, button, true, false));
  for (const [i, from] of moves.entries()) for (const [j, to] of moves.entries()) {
    assert.equal(canChainCancel(from, to), Math.floor(i / 2) < Math.floor(j / 2), from.name + ' to ' + to.name);
  }
});

test('Dylan crouching L. Punch (crouchAttack1) Crouch Poke phase-syncs [5, 4, 8] frames in both facings, preserves crouch hurtbox, and connects on frame 1', () => {
  const empty = createEmptyInput();
  const poke = resolveNormalMove(CHARACTERS.dylan, 'a1L', true, false);
  const crouchHeight = Math.round(CHARACTERS.dylan.pushHeight * 0.68);
  assert.equal(poke.name, 'Crouch Poke');
  assert.equal(poke.anim, 'crouchAttack1');
  assert.equal(poke.startup, 5);
  assert.equal(poke.active, 4);
  assert.equal(poke.recovery, 8);
  assert.equal(poke.hitLevel, 'mid');

  for (const facing of [1, -1] as const) {
    // 1. Whiff timing from crouch: [5 -> frame 0, 4 -> frame 1, 8 -> frame 2], then returns to CROUCH
    const whiffState = createMatchState('dylan', 'damian', 'medium');
    whiffState.phase = 'FIGHTING';
    const [dWhiff, oppWhiff] = whiffState.fighters;
    dWhiff.state = 'CROUCH';
    dWhiff.animId = 'crouchIdle';
    dWhiff.invulnFrames = 0;
    dWhiff.x = 500;
    dWhiff.facing = facing;
    oppWhiff.state = 'IDLE';
    oppWhiff.animId = 'idle';
    oppWhiff.invulnFrames = 0;
    oppWhiff.x = facing === 1 ? 820 : 180;
    oppWhiff.facing = facing === 1 ? -1 : 1;

    const frames: number[] = [];
    stepMatch(whiffState, { ...empty, down: true, a1L: true }, empty);
    assert.equal(String(dWhiff.state), 'ATTACK');
    assert.equal(String(dWhiff.animId), 'crouchAttack1');
    assert.equal(getFighterHurtbox(dWhiff).bottom - getFighterHurtbox(dWhiff).top, crouchHeight);
    frames.push(dWhiff.animFrame);

    for (let t = 0; t < 24 && String(dWhiff.state) === 'ATTACK'; t++) {
      stepMatch(whiffState, { ...empty, down: true }, empty);
      if (String(dWhiff.state) === 'ATTACK') {
        assert.equal(String(dWhiff.animId), 'crouchAttack1');
        assert.equal(getFighterHurtbox(dWhiff).bottom - getFighterHurtbox(dWhiff).top, crouchHeight);
        frames.push(dWhiff.animFrame);
      }
    }

    assert.deepEqual(frames, [
      ...Array(5).fill(0),
      ...Array(4).fill(1),
      ...Array(8).fill(2),
    ]);
    assert.equal(String(dWhiff.state), 'CROUCH');
    assert.equal(String(dWhiff.animId), 'crouchIdle');

    // 2. Contact timing at close (75px) and poke (110px) distance on active frame 1
    for (const distance of [75, 110]) {
      const hitState = createMatchState('dylan', 'damian', 'medium');
      hitState.phase = 'FIGHTING';
      const [dHit, oppHit] = hitState.fighters;
      dHit.state = 'CROUCH';
      dHit.animId = 'crouchIdle';
      dHit.invulnFrames = 0;
      dHit.x = 500;
      dHit.facing = facing;
      oppHit.state = 'IDLE';
      oppHit.animId = 'idle';
      oppHit.invulnFrames = 0;
      oppHit.x = 500 + facing * distance;
      oppHit.facing = facing === 1 ? -1 : 1;

      let connectedTick = -1;
      let frameAtHit = -1;
      for (let t = 0; t < 16; t++) {
        stepMatch(hitState, t === 0 ? { ...empty, down: true, a1L: true } : { ...empty, down: true }, empty);
        if (oppHit.health < CHARACTERS.damian.maxHealth) {
          connectedTick = t;
          frameAtHit = dHit.animFrame;
          break;
        }
      }

      assert.equal(connectedTick, poke.startup, `expected crouchAttack1 hit on tick ${poke.startup} at dist=${distance}, facing=${facing}`);
      assert.equal(frameAtHit, 1);
      assert.equal(oppHit.health, CHARACTERS.damian.maxHealth - poke.damage);
      assert.equal(String(oppHit.state), 'HITSTUN');
      assert.ok(hitState.hitsparks.length > 0);
      assert.equal(hitState.audioEvents.includes('hitLight'), true);
    }
  }

  // 3. Standing and crouching guard both block mid Crouch Poke
  for (const crouchGuard of [false, true]) {
    const blkState = createMatchState('dylan', 'damian', 'medium');
    blkState.phase = 'FIGHTING';
    const [dAtk, oppDef] = blkState.fighters;
    dAtk.state = 'CROUCH';
    dAtk.animId = 'crouchIdle';
    dAtk.invulnFrames = 0;
    dAtk.x = 400;
    dAtk.facing = 1;
    oppDef.state = crouchGuard ? 'CROUCH' : 'IDLE';
    oppDef.animId = crouchGuard ? 'crouchIdle' : 'idle';
    oppDef.invulnFrames = 0;
    oppDef.x = 490;
    oppDef.facing = -1;

    const p2Guard = crouchGuard ? { ...empty, down: true, right: true } : { ...empty, right: true };
    for (let t = 0; t < 12; t++) {
      stepMatch(blkState, t === 0 ? { ...empty, down: true, a1L: true } : { ...empty, down: true }, p2Guard);
      if (String(oppDef.state) === 'BLOCK_STAND' || String(oppDef.state) === 'BLOCK_CROUCH') break;
    }
    assert.equal(String(oppDef.state), crouchGuard ? 'BLOCK_CROUCH' : 'BLOCK_STAND');
    assert.equal(oppDef.health, CHARACTERS.damian.maxHealth - poke.chipDamage);
  }
});
