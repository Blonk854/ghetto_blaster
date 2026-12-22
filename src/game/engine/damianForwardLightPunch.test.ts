import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';
import { CHARACTERS } from '../characters';
import type { CharacterId } from '../types';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s forward light punch previews four poses on the standing jab clock', () => {
  const meta = animationFor('damian', 'forwardAttack1L');
  const png = readFileSync('public/assets/animations/damian/forward-light-punch.png');
  assert.equal(meta.frameCount, 4);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.deepEqual([meta.footPivotX, meta.footPivotY], [96, 224]);
  assert.deepEqual(meta.frameDurations, [4, 3, 3, 7]);
  assert.equal(frameAtTick(meta, 6), 1);
  assert.equal(frameAtTick(meta, 7), 2);
  assert.equal(frameAtTick(meta, 9), 2);
  assert.equal(frameAtTick(meta, 10), 3);
  assert.equal(frameAtTick(meta, 17), 3);
});

const empty = createEmptyInput();
const roster = ['soy', 'damian', 'lorena', 'dylan'] as const;

function setup(face: 1 | -1, distance = 120, opponent: CharacterId = 'soy') {
  const state = createMatchState('damian', opponent, 'hard');
  const [a, b] = state.fighters;
  state.phase = 'FIGHTING';
  Object.assign(a, { state: 'IDLE', animId: 'idle', x: 480, facing: face });
  Object.assign(b, { state: 'IDLE', animId: 'idle', x: 480 + face * distance, facing: -face });
  const forward = { ...empty, right: face === 1, left: face === -1 };
  return { state, a, b, forward, chop: { ...forward, a1L: true } };
}

test('Toward + J selects the chop without stealing jab, crouch, air punch or either punch special', () => {
  for (const face of [1, -1] as const) {
    const { forward, chop } = setup(face);
    const back = { ...empty, left: forward.right, right: forward.left };
    const down = { ...empty, down: true };
    const df = { ...forward, down: true };
    const db = { ...back, down: true };
    for (const [inputs, expected] of [
      [[chop], 'forwardAttack1L'],
      [[{ ...empty, a1L: true }], 'attack1L'],
      [[{ ...back, a1L: true }], 'attack1L'],
      [[{ ...df, a1L: true }], 'crouchAttack1'],
      [[{ ...forward, up: true }, chop], 'airAttack1'],
      [[down, df, chop], 'special1'],
      [[forward, df, down, db, { ...back, a1L: true }], 'special3'],
    ] as const) {
      const { state, a } = setup(face);
      for (const input of inputs) stepMatch(state, input, empty);
      assert.equal(a.animId, expected);
    }
  }
});

test('Buffered J remembers forward at the press, even when movement changes before recovery ends', () => {
  for (const face of [1, -1] as const) for (const toward of [true, false]) {
    const { state, a, forward, chop } = setup(face, 220);
    stepMatch(state, chop, empty);
    for (let i = 1; i < 14; i++) stepMatch(state, empty, empty);
    stepMatch(state, toward ? chop : { ...empty, a1L: true }, empty);
    for (let i = 15; i <= 17; i++) stepMatch(state, toward ? empty : forward, empty);
    assert.equal(a.stateFrame, 0);
    assert.equal(a.animId, toward ? 'forwardAttack1L' : 'attack1L');
  }
});

test('Chop strikes once on the descending palm, freezes on contact and accepts either guard', () => {
  for (const face of [1, -1] as const) for (const id of roster) {
    for (const result of ['hit', 'crouch', 'stand guard', 'low guard', 'miss']) {
      const { state, a, b, forward, chop } = setup(face, result === 'miss' ? 185 : 121, id);
      const guard = result.endsWith('guard');
      const down = result === 'crouch' || result === 'low guard';
      for (let t = 0; t <= 17; t++) {
        stepMatch(state, t ? { ...empty, a1L: true } : chop, {
          ...(guard && t === 7 ? forward : empty), down,
        });
        assert.equal(a.x, 480);
        assert.equal(a.y, GROUND_Y);
        assert.equal(a.animId, t < 17 ? 'forwardAttack1L' : 'idle');
        if (t < 17) assert.equal(a.animFrame, t < 4 ? 0 : t < 7 ? 1 : t < 10 ? 2 : 3);
        assert.equal(b.health, b.maxHealth - (t >= 7 && !guard && result !== 'miss' ? 51 : 0));
        if (t !== 7) continue;
        assert.equal(state.hitstopFrames, guard ? 3 : result === 'miss' ? 0 : 4);
        if (result === 'miss') continue;
        assert.equal(b.state, guard ? down ? 'BLOCK_CROUCH' : 'BLOCK_STAND' : 'HITSTUN');
        const spark = state.hitsparks.find(p => p.kind === 'flare')!;
        const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
        assert.equal(spark.x, a.x + face * 168 * scale);
        assert.equal(spark.y, a.y - 185 * scale);
        while (state.hitstopFrames > 0) {
          stepMatch(state, { ...empty, a1L: true }, empty);
          assert.equal(a.animFrame, 2);
          assert.equal(a.stateFrame, 7);
        }
      }
    }
  }
});

test('At 143 px the jab misses and the chop can connect through its last active tick', () => {
  for (const face of [1, -1] as const) for (const active of [0, 7, 8, 9, 10]) {
    const { state, a, b, chop } = setup(face, 143);
    stepMatch(state, active ? chop : { ...empty, a1L: true }, empty);
    b.invulnFrames = active;
    for (let t = 1; t <= 10; t++) {
      stepMatch(state, empty, empty);
      if (state.hitstopFrames) break;
    }
    const hit = active > 0 && active < 10;
    assert.equal(a.stateFrame, hit ? active : 10);
    assert.equal(b.health, b.maxHealth - (hit ? 51 : 0));
    assert.equal(a.x, 480);
  }
});

test('The chop finishes its recovery even with a medium punch pressed during hitstop', () => {
  const { state, a, chop } = setup(1);
  stepMatch(state, chop, empty);
  for (let i = 0; i < 7; i++) stepMatch(state, empty, empty);
  assert.equal(a.currentMove?.cancelable, false);
  stepMatch(state, { ...empty, a1M: true }, empty);
  while (state.hitstopFrames) stepMatch(state, empty, empty);
  for (let i = 8; i <= 17; i++) {
    stepMatch(state, empty, empty);
    assert.equal(a.animId, i < 17 ? 'forwardAttack1L' : 'idle');
  }
});

test('A jab can interrupt startup and the chop can finish a round in either corner', () => {
  const interrupted = setup(1, 92, 'damian');
  stepMatch(interrupted.state, empty, { ...empty, a1L: true });
  stepMatch(interrupted.state, interrupted.chop, empty);
  for (let i = 0; i < 12; i++) stepMatch(interrupted.state, empty, empty);
  assert.equal(interrupted.a.state, 'HITSTUN');
  assert.equal(interrupted.b.health, interrupted.b.maxHealth);
  for (const face of [1, -1] as const) {
    const { state, a, b, chop } = setup(face);
    b.x = face === 1 ? ARENA_RIGHT : ARENA_LEFT;
    a.x = b.x - 120 * face;
    b.health = 51;
    stepMatch(state, chop, empty);
    for (let i = 0; i < 7; i++) stepMatch(state, empty, empty);
    assert.equal(state.lastRoundOutcome?.kind, 'KO');
    assert.equal(a.state, 'VICTORY');
    for (let i = 0; i < 140; i++) stepMatch(state, empty, empty);
    assert.equal(state.phase, 'INTRO');
    assert.equal(state.p1Rounds, 1);
  }
});

test('A projectile interrupts the windup and time over ends the follow-through', () => {
  const interrupted = setup(-1);
  stepMatch(interrupted.state, interrupted.chop, empty);
  interrupted.state.projectiles.push({
    id: interrupted.state.nextEntityId++, ownerSlot: 1, x: interrupted.a.x - 4, y: GROUND_Y - 90,
    vx: 4, radius: 14, damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8,
    color: '#fff', coreColor: '#fff', framesLeft: 10,
  });
  for (let i = 0; i < 11; i++) stepMatch(interrupted.state, empty, empty);
  assert.equal(interrupted.a.state, 'HITSTUN');
  assert.equal(interrupted.b.health, interrupted.b.maxHealth);

  const { state, a, chop } = setup(1, 215);
  stepMatch(state, chop, empty);
  for (let i = 0; i < 10; i++) stepMatch(state, empty, empty);
  assert.equal(a.animFrame, 3);
  state.timerSeconds = 1;
  state.timerSubFrame = 59;
  stepMatch(state, empty, empty);
  assert.equal(state.lastRoundOutcome?.kind, 'TIME_DRAW');
  assert.equal(a.animId, 'defeat');
});

test('CPU Damian uses the forward chop against a crouched target beyond jab range', () => {
  for (const face of [1, -1] as const) {
    const { state, a, b } = setup(face, 143);
    const ai = new CpuController(0);
    ai.reset(8);
    for (let i = 0; i < 14; i++) stepMatch(state, ai.sampleInput(state), { ...empty, down: true });
    assert.equal(a.animId, 'forwardAttack1L');
    assert.equal(b.health, b.maxHealth - 51);
  }
});
