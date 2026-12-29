import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import type { CharacterId } from '../types';
import { frameAtTick, getWorldBox } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s forward jumping heavy punch fits three wide drawings with a dedicated long-range strike window', () => {
  const meta = animationFor('damian', 'forwardAirAttack1H');
  const png = readFileSync('public/assets/animations/damian/forward-jumping-heavy-punch.png');
  const { state, a, jump } = setup(1, 360);
  stepMatch(state, jump, empty);
  stepMatch(state, { ...empty, a1H: true }, empty);
  const move = a.currentMove!;
  assert.deepEqual([move.startup, move.active, move.recovery], [9, 8, 15]);
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(meta.footPivotX, 128);
  assert.equal(meta.footPivotY, animationFor('damian', 'airAttack1H').footPivotY);
  assert.deepEqual(meta.frameDurations, [move.startup, move.active, move.recovery]);
  assert.equal(frameAtTick(meta, 8), 0);
  assert.equal(frameAtTick(meta, 9), 1);
  assert.equal(frameAtTick(meta, 16), 1);
  assert.equal(frameAtTick(meta, 17), 2);
});

const empty = createEmptyInput();
const roster = ['soy', 'lorena', 'dylan', 'damian'] as const;
const faces = [1, -1] as const;

function setup(face: 1 | -1, distance: number, id: CharacterId = 'soy') {
  const state = createMatchState('damian', id, 'hard');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { x: 480, state: 'IDLE', animId: 'idle', facing: face });
  Object.assign(b, { x: 480 + face * distance, state: 'IDLE', animId: 'idle', facing: -face });
  const forward = { ...empty, left: face < 0, right: face > 0 };
  return { state, a, b, forward, jump: { ...forward, up: true } };
}

test('Takeoff direction selects the punch after release or reversal without changing other buttons', () => {
  for (const face of faces) {
    const { forward, jump } = setup(face, 360);
    const back = { ...empty, left: forward.right, right: forward.left };
    for (const [launch, stick, button, expected] of [
      [jump, empty, 'a1H', 'forwardAirAttack1H'],
      [jump, back, 'a1H', 'forwardAirAttack1H'],
      [jump, { ...empty, down: true }, 'a1H', 'siberianSplash'],
      [{ ...back, up: true }, forward, 'a1H', 'airAttack1H'],
      [{ ...empty, up: true }, forward, 'a1H', 'airAttack1H'],
      [jump, empty, 'a1L', 'airAttack1'],
      [jump, empty, 'a1M', 'airAttack1M'],
      [jump, empty, 'a2H', 'airAttack2H'],
      [empty, forward, 'a1H', 'attack1H'],
    ] as const) {
      const { state, a } = setup(face, 360);
      stepMatch(state, launch, empty);
      stepMatch(state, { ...stick, [button]: true }, empty);
      assert.equal(a.animId, expected);
    }
  }
});

test('Early and late punches follow the unarmed jump exactly through the five-tick landing', () => {
  for (const face of faces) for (const press of [1, 8, 13, 22, 29, 34]) {
    const { state, a, b, jump } = setup(face, 360);
    const plain = setup(face, 360);
    for (let t = 0; t <= 40; t++) {
      stepMatch(plain.state, t === 0 ? jump : empty, empty);
      stepMatch(state, t === 0 ? jump : { ...empty, a1H: t >= press }, empty);
      assert.deepEqual([a.x, a.y, a.vx, a.vy], [plain.a.x, plain.a.y, plain.a.vx, plain.a.vy]);
      if (t >= press && t < press + 32 && t < 35) {
        assert.equal(a.animId, 'forwardAirAttack1H');
        assert.equal(a.animFrame, t < press + 9 ? 0 : t < press + 17 ? 1 : 2);
      } else {
        assert.equal(a.animId, plain.a.animId);
        assert.equal(a.currentMove, null);
      }
      if (t >= 35) assert.equal(a.state, t < 40 ? 'LAND' : 'IDLE');
    }
    assert.equal(b.health, b.maxHealth);
  }
});

test('Only the forward arm hits, with one impact on an airborne, standing or low-guard target', () => {
  for (const face of faces) for (const id of roster) {
    for (const result of ['air', 'hit', 'standing guard', 'low guard']) {
      const air = result === 'air';
      const blocked = result === 'standing guard';
      const low = result === 'low guard';
      const { state, a, b, forward, jump } = setup(face, air ? 210 : 260, id);
      const press = air ? 4 : 20;
      let contact = -1;
      for (let t = 0; t <= 40; t++) {
        const guard = low ? { ...forward, down: true } : blocked && t >= 28 && t <= 30 ? forward : empty;
        stepMatch(state, t === 0 ? jump : { ...empty, a1H: t === press }, air && t === 3 ? { ...empty, up: true } : guard);
        if (!state.hitstopFrames) continue;
        assert.equal(contact, -1);
        contact = t;
        assert.ok(t - press >= 9 && t - press <= 16);
        assert.equal(a.animFrame, 1);
        assert.equal(b.state, blocked ? 'BLOCK_STAND' : air ? 'KNOCKDOWN' : 'HITSTUN');
        assert.equal(state.hitstopFrames, blocked ? 7 : 9);
        const box = getWorldBox(a, a.currentMove!.hitbox);
        const flare = state.hitsparks.find(p => p.kind === 'flare')!;
        assert.ok(flare.x >= box.left && flare.x <= box.right);
        assert.ok(flare.y >= box.top && flare.y <= box.bottom);
        assert.ok((flare.x - a.x) * face > 140);
        const { x, y } = a;
        for (let pause = state.hitstopFrames; pause > 0; pause--) {
          stepMatch(state, empty, empty);
          assert.deepEqual([a.x, a.y, a.stateFrame, a.animFrame, a.facing], [x, y, t - press, 1, face]);
        }
      }
      assert.ok(contact >= 0);
      assert.equal(a.state, 'IDLE');
      assert.equal(b.health, b.maxHealth - (blocked ? 0 : 114));
    }
  }
});

test('The last extended tick can hit, but the recovery, back side and touchdown cannot', () => {
  for (const face of faces) for (const scenario of ['last', 'recovery', 'behind', 'landing']) {
    const { state, a, b, jump } = setup(face, 260);
    const press = scenario === 'landing' ? 26 : 18;
    for (let t = 0; t <= 40; t++) {
      if (t === press) {
        if (scenario === 'behind') b.x = a.x - face * 110;
        b.invulnFrames = scenario === 'last' ? 17 : scenario === 'recovery' ? 18 : 0;
      }
      stepMatch(state, !t ? jump : { ...empty, a1H: t === press, a1M: t === 34 }, empty);
      if (state.hitstopFrames) {
        assert.equal(t, 34);
        assert.equal(a.stateFrame, 16);
        while (state.hitstopFrames) stepMatch(state, empty, empty);
      }
    }
    assert.equal(b.health, b.maxHealth - (scenario === 'last' ? 114 : 0));
    assert.equal(a.state, 'IDLE');
    assert.equal(a.currentMove, null);
  }
});

test('A projectile can knock Damian out of the windup before the arm extends', () => {
  const { state, a, b, jump } = setup(1, 230);
  stepMatch(state, jump, empty);
  stepMatch(state, { ...empty, a1H: true }, empty);
  state.projectiles.push({
    id: state.nextEntityId++, ownerSlot: 1, x: a.x + 7, y: a.y - 80,
    vx: -4, radius: 14, damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8,
    color: '#fff', coreColor: '#fff', framesLeft: 10,
  });
  stepMatch(state, empty, empty);
  assert.equal(a.state, 'KNOCKDOWN');
  assert.equal(a.currentMove, null);
  for (let i = 0; i < 30; i++) stepMatch(state, empty, empty);
  assert.equal(b.health, b.maxHealth);
  assert.equal(a.y, GROUND_Y);
});

test('Damian lands after a corner KO or airborne timeout and starts the next round cleanly', () => {
  for (const face of faces) for (const id of roster) for (const ko of [true, false]) {
    const { state, a, b, jump } = setup(face, 260, id);
    b.x = face === 1 ? ARENA_RIGHT : ARENA_LEFT;
    a.x = b.x - face * 260;
    if (ko) b.health = 114;
    for (let t = 0; t <= 29; t++) {
      if (!ko && t === 26) {
        state.timerSeconds = 1;
        state.timerSubFrame = 59;
      }
      stepMatch(state, t === 0 ? jump : { ...empty, a1H: t === 20 }, empty);
    }
    assert.equal(state.lastRoundOutcome?.kind, ko ? 'KO' : 'TIME_DRAW');
    assert.ok(a.y < GROUND_Y);
    for (let i = 0; i < 42; i++) stepMatch(state, empty, empty);
    assert.equal(a.y, GROUND_Y);
    assert.equal(a.state, ko ? 'VICTORY' : 'DEFEAT');
    for (let i = 0; i < 96; i++) stepMatch(state, empty, empty);
    assert.equal(state.phase, 'INTRO');
    assert.equal(state.fighters[0].currentMove, null);
  }
});

test('CPU Damian jumps forward, releases the direction and punches on descent', () => {
  for (const face of faces) {
    const { state, a, b } = setup(face, 260);
    const cpu = new CpuController(0);
    cpu.reset(8);
    for (let i = 0; i < 40 && b.health === b.maxHealth; i++) {
      stepMatch(state, cpu.sampleInput(state), empty);
    }
    assert.equal(a.animId, 'forwardAirAttack1H');
    assert.equal(b.health, b.maxHealth - 114);
  }
});
