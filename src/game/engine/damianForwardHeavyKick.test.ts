import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { CHARACTERS } from '../characters';
import type { CharacterId } from '../types';
import { createMatchCamera, stepMatchCamera } from './camera';
import { frameAtTick, hasCrouchingHurtbox } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s forward heavy kick previews six poses and lands in a crouch', () => {
  const meta = animationFor('damian', 'forwardAttack2H');
  const png = readFileSync('public/assets/animations/damian/forward-heavy-kick.png');
  assert.equal(meta.frameCount, 6);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.deepEqual([meta.footPivotX, meta.footPivotY], [128, 240]);
  assert.deepEqual(meta.frameDurations, [5, 5, 5, 5, 6, 14]);
  const starts = [0, 5, 10, 15, 20, 26];
  starts.forEach((tick, i) => {
    assert.equal(frameAtTick(meta, tick), i);
    if (i) assert.equal(frameAtTick(meta, tick - 1), i - 1);
  });
  assert.equal(frameAtTick(meta, 40), 5);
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
  return { state, a, b, forward, overhead: { ...forward, a2H: true } };
}

test('Toward + O selects the overhead without stealing neutral, crouching or air kicks or either kick motion', () => {
  for (const face of [1, -1] as const) {
    const { forward, overhead } = setup(face);
    const back = { ...empty, left: forward.right, right: forward.left };
    const down = { ...empty, down: true };
    const df = { ...forward, down: true };
    const db = { ...back, down: true };
    for (const [inputs, expected] of [
      [[overhead], 'forwardAttack2H'],
      [[{ ...empty, a2H: true }], 'attack2H'],
      [[{ ...back, a2H: true }], 'attack2H'],
      [[{ ...df, a2H: true }], 'crouchAttack2'],
      [[{ ...forward, up: true }, overhead], 'airAttack2H'],
      [[down, df, overhead], 'spinningClothesline'],
      [[forward, df, down, db, { ...back, a2H: true }], 'special2'],
    ] as const) {
      const { state, a } = setup(face);
      for (const input of inputs) stepMatch(state, input, empty);
      assert.equal(a.animId, expected);
    }
  }
});

test('Only the extended high kick hits, breaking low guard and freezing the painted pose', () => {
  for (const face of [1, -1] as const) for (const id of roster) {
    for (const result of ['hit', 'low guard', 'stand guard', 'miss']) {
      const miss = result === 'miss';
      const block = result === 'stand guard';
      const { state, a, b, forward, overhead } = setup(face, miss ? 240 : 133, id);
      const camera = createMatchCamera(state);
      const held = { ...empty, a2H: true };
      for (let t = 0; t <= 43; t++) {
        const guard = result === 'low guard' ? { ...forward, down: true } : block && t === 15 ? forward : empty;
        stepMatch(state, t ? held : overhead, guard);
        stepMatchCamera(camera, state);
        assert.equal(a.y, GROUND_Y);
        assert.equal(a.state, t < 40 ? 'ATTACK' : 'IDLE');
        assert.equal(a.animId, t < 40 ? 'forwardAttack2H' : t < 43 ? 'crouchUp' : 'idle');
        if (t < 40) assert.equal(a.animFrame, t < 20 ? Math.floor(t / 5) : t < 26 ? 4 : 5);
        if (t >= 40 && t < 43) assert.equal(a.animFrame, 1);
        assert.equal(hasCrouchingHurtbox(a), t >= 26 && t < 40);
        // A knocked-down opponent can also produce a landing cue.
        if (miss || block || t === 26) assert.equal(state.audioEvents.includes('land'), t === 26);
        assert.equal(b.health, b.maxHealth - (t >= 15 && !miss && !block ? 129 : 0));
        // Back is tapped on contact, so perfect guard recovers four frames early.
        if (block) assert.equal(b.state === 'BLOCK_STAND', t >= 15 && t < 28);
        if (miss) {
          if (t <= 4) assert.equal(a.x, 480);
          if (t >= 26) assert.ok(Math.abs(a.x - (480 + face * 112)) < 1e-6);
        }
        if (t !== 15) continue;
        assert.ok(270 + (a.y - 286 - camera.y) * camera.zoom > 90);
        assert.ok(Math.abs(a.x - (480 + face * 56)) < 1e-6);
        assert.equal(state.hitstopFrames, miss ? 0 : block ? 7 : 9);
        if (miss) continue;
        assert.equal(b.state, block ? 'BLOCK_STAND' : 'KNOCKDOWN');
        const spark = state.hitsparks.find(p => p.kind === 'flare')!;
        assert.ok((spark.x - a.x) * face > 0);
        const height = GROUND_Y - spark.y;
        assert.ok(result === 'low guard' ? height < 150 : height > 170);
        const x = a.x;
        for (let pause = state.hitstopFrames; pause > 0; pause--) {
          stepMatch(state, held, empty);
          assert.deepEqual([a.x, a.stateFrame, a.animFrame], [x, 15, 3]);
        }
      }
    }
  }
});

test('A last-tick kick can connect at 179 pixels and the tuck cannot score a hit', () => {
  for (const face of [1, -1] as const) for (const distance of [179, 184]) {
    const { state, a, b, overhead } = setup(face, distance);
    for (let t = 0; t <= 26; t++) {
      stepMatch(state, t ? empty : overhead, empty);
      assert.equal(b.health, b.maxHealth - (distance === 179 && t >= 19 ? 129 : 0));
      if (state.hitstopFrames) {
        assert.equal(a.stateFrame, 19);
        break;
      }
    }
  }
});

test('The pivot stops against the opponent in either corner, even on a miss', () => {
  for (const face of [1, -1] as const) for (const id of roster) {
    const { state, a, b, overhead } = setup(face, 96, id);
    const wall = face === 1 ? ARENA_RIGHT : ARENA_LEFT;
    b.x = wall;
    a.x = wall - face * 96;
    b.invulnFrames = 30;
    const gap = (CHARACTERS.damian.pushWidth + CHARACTERS[id].pushWidth) / 2;
    for (let t = 0; t <= 40; t++) {
      stepMatch(state, t === 0 ? overhead : t === 40 ? { ...empty, down: true } : empty, empty);
      assert.equal(b.x, wall);
      assert.ok((b.x - a.x) * face >= gap);
    }
    assert.equal(a.x, wall - face * gap);
    assert.equal(a.animId, 'crouchIdle');
    assert.equal(b.health, b.maxHealth);
  }
});

test('Toward + O buffers on recovery but cannot cancel a medium kick on contact', () => {
  for (const face of [1, -1] as const) {
    const { state, a, overhead } = setup(face, 130);
    stepMatch(state, { ...empty, a2M: true }, empty);
    for (let i = 0; i < 11; i++) stepMatch(state, empty, empty);
    assert.ok(state.hitstopFrames);
    stepMatch(state, overhead, empty);
    for (let i = 0; i < 6; i++) stepMatch(state, empty, empty);
    assert.equal(a.animId, 'attack2M');

    const late = setup(face, 240);
    for (let i = 0; i <= 40; i++) {
      stepMatch(late.state, i === 0 || i === 37 ? overhead : empty, empty);
    }
    assert.equal(late.a.animId, 'forwardAttack2H');
    assert.equal(late.a.stateFrame, 0);
  }
});

test('A projectile interrupts the pivot or the crouched recovery without further travel', () => {
  for (const tick of [7, 29]) {
    const { state, a, b, overhead } = setup(-1, 240);
    for (let t = 0; t < tick; t++) stepMatch(state, t ? empty : overhead, empty);
    state.projectiles.push({
      id: state.nextEntityId++, ownerSlot: 1, x: a.x - 8, y: GROUND_Y - 80,
      vx: 4, radius: 14, damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8,
      color: '#fff', coreColor: '#fff', framesLeft: 10,
    });
    stepMatch(state, empty, empty);
    assert.equal(a.state, 'HITSTUN');
    assert.equal(a.currentMove, null);
    const x = a.x;
    for (let i = 0; i < 40; i++) stepMatch(state, empty, empty);
    assert.ok(a.x >= x);
    assert.equal(b.health, b.maxHealth);
  }
});

test('A corner finisher or timeout during the tuck ends the move and resets the next round', () => {
  for (const face of [1, -1] as const) for (const ko of [true, false]) {
    const { state, a, b, overhead } = setup(face);
    b.x = face === 1 ? ARENA_RIGHT : ARENA_LEFT;
    a.x = b.x - face * (ko ? 133 : 240);
    if (ko) b.health = 129;
    for (let t = 0; t < (ko ? 15 : 23); t++) stepMatch(state, t ? empty : overhead, empty);
    if (!ko) {
      state.timerSeconds = 1;
      state.timerSubFrame = 59;
    }
    stepMatch(state, empty, empty);
    assert.equal(state.lastRoundOutcome?.kind, ko ? 'KO' : 'TIME_DRAW');
    assert.equal(a.state, ko ? 'VICTORY' : 'DEFEAT');
    for (let i = 0; i < 140; i++) stepMatch(state, empty, empty);
    assert.equal(state.phase, 'INTRO');
    assert.equal(state.fighters[0].currentMove, null);
  }
});

test('CPU Damian advances on a crouching guard beyond chop range', () => {
  for (const face of [1, -1] as const) {
    const { state, a, b, forward } = setup(face, 162);
    const ai = new CpuController(0);
    ai.reset(8);
    for (let i = 0; i < 8; i++) stepMatch(state, empty, { ...forward, down: true });
    for (let i = 0; i < 26; i++) stepMatch(state, ai.sampleInput(state), { ...forward, down: true });
    assert.equal(a.animId, 'forwardAttack2H');
    assert.equal(b.health, b.maxHealth - 129);
  }
});
