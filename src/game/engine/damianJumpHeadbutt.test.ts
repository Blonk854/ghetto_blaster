import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { CHARACTERS } from '../characters';
import type { CharacterId } from '../types';
import { createMatchCamera, stepMatchCamera } from './camera';
import { getWorldBox } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s Jump Headbutt holds one painted pose on the jump pivot', () => {
  const meta = animationFor('damian', 'jumpHeadbutt');
  const jump = animationFor('damian', 'neutralJump');
  const png = readFileSync('public/assets/animations/damian/jump-headbutt.png');
  assert.equal(meta.frameCount, 1);
  assert.equal(meta.loop, false);
  assert.equal(frameTicks(meta, 0), 12);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], jump[key]);
  }
});

const empty = createEmptyInput();
const jump = { ...empty, up: true };
const headbutt = { ...empty, down: true, a1M: true };
const faces = [1, -1] as const;
const roster = ['soy', 'damian', 'lorena', 'dylan'] as const;

function match(face: 1 | -1, distance: number, id: CharacterId = 'soy') {
  const state = createMatchState('damian', id, 'hard');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { x: 480, facing: face, state: 'IDLE', animId: 'idle' });
  Object.assign(b, { x: 480 + face * distance, facing: -face, state: 'IDLE', animId: 'idle' });
  const forward = { ...jump, left: face < 0, right: face > 0 };
  const back = { ...jump, left: face > 0, right: face < 0 };
  return { state, a, b, forward, back };
}

test('Only airborne down + K selects the headbutt and the pose preserves the entire jump arc', () => {
  for (const face of faces) {
    const { forward, back } = match(face, 320);
    for (const launch of [jump, forward, back]) for (const press of [1, 11, 29]) {
      const { state, a, b } = match(face, 320);
      const plain = match(face, 320);
      for (let t = 0; t <= 40; t++) {
        stepMatch(plain.state, t ? empty : launch, empty);
        stepMatch(state, !t ? launch : { ...empty, down: t === press, a1M: t >= press }, empty);
        assert.deepEqual([a.x, a.y, a.vx, a.vy], [plain.a.x, plain.a.y, plain.a.vx, plain.a.vy]);
        if (t >= press && t < press + 12 && t < 35) {
          assert.equal(a.animId, 'jumpHeadbutt');
          assert.equal(a.animFrame, 0);
        } else {
          assert.equal(a.animId, plain.a.animId);
          assert.equal(a.currentMove, null);
        }
        if (t >= 35) assert.equal(a.state, t < 40 ? 'LAND' : 'IDLE');
      }
      assert.equal(b.health, b.maxHealth);
    }
    for (const [launch, input, expected] of [
      [empty, headbutt, 'crouchAttack1M'],
      [forward, { ...empty, a1M: true }, 'airAttack1M'],
      [forward, { ...empty, down: true, a1H: true }, 'siberianSplash'],
      [back, { ...headbutt, left: true }, 'jumpHeadbutt'],
    ] as const) {
      const { state, a } = match(face, 320);
      stepMatch(state, launch, empty);
      stepMatch(state, input, empty);
      assert.equal(a.animId, expected);
    }
  }
});

test('A level jump meets the forehead once in both facings and freezes the arc on impact', () => {
  for (const face of faces) for (const id of roster) {
    const { state, a, b, forward } = match(face, 143, id);
    const camera = createMatchCamera(state);
    for (let t = 0; t <= 40; t++) {
      stepMatch(state, !t ? forward : t === 11 ? headbutt : empty, t ? empty : jump);
      stepMatchCamera(camera, state);
      assert.equal(b.health, b.maxHealth - (t < 14 ? 0 : 83));
      if (t !== 14) continue;
      assert.equal(b.state, 'KNOCKDOWN');
      assert.equal(a.stateFrame, 3);
      assert.equal(state.hitstopFrames, 6);
      const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
      const box = getWorldBox(a, a.currentMove!.hitbox);
      const spark = state.hitsparks.find(p => p.kind === 'flare')!;
      assert.equal(spark.x, a.x + face * 108 * scale);
      assert.equal(spark.y, a.y - 308 * scale);
      assert.ok(spark.x >= box.left && spark.x <= box.right);
      assert.ok(spark.y >= box.top && spark.y <= box.bottom);
      assert.ok(270 + (a.y - 363 * scale - camera.y) * camera.zoom > 90);
      const { x, y } = a;
      for (let pause = 0; pause < 6; pause++) {
        stepMatch(state, empty, empty);
        assert.deepEqual([a.x, a.y, a.animId, a.stateFrame], [x, y, 'jumpHeadbutt', 3]);
      }
    }
    assert.equal(a.state, 'IDLE');
    assert.equal(a.moveHitCount, 1);
  }
});

test('Only ticks 3–7 hit and the attack cannot catch grounded, distant or rear targets', () => {
  for (const face of faces) for (const tick of [3, 4, 5, 6, 7, 8]) {
    const { state, a, b, forward } = match(face, 143);
    for (let t = 0; t <= 19; t++) {
      if (t === 11) b.invulnFrames = tick + 1;
      stepMatch(state, !t ? forward : t === 11 ? headbutt : empty, t ? empty : jump);
      if (state.hitstopFrames) break;
    }
    assert.equal(a.stateFrame, tick);
    assert.equal(b.health, b.maxHealth - (tick < 8 ? 83 : 0));
  }
  for (const result of ['ground', 'rear', 'range', 'touchdown']) {
    const { state, a, b } = match(1, result === 'range' ? 170 : 85);
    for (let t = 0; t <= 40; t++) {
      if (t === 11 && result === 'rear') b.x = a.x - 85;
      const attack = t === (result === 'touchdown' ? 32 : 11);
      const otherJumps = result === 'touchdown' ? t === 25 : !t && result !== 'ground';
      stepMatch(state, !t ? jump : attack ? headbutt : empty, otherJumps ? jump : empty);
    }
    assert.equal(a.currentMove, null);
    assert.equal(b.health, b.maxHealth);
  }
});

test('A projectile during startup interrupts the headbutt before it can hit', () => {
  const { state, a, b, forward } = match(1, 143);
  for (let t = 0; t <= 11; t++) {
    stepMatch(state, !t ? forward : t === 11 ? headbutt : empty, t ? empty : jump);
  }
  state.projectiles.push({
    id: state.nextEntityId++, ownerSlot: 1, x: a.x + 8, y: a.y - 80,
    vx: -4, radius: 14, damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8,
    color: '#fff', coreColor: '#fff', framesLeft: 10,
  });
  stepMatch(state, empty, empty);
  assert.equal(a.state, 'KNOCKDOWN');
  assert.equal(a.currentMove, null);
  assert.equal(b.health, b.maxHealth);
});

test('A headbutt in either corner settles after KO or timeout and clears next round', () => {
  for (const face of faces) for (const result of ['KO', 'TIME_DRAW']) {
    const { state, a, b, forward } = match(face, 143);
    b.x = face === 1 ? ARENA_RIGHT : ARENA_LEFT;
    a.x = b.x - face * 143;
    if (result === 'KO') b.health = 83;
    for (let t = 0; t <= 14; t++) {
      if (result === 'TIME_DRAW' && t === 12) {
        state.timerSeconds = 1;
        state.timerSubFrame = 59;
      }
      stepMatch(state, !t ? forward : t === 11 ? headbutt : empty, t ? empty : jump);
    }
    assert.equal(state.lastRoundOutcome?.kind, result);
    assert.ok(a.y < GROUND_Y);
    for (let i = 0; i < 48; i++) stepMatch(state, empty, empty);
    assert.equal(a.y, GROUND_Y);
    assert.equal(a.state, result === 'KO' ? 'VICTORY' : 'DEFEAT');
    for (let i = 0; i < 90; i++) stepMatch(state, empty, empty);
    assert.equal(state.phase, 'INTRO');
    assert.equal(state.fighters[0].currentMove, null);
  }
});

test('CPU Damian intercepts a rising opponent with down + K instead of starting a splash', () => {
  for (const face of faces) {
    const { state, a, b, back } = match(face, 185);
    const cpu = new CpuController(0);
    cpu.reset(8);
    for (let t = 0; t < 36 && !state.hitstopFrames; t++) {
      stepMatch(state, cpu.sampleInput(state), a.state === 'JUMP' && a.stateFrame === 0 ? back : empty);
    }
    assert.equal(a.animId, 'jumpHeadbutt');
    assert.equal(b.state, 'KNOCKDOWN');
    assert.equal(b.health, b.maxHealth - 83);
  }
});
