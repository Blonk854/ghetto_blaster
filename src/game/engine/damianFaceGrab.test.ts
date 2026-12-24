import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { CHARACTERS } from '../characters';
import { FACE_GRAB, faceGrabLift, faceHold } from '../damianThrows';
import type { CharacterId } from '../types';
import { frameAtTick } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s Face Grab plays reach and clamp on the Dockside Slam pivot', () => {
  const meta = animationFor('damian', 'faceGrab');
  const slam = animationFor('damian', 'special2');
  const png = readFileSync('public/assets/animations/damian/face-grab.png');
  assert.equal(meta.frameCount, 2);
  assert.equal(meta.loop, false);
  assert.deepEqual([0, 7, 8, 19].map(t => frameAtTick(meta, t)), [0, 0, 1, 1]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], slam[key]);
  }
});

const empty = createEmptyInput();
const roster = ['soy', 'damian', 'lorena', 'dylan'] as const;
const faces = [1, -1] as const;

function match(face: 1 | -1 = 1, distance = 78, id: CharacterId = 'soy', slot = 0) {
  const state = slot ? createMatchState(id, 'damian', 'hard') : createMatchState('damian', id, 'hard');
  state.phase = 'FIGHTING';
  const a = state.fighters[slot];
  const b = state.fighters[1 - slot];
  Object.assign(a, { x: 480, state: 'IDLE', animId: 'idle', facing: face });
  Object.assign(b, { x: 480 + face * distance, state: 'IDLE', animId: 'idle', facing: -face });
  const forward = { ...empty, left: face < 0, right: face > 0 };
  const back = { ...empty, left: face > 0, right: face < 0 };
  const grab = { ...forward, a1M: true };
  function step(attack = empty, defense = empty) {
    if (slot) stepMatch(state, defense, attack);
    else stepMatch(state, attack, defense);
  }
  return { state, a, b, forward, back, grab, step };
}

test('Only standing toward + K up close grabs. Range, direction and motions keep the other attacks', () => {
  for (const face of faces) {
    const { forward, back, grab } = match(face);
    for (const [distance, input, anim] of [
      [84, grab, 'faceGrab'],
      [85, grab, 'attack1M'],
      [78, { ...empty, a1M: true }, 'attack1M'],
      [78, { ...back, a1M: true }, 'chestGrab'],
      [78, { ...grab, down: true }, 'crouchAttack1M'],
      [78, { ...forward, a1L: true }, 'forwardAttack1L'],
      [78, { ...forward, a1H: true }, 'biteGrab'],
      [78, { ...forward, a2M: true }, 'grounder'],
    ] as const) {
      const { a, step } = match(face, distance);
      step(input);
      assert.equal(a.animId, anim);
    }
    // The quarter-circle also ends on toward + punch.
    const barge = match(face);
    for (const input of [{ ...empty, down: true }, { ...forward, down: true }, grab]) barge.step(input);
    assert.equal(barge.a.animId, 'special1');
    const air = match(face);
    air.step({ ...forward, up: true });
    for (let t = 0; t < 6; t++) air.step();
    air.step(grab);
    assert.equal(air.a.animId, 'airAttack1M');
  }
});

test('Every catch tick deals 95 once, then shoves a standing opponent out of reach', () => {
  // The reviewed timing. The opponent recovers four ticks after Damian.
  assert.deepEqual(FACE_GRAB, { clamp: 8, shove: 20, release: 26, end: 30, defenderFree: 34 });
  for (const id of roster) for (const face of faces) for (const slot of [0, 1]) for (const caught of [3, 4, 5]) {
    const { state, a, b, grab, step } = match(face, 78, id, slot);
    const start = a.x;
    const sounds: number[] = [];
    let gap = 0;
    for (let t = 0; t <= 50; t++) {
      step(t ? empty : grab);
      if (!t && caught > 3) b.invulnFrames = caught;
      const tick = t < caught ? t : Math.max(caught, t - 5);
      assert.equal(b.health, b.maxHealth - (tick < caught ? 0 : 95));
      assert.equal(!!b.bodyToss, tick >= caught && tick < FACE_GRAB.release);
      if (t === caught) assert.equal(state.hitstopFrames, 5);
      if (tick < FACE_GRAB.end) assert.equal(a.stateFrame, tick);
      assert.equal(a.state, tick < FACE_GRAB.end ? 'ATTACK' : 'IDLE');
      if (tick >= caught) assert.equal(b.state, tick < FACE_GRAB.defenderFree ? 'HITSTUN' : 'IDLE');
      if (tick < FACE_GRAB.release) {
        // Reach, clamp, then reach again to push.
        assert.equal(a.animId, 'faceGrab');
        assert.equal(a.animFrame, tick >= FACE_GRAB.clamp && tick < FACE_GRAB.shove ? 1 : 0);
      } else assert.equal(a.animId, 'idle');
      if (tick >= caught && tick < FACE_GRAB.release) {
        assert.equal(b.animId, tick < FACE_GRAB.shove ? 'hitstun' : 'closeHeadHit');
        assert.equal(b.animFrame, faceHold[id][tick < FACE_GRAB.shove ? 'frame' : 'shoved']);
      }
      if (state.audioEvents.includes('hitLight')) sounds.push(tick);
      assert.ok(Math.abs(a.x - start) < 1e-9);
      assert.equal(b.y, GROUND_Y);
      const next = (b.x - a.x) * face;
      if (tick === FACE_GRAB.shove) assert.ok(Math.abs(gap - faceHold[id].gap) < 1e-9);
      if (tick >= FACE_GRAB.shove) assert.ok(next >= gap - 1e-9);
      gap = next;
    }
    assert.deepEqual(sounds, [FACE_GRAB.shove]);
    assert.ok(gap > 160);
    assert.equal(a.moveHitCount, 1);
  }
});

test('The clamp puts each forehead under the painted fingers and lowers it before the release', () => {
  const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
  // Curled fingers at (264, 80) in the second 2× cell, relative to the pivot at (192, 416).
  const hand = { x: 72 * scale, y: 336 * scale };
  // Face centers in the held drawings: distance toward Damian and height, in world units.
  const face = { soy: [11, 202], damian: [27, 177], lorena: [10, 156], dylan: [27, 152] };
  for (const id of roster) {
    const { a, b, grab, step } = match(1, 78, id);
    let lift = 0;
    for (let t = 0; t <= 60; t++) {
      step(t ? empty : grab);
      const tick = a.state === 'ATTACK' ? a.stateFrame : 99;
      const next = faceGrabLift(a, b);
      if (tick < 6 || tick > 23) assert.equal(next, 0, `${tick}`);
      if (tick > FACE_GRAB.shove && tick < FACE_GRAB.release) assert.ok(next <= lift);
      if (tick >= 10 && tick < FACE_GRAB.shove) {
        // The palm sits 11 units in front of the face, so the fingers reach over it.
        assert.ok(Math.abs(b.x - a.x - face[id][0] - hand.x - 11) < 3);
        assert.ok(Math.abs(face[id][1] + next - hand.y) < 8);
      }
      lift = next;
    }
  }
});

test('The hold fits against either wall and a cornered opponent sends Damian back', () => {
  for (const id of roster) for (const face of faces) for (const cornered of ['damian', 'opponent']) {
    for (let distance = 74; distance < 85; distance += 2) {
      const { a, b, grab, step } = match(face, distance, id);
      if (cornered === 'opponent') {
        b.x = face > 0 ? ARENA_RIGHT : ARENA_LEFT;
        a.x = b.x - face * distance;
      } else {
        a.x = face > 0 ? ARENA_LEFT : ARENA_RIGHT;
        b.x = a.x + face * distance;
      }
      let [ax, bx] = [a.x, b.x];
      for (let t = 0; t <= 50; t++) {
        step(t ? empty : grab);
        for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
        assert.ok(Math.abs(a.x - ax) < 32 && Math.abs(b.x - bx) < 32);
        [ax, bx] = [a.x, b.x];
      }
      assert.ok((b.x - a.x) * face > 160);
      assert.equal(b.health, b.maxHealth - 95);
    }
  }
});

test('Guard loses to the throw. Jumps, backsteps out of range, stun and wakeup do not', () => {
  for (const face of faces) {
    for (const down of [false, true]) {
      const { b, forward, grab, step } = match(face, 70);
      for (let t = 0; t <= 3; t++) step(t ? empty : grab, { ...forward, down });
      assert.equal(b.health, b.maxHealth - 95);
    }
    for (const escape of ['jump', 'walk', 'HITSTUN', 'BLOCK_STAND', 'WAKEUP', 'invulnerable']) {
      const { a, b, forward, grab, step } = match(face, escape === 'walk' ? 83 : 78);
      for (let t = 0; t <= 26; t++) {
        step(grab, escape === 'jump' && t === 2 ? { ...empty, up: true } : escape === 'walk' && t ? forward : empty);
        if (!t && escape === escape.toUpperCase()) Object.assign(b, { state: escape, stunFrames: 20 });
        if (!t && escape === 'invulnerable') b.invulnFrames = 10;
        assert.equal(b.health, b.maxHealth, escape);
        assert.equal(b.bodyToss, undefined);
        assert.equal(a.state === 'ATTACK', t < 26);
        assert.equal(a.animId === 'faceGrab', t < 6);
      }
    }
  }
});

test('Holding or mashing toward + K cannot grab again from the shove distance', () => {
  for (const face of faces) {
    const held = match(face);
    for (let t = 0; t < 60; t++) held.step(held.grab);
    assert.equal(held.b.health, held.b.maxHealth - 95);
    const mash = match(face);
    let grabs = 0;
    let previous = '';
    for (let t = 0; t < 60; t++) {
      mash.step({ ...mash.forward, a1M: t % 2 === 0 });
      if (mash.a.animId === 'faceGrab' && previous !== 'faceGrab') grabs++;
      previous = mash.a.animId;
    }
    assert.equal(grabs, 1);
  }
  const { a, b, grab, back, step } = match(1, 78, 'damian');
  for (let t = 0; t <= 90; t++) step(t ? empty : grab, t ? empty : { ...back, a1M: true });
  assert.equal(a.maxHealth - a.health + b.maxHealth - b.health, 95);
  assert.deepEqual([a.state, b.state], ['IDLE', 'IDLE']);
});

test('A projectile breaks the hold or the shove and both fighters recover', () => {
  for (const id of ['soy', 'dylan'] as const) for (const face of faces) for (const at of [9, 14, 24, 26, 29]) {
    const { state, a, b, grab, step } = match(face, 78, id);
    for (let t = 0; t <= 100; t++) {
      if (t === at) {
        state.projectiles.push({
          id: state.nextEntityId++, ownerSlot: b.slot, x: a.x + 4 * face, y: a.y - 80, vx: -4 * face, radius: 16,
          damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8, color: '#fff', coreColor: '#fff', framesLeft: 5,
        });
      }
      step(t ? empty : grab);
      if (t !== at) continue;
      assert.equal(a.currentMove, null);
      assert.equal(b.bodyToss, undefined);
      assert.equal(faceGrabLift(a, b), 0);
      assert.ok(b.stunFrames <= 4);
    }
    assert.equal(a.health, a.maxHealth - 60);
    assert.equal(b.health, b.maxHealth - 95);
    assert.deepEqual([a.state, b.state], ['IDLE', 'IDLE']);
  }
});

test('A finishing grab holds until the shove, which throws the opponent down before the celebration', () => {
  for (const id of roster) for (const face of faces) for (const slot of [0, 1] as const) for (const wins of [0, 1]) {
    for (const wall of [false, true]) {
      const { state, a, b, grab, step } = match(face, 78, id, slot);
      if (wall) {
        b.x = face > 0 ? ARENA_RIGHT : ARENA_LEFT;
        a.x = b.x - face * 78;
      }
      if (slot) state.p2Rounds = wins;
      else state.p1Rounds = wins;
      b.health = 95;
      for (let t = 0; t < 400 && !['INTRO', 'MATCH_OVER'].includes(state.phase); t++) {
        step(t ? empty : grab);
        if (t < 3 || !state.lastRoundOutcome) continue;
        assert.deepEqual(state.lastRoundOutcome, { kind: 'KO', winner: slot });
        // The KO freezes for 14 ticks in place of the usual five.
        const tick = Math.max(3, t - 14);
        assert.equal(a.state, tick < FACE_GRAB.end ? 'ATTACK' : 'VICTORY');
        assert.equal(!!b.bodyToss, tick < FACE_GRAB.shove);
        assert.equal(b.state, tick < FACE_GRAB.shove ? 'HITSTUN' : 'KNOCKDOWN');
        for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
        assert.ok((b.x - a.x) * face > 0);
      }
      assert.equal(b.y, GROUND_Y);
      assert.equal(state.phase, wins ? 'MATCH_OVER' : 'INTRO');
      assert.equal(a.currentMove, null);
    }
  }
});

test('Time running out mid-hold separates the pair for either result', () => {
  for (const id of roster) for (const at of [9, 16, 26, 32]) for (const ahead of [true, false]) {
    const { state, a, b, grab, step } = match(1, 78, id);
    if (!ahead) a.health = 100;
    for (let t = 0; t < 400 && state.phase !== 'INTRO'; t++) {
      if (t === at) Object.assign(state, { timerSeconds: 1, timerSubFrame: 59 });
      step(t ? empty : grab);
      if (t < at || !state.lastRoundOutcome) continue;
      assert.deepEqual(state.lastRoundOutcome, { kind: 'TIME_OVER', winner: ahead ? 0 : 1 });
      assert.deepEqual([a.state, b.state], ahead ? ['VICTORY', 'DEFEAT'] : ['DEFEAT', 'VICTORY']);
      assert.equal(b.bodyToss, undefined);
      assert.equal(faceGrabLift(a, b), 0);
    }
    assert.equal(state.phase, 'INTRO');
  }
});

test('CPU Damian includes the Face Grab in its close throws, and leaves the corner with the suplex alone', () => {
  for (const face of faces) for (const corner of [false, true]) {
    const picks: Record<string, number> = {};
    for (let seed = 1; seed <= 200; seed++) {
      const { state, a, b, forward, step } = match(face, 78);
      if (corner) {
        a.x = face > 0 ? ARENA_LEFT : ARENA_RIGHT;
        b.x = a.x + face * 78;
      }
      const cpu = new CpuController(0);
      cpu.reset(seed * 7919); // Neighboring seeds make the same choices.
      for (let t = 0; t < 24 && !a.currentMove?.isCommandGrab; t++) {
        step(cpu.sampleInput(state), { ...forward, down: true });
      }
      if (a.currentMove?.isCommandGrab) picks[a.animId] = (picks[a.animId] ?? 0) + 1;
    }
    assert.ok(picks.suplex > 0);
    assert.equal(!!picks.faceGrab, !corner);
    assert.equal(!!picks.biteGrab, !corner);
    assert.ok((picks.faceGrab ?? 0) + picks.suplex + (picks.biteGrab ?? 0) + (picks.grounder ?? 0) < 100, JSON.stringify(picks));
  }
});
