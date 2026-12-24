import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { bellyUp, GROUNDER, grounderPose } from '../damianThrows';
import type { CharacterId } from '../types';
import { createMatchCamera, stepMatchCamera } from './camera';
import { frameAtTick } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s Grounder plays the windup and slam on the Atomic Drop pivot', () => {
  const meta = animationFor('damian', 'grounder');
  const drop = animationFor('damian', 'atomicDrop');
  const png = readFileSync('public/assets/animations/damian/grounder.png');
  assert.equal(meta.frameCount, 2);
  assert.equal(meta.loop, false);
  assert.deepEqual([0, 7, 8, 19].map(t => frameAtTick(meta, t)), [0, 0, 1, 1]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], drop[key]);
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
  const grab = { ...forward, a2M: true };
  function step(attack = empty, defense = empty) {
    if (slot) stepMatch(state, defense, attack);
    else stepMatch(state, attack, defense);
  }
  return { state, a, b, forward, back, grab, step };
}

test('Only standing toward + I up close throws. Range, direction and motions keep the other attacks', () => {
  for (const face of faces) {
    const { forward, back, grab } = match(face);
    for (const [distance, input, anim] of [
      [84, grab, 'grounder'],
      [85, grab, 'attack2M'],
      [78, { ...empty, a2M: true }, 'attack2M'],
      [78, { ...back, a2M: true }, 'attack2M'],
      [78, { ...forward, a1H: true }, 'biteGrab'],
      [78, { ...back, a1H: true }, 'suplex'],
      [78, { ...forward, a2L: true }, 'forwardAttack2L'],
      [78, { ...forward, a2H: true }, 'forwardAttack2H'],
    ] as const) {
      const { a, step } = match(face, distance);
      step(input);
      assert.equal(a.animId, anim);
    }
    const low = match(face);
    low.step({ ...grab, down: true });
    assert.ok(low.a.animId.startsWith('crouchAttack2'));
    // The quarter-circle also ends on toward + kick.
    const lariat = match(face);
    for (const input of [{ ...empty, down: true }, { ...forward, down: true }, grab]) lariat.step(input);
    assert.equal(lariat.a.animId, 'spinningLariat');
    const walk = match(face, 110);
    for (let t = 0; t < 30 && Math.abs(walk.b.x - walk.a.x) >= 84; t++) walk.step(forward);
    walk.step(grab);
    assert.equal(walk.a.animId, 'grounder');
  }
});

test('Every catch tick deals 105 once and slams the opponent down in front', () => {
  for (const id of roster) for (const face of faces) for (const slot of [0, 1]) for (const caught of [3, 4, 5]) {
    const { state, a, b, grab, step } = match(face, 78, id, slot);
    const landings: number[] = [];
    let highest = GROUND_Y;
    for (let t = 0; t <= 70; t++) {
      step(t ? empty : grab);
      if (!t && caught > 3) b.invulnFrames = caught;
      const tick = t < caught ? t : Math.max(caught, t - 7);
      assert.equal(b.health, b.maxHealth - (tick < caught ? 0 : 105));
      assert.equal(!!b.bodyToss, tick >= caught && tick < GROUNDER.impact);
      if (t === caught) assert.equal(state.hitstopFrames, 7);
      if (tick < GROUNDER.end) {
        assert.equal(a.stateFrame, tick);
        assert.equal(a.animId, 'grounder');
        // The slam drawing starts with the impact, however late the catch.
        assert.equal(a.animFrame, tick < GROUNDER.impact ? 0 : 1);
      } else {
        assert.equal(a.state, 'IDLE');
        assert.equal(a.animId, tick < GROUNDER.end + 3 ? 'crouchUp' : 'idle');
      }
      assert.equal(a.facing, face);
      assert.equal(a.y, GROUND_Y);
      assert.ok((b.x - a.x) * face > 0);
      highest = Math.min(highest, b.y);
      if (tick >= caught && tick < 53) assert.equal(b.state, tick < 38 ? 'KNOCKDOWN' : 'WAKEUP');
      if (tick >= 53) assert.equal(b.state, 'IDLE');
      if (tick >= GROUNDER.impact) assert.equal(b.y, GROUND_Y);
      if (state.audioEvents.includes('land')) landings.push(tick);
    }
    assert.deepEqual(landings, [GROUNDER.impact]);
    // The hoist lifts his feet 96 units. The tipped drawing then hangs from its own belt.
    assert.equal(highest, GROUND_Y - Math.max(96, grounderPose(GROUNDER.slam).height - bellyUp[id].belt));
    assert.ok(Math.abs((b.x - a.x) * face - 128) < 1e-9);
    assert.equal(a.moveHitCount, 1);
  }
});

test('The opponent falls from the raised hands to the slam in one sweep', () => {
  let last = grounderPose(GROUNDER.slam);
  assert.ok(last.height > 183 && last.height < 255);
  for (let tick = GROUNDER.slam + 1; tick < GROUNDER.impact; tick++) {
    const pose = grounderPose(tick);
    assert.ok(pose.x > last.x && pose.height < last.height && pose.degrees < last.degrees);
    last = pose;
  }
});

test('The throw fits at either wall without swapping sides', () => {
  for (const id of roster) for (const face of faces) for (const cornered of ['damian', 'opponent']) {
    for (let distance = 74; distance < 85; distance += 2) {
      const { state, a, b, grab, step } = match(face, distance, id);
      if (cornered === 'opponent') {
        b.x = face > 0 ? ARENA_RIGHT : ARENA_LEFT;
        a.x = b.x - face * distance;
      } else {
        a.x = face > 0 ? ARENA_LEFT : ARENA_RIGHT;
        b.x = a.x + face * distance;
      }
      const camera = createMatchCamera(state);
      let x = a.x;
      for (let t = 0; t <= 60; t++) {
        step(t ? empty : grab);
        stepMatchCamera(camera, state);
        for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
        assert.ok(Math.abs(a.x - x) <= 26.001, `Damian moved ${a.x - x} on ${a.stateFrame}`);
        x = a.x;
        assert.ok((b.x - a.x) * face > 0);
        if (b.bodyToss && a.stateFrame >= GROUNDER.lift) {
          // Soy's drawing stands 228 units tall. Keep the hoist below the health bars.
          assert.ok(270 + (b.y - 228 - camera.y) * camera.zoom > 60);
        }
      }
      assert.ok(Math.abs((b.x - a.x) * face - 128) < 1e-9);
      assert.equal(b.health, b.maxHealth - 105);
    }
  }
});

test('Guard loses to the throw. Jumps, backsteps out of range, stun and wakeup do not', () => {
  for (const face of faces) {
    for (const down of [false, true]) {
      const { b, forward, grab, step } = match(face, 70);
      for (let t = 0; t <= 3; t++) step(t ? empty : grab, { ...forward, down });
      assert.equal(b.health, b.maxHealth - 105);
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
        assert.equal(a.animId === 'grounder', t < 6);
      }
    }
  }
});

test('Damian can move, guard or crouch as soon as the squat ends', () => {
  for (const input of ['walk', 'crouch', 'jump'] as const) {
    const { a, forward, grab, step } = match();
    const held = input === 'walk' ? forward : { ...empty, down: input === 'crouch', up: input === 'jump' };
    for (let t = 0; t <= GROUNDER.end + 7; t++) step(t ? t > 24 ? held : empty : grab);
    assert.notEqual(a.state, 'ATTACK');
    if (input === 'walk') assert.equal(a.state, 'WALK_FWD');
    if (input === 'crouch') assert.ok(a.state.startsWith('CROUCH'));
  }
});

test('A held button throws once, and two Damians reaching together resolve to a single throw', () => {
  const held = match();
  for (let t = 0; t < 200; t++) held.step(held.grab);
  assert.equal(held.b.health, held.b.maxHealth - 105);
  const { a, b, grab, back, step } = match(1, 78, 'damian');
  for (let t = 0; t <= 140; t++) step(t ? empty : grab, t ? empty : { ...back, a2M: true });
  assert.equal(a.maxHealth - a.health + b.maxHealth - b.health, 105);
  assert.deepEqual([a.state, b.state], ['IDLE', 'IDLE']);
});

test('A projectile breaks the throw at any height and both fighters recover', () => {
  for (const id of ['soy', 'lorena'] as const) for (const face of faces) for (const at of [13, 16, 18, 20, 23, 30]) {
    const { state, a, b, grab, step } = match(face, 78, id);
    for (let t = 0; t <= 160; t++) {
      if (t === at) {
        state.projectiles.push({
          id: state.nextEntityId++, ownerSlot: b.slot, x: a.x + 4 * face, y: a.y - 80, vx: -4 * face, radius: 16,
          damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8, color: '#fff', coreColor: '#fff', framesLeft: 5,
        });
      }
      step(t ? empty : grab);
      if (t === at) assert.equal(a.currentMove, null);
      for (const f of [a, b]) assert.ok(f.x >= ARENA_LEFT && f.x <= ARENA_RIGHT && f.y <= GROUND_Y);
    }
    assert.equal(a.health, a.maxHealth - 60);
    assert.equal(b.health, b.maxHealth - 105);
    assert.equal(b.bodyToss, undefined);
    assert.deepEqual([a.state, b.state, a.y, b.y], ['IDLE', 'IDLE', GROUND_Y, GROUND_Y]);
  }
});

test('After a finishing Grounder Damian rises from the squat before he celebrates', () => {
  for (const id of roster) for (const face of faces) for (const slot of [0, 1] as const) for (const wins of [0, 1]) {
    for (const wall of [false, true]) {
      const { state, a, b, grab, step } = match(face, 78, id, slot);
      if (wall) {
        b.x = face > 0 ? ARENA_RIGHT : ARENA_LEFT;
        a.x = b.x - face * 78;
      }
      if (slot) state.p2Rounds = wins;
      else state.p1Rounds = wins;
      b.health = 105;
      let landings = 0;
      for (let t = 0; t < 400 && !['INTRO', 'MATCH_OVER'].includes(state.phase); t++) {
        step(t ? empty : grab);
        if (t < 3 || !state.lastRoundOutcome) continue;
        assert.deepEqual(state.lastRoundOutcome, { kind: 'KO', winner: slot });
        // The KO freezes for 14 ticks in place of the usual seven.
        const tick = Math.max(3, t - 14);
        if (state.audioEvents.includes('land')) landings++;
        assert.equal(a.state, tick < GROUNDER.end ? 'ATTACK' : 'VICTORY');
        assert.equal(!!b.bodyToss, tick < GROUNDER.impact);
        assert.equal(b.state, 'KNOCKDOWN');
        for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
        assert.ok((b.x - a.x) * face > 0);
      }
      assert.equal(landings, 1);
      assert.equal(state.phase, wins ? 'MATCH_OVER' : 'INTRO');
      assert.equal(a.currentMove, null);
    }
  }
});

test('Time running out mid-throw lands both fighters for either result', () => {
  for (const id of roster) for (const at of [12, 17, 20, 28]) for (const ahead of [true, false]) {
    const { state, a, b, grab, step } = match(1, 78, id);
    if (!ahead) a.health = 100;
    for (let t = 0; t < 400 && state.phase !== 'INTRO'; t++) {
      if (t === at) Object.assign(state, { timerSeconds: 1, timerSubFrame: 59 });
      step(t ? empty : grab);
      if (t < at || !state.lastRoundOutcome) continue;
      assert.deepEqual(state.lastRoundOutcome, { kind: 'TIME_OVER', winner: ahead ? 0 : 1 });
      assert.deepEqual([a.state, b.state], ahead ? ['VICTORY', 'DEFEAT'] : ['DEFEAT', 'VICTORY']);
      assert.equal(b.bodyToss, undefined);
      if (t > at + 60) assert.deepEqual([a.y, b.y], [GROUND_Y, GROUND_Y]);
    }
    assert.equal(state.phase, 'INTRO');
  }
});

test('CPU Damian mixes the Grounder into its close throws, and leaves the corner with the suplex alone', () => {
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
    assert.equal(!!picks.grounder, !corner);
    assert.equal(!!picks.biteGrab, !corner);
    assert.ok((picks.grounder ?? 0) + picks.suplex + (picks.biteGrab ?? 0) < 100, JSON.stringify(picks));
  }
});
