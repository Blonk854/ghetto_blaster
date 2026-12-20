import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { createEmptyInput } from './inputs';
import { createMatchState, GROUND_Y, stepMatch } from './simulation';

const empty = createEmptyInput();
const phases = ['jumpAscent', 'jumpApex', 'jumpDescent'] as const;
const cfg = CHARACTERS.damian;

function jump(facing: 1 | -1, horizontal = 0) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * 380 });
  stepMatch(state, { ...empty, up: true, right: horizontal > 0, left: horizontal < 0 }, empty);
  return { state, a };
}

test('Damian’s inspector and three airborne phases share a three-cell sheet on the idle pivot', () => {
  const preview = animationFor('damian', 'neutralJump');
  const idle = animationFor('damian', 'idle');
  const png = readFileSync('public/assets/animations/damian/neutral-jump.png');
  assert.equal(preview.frameCount, 3);
  assert.deepEqual(preview.frameDurations, [15, 6, 14]);
  assert.equal(png.readUInt32BE(16), preview.frameWidth * SPRITE_BAKE_SCALE * preview.frameCount);
  assert.equal(png.readUInt32BE(20), preview.frameHeight * SPRITE_BAKE_SCALE);
  for (const [i, id] of phases.entries()) {
    const meta = animationFor('damian', id);
    assert.equal(meta.sheetOffset, i);
    assert.equal(meta.frameCount, 1);
    assert.equal(meta.frameDuration, preview.frameDurations?.[i]);
    assert.equal(meta.frameWidth, preview.frameWidth);
    assert.equal(meta.frameHeight, preview.frameHeight);
    assert.equal(meta.footPivotX, idle.footPivotX);
    assert.equal(meta.footPivotY, idle.footPivotY);
  }
});

test('Neutral and directional jumps tuck only at the apex and keep their original arc in both facings', () => {
  for (const facing of [1, -1] as const) {
    for (const horizontal of [0, 1, -1]) {
      const { state, a } = jump(facing, horizontal);
      for (let t = 0; t < 35; t++) {
        assert.equal(a.state, 'JUMP');
        assert.equal(a.facing, facing);
        assert.equal(a.animId, phases[t < 15 ? 0 : t < 21 ? 1 : 2]);
        assert.equal(a.animFrame, 0);
        assert.ok(Math.abs(a.x - (480 + horizontal * cfg.jumpVelocityX * t)) < 1e-6);
        const y = GROUND_Y - 1 + t * cfg.jumpVelocityY + cfg.gravity * t * (t + 1) / 2;
        assert.ok(Math.abs(a.y - y) < 1e-6);
        stepMatch(state, empty, empty);
      }
      for (let t = 35; t < 40; t++) {
        assert.equal(a.y, GROUND_Y);
        assert.equal(a.animId, 'jumpLand');
        stepMatch(state, empty, empty);
      }
      assert.equal(a.animId, 'idle');
    }
  }
});

test('An early jumping punch or kick returns to the painted descent before landing', () => {
  for (const [button, id, recovery] of [['a1L', 'airAttack1', 25], ['a2L', 'airAttack2', 29]] as const) {
    const { state, a } = jump(1);
    for (let t = 1; t <= 35; t++) {
      stepMatch(state, t === 3 ? { ...empty, [button]: true } : empty, empty);
      if (t >= 3 && t < recovery) assert.equal(a.animId, id);
      if (t >= recovery && t < 35) {
        assert.equal(a.animId, 'jumpDescent');
        assert.equal(a.animFrame, 0);
      }
    }
    assert.equal(a.animId, 'jumpLand');
  }
});
