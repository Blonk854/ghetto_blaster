import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { bellyUp, SUPLEX, suplexDrop, suplexPose } from '../damianThrows';
import type { CharacterId } from '../types';
import { createMatchCamera, stepMatchCamera } from './camera';
import { frameAtTick } from './combatHelpers';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s Suplex plays all seven poses once on the Spinning Piledriver pivot', () => {
  const meta = animationFor('damian', 'suplex');
  const piledriver = animationFor('damian', 'special3');
  const png = readFileSync('public/assets/animations/damian/suplex.png');
  assert.equal(meta.frameCount, 7);
  assert.equal(meta.loop, false);
  assert.deepEqual([0, 6, 12, 17, 21, 27, 34, 39].map(t => frameAtTick(meta, t)), [0, 1, 2, 3, 4, 5, 6, 6]);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  for (const key of ['frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(meta[key], piledriver[key]);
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
  const grab = { ...back, a1H: true };
  function step(attack = empty, defense = empty) {
    if (slot) stepMatch(state, defense, attack);
    else stepMatch(state, attack, defense);
  }
  return { state, a, b, forward, back, grab, step };
}

test('Only standing back + L up close throws. Range, direction and motions keep the other attacks', () => {
  for (const face of faces) {
    const { forward, back, grab } = match(face);
    for (const [distance, input, anim] of [
      [84, grab, 'suplex'],
      [85, grab, 'attack1H'],
      [78, { ...forward, a1H: true }, 'biteGrab'],
      [78, { ...empty, a1H: true }, 'attack1H'],
      [78, { ...grab, down: true }, 'crouchAttack1H'],
      [78, { ...back, a1M: true }, 'chestGrab'],
    ] as const) {
      const { a, step } = match(face, distance);
      step(input);
      assert.equal(a.animId, anim);
    }
    // The half-circle also ends on back + punch.
    const down = { ...empty, down: true };
    const driver = match(face);
    for (const input of [forward, { ...forward, down: true }, down, { ...back, down: true }, grab]) driver.step(input);
    assert.equal(driver.a.animId, 'special3');
    // Walking backward does not block the throw.
    const walk = match(face, 74);
    walk.step(back);
    walk.step(grab);
    assert.equal(walk.a.animId, 'suplex');
  }
});

test('Every catch tick deals 130 once and lands the opponent behind Damian on one shared impact', () => {
  for (const id of roster) for (const face of faces) for (const slot of [0, 1]) for (const caught of [3, 4, 5]) {
    const { state, a, b, grab, step } = match(face, 78, id, slot);
    const landings: number[] = [];
    for (let t = 0; t <= 60; t++) {
      step(t ? empty : grab);
      if (!t && caught > 3) b.invulnFrames = caught;
      const tick = t < caught ? t : Math.max(caught, t - 8);
      assert.equal(b.health, b.maxHealth - (tick < caught ? 0 : 130));
      assert.equal(!!b.bodyToss, tick >= caught && tick < SUPLEX.impact);
      if (t === caught) assert.equal(state.hitstopFrames, 8);
      if (tick >= caught) assert.equal(b.state, 'KNOCKDOWN');
      if (tick < SUPLEX.end) {
        assert.equal(a.stateFrame, tick);
        assert.equal(a.animId, 'suplex');
        assert.equal(a.animFrame, frameAtTick(animationFor('damian', 'suplex'), tick));
        assert.equal(a.facing, face);
      } else {
        assert.equal(a.state, 'IDLE');
        assert.equal(a.facing, -face);
      }
      assert.equal(a.y, GROUND_Y);
      const side = Math.sign((b.x - a.x) * face);
      if (tick < SUPLEX.lift) assert.equal(side, 1);
      if (tick >= SUPLEX.arch) assert.equal(side, -1);
      if (tick >= SUPLEX.impact) assert.equal(b.y, GROUND_Y);
      if (state.audioEvents.includes('land')) landings.push(tick);
    }
    assert.deepEqual(landings, [SUPLEX.impact]);
    assert.ok((a.x - b.x) * face > 140);
    // Belly up with his head away from Damian.
    assert.equal(b.facing, face);
    assert.equal(a.moveHitCount, 1);
    for (let i = 0; i < 60; i++) step();
    assert.equal(b.state, 'IDLE');
    assert.equal(b.facing, face);
  }
});

test('The belt stays on the clasped hands until the throw and Damian’s back reaches the floor', () => {
  // Hand positions in the painted 2× cells, relative to the foot pivot.
  const scale = 1.31 / SPRITE_BAKE_SCALE;
  for (const [tick, x, height] of [[13, 7, 422], [16, 7, 422], [17, -151, 334], [20, -151, 334], [21, -190, 199]]) {
    const pose = suplexPose(tick);
    assert.ok(Math.abs(pose.x - x * scale) < 14, `${tick}: ${pose.x}`);
    assert.ok(Math.abs(pose.height - height * scale) < 9, `${tick}: ${pose.height}`);
  }
  for (const id of roster) assert.ok(animationFor(id, 'knockdown').frameCount > bellyUp[id].frame);
  const { a, grab, step } = match();
  let last = 0;
  for (let t = 0; t <= 60; t++) {
    step(t ? empty : grab);
    const drop = suplexDrop(a);
    // The lowest ink in the airborne drawing sits 132 pixels above the pivot.
    assert.ok(drop <= 132 * scale);
    if (a.stateFrame >= SUPLEX.fall && a.stateFrame <= SUPLEX.impact && a.animId === 'suplex') {
      assert.ok(drop >= last);
      last = drop;
    } else assert.equal(drop, 0);
  }
  assert.ok(last > 80);
});

test('The throw makes room at either wall and still switches sides', () => {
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
        assert.ok(Math.abs(a.x - x) <= 27.001, `Damian moved ${a.x - x} on ${a.stateFrame}`);
        x = a.x;
        if (b.bodyToss && a.stateFrame >= SUPLEX.lift) {
          // The body reaches about 40 units above the belt. Keep it below the health bars.
          const top = 270 + (GROUND_Y - suplexPose(a.stateFrame).height - 40 - camera.y) * camera.zoom;
          assert.ok(top > 60, `${top}`);
        }
      }
      assert.ok((a.x - b.x) * face > 130);
      assert.equal(b.health, b.maxHealth - 130);
    }
  }
});

test('Guard loses to the throw. Jumps, backsteps out of range, stun and wakeup do not', () => {
  for (const face of faces) {
    for (const down of [false, true]) {
      const { b, forward, grab, step } = match(face, 70);
      for (let t = 0; t <= 3; t++) step(t ? empty : grab, { ...forward, down });
      assert.equal(b.health, b.maxHealth - 130);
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
        assert.equal(a.animId === 'suplex', t < 6);
      }
    }
  }
});

test('A held button throws once, and two Damians reaching together resolve to a single throw', () => {
  const held = match();
  for (let t = 0; t < 200; t++) held.step(held.grab);
  assert.equal(held.b.health, held.b.maxHealth - 130);
  const { a, b, grab, forward, step } = match(1, 78, 'damian');
  for (let t = 0; t <= 140; t++) step(t ? empty : grab, t ? empty : { ...forward, a1H: true });
  assert.equal(a.maxHealth - a.health + b.maxHealth - b.health, 130);
  assert.deepEqual([a.state, b.state], ['IDLE', 'IDLE']);
});

test('A projectile breaks the throw at any height and both fighters recover', () => {
  for (const id of ['soy', 'lorena'] as const) for (const face of faces) for (const at of [14, 22, 26, 30, 33, 37]) {
    const { state, a, b, grab, step } = match(face, 78, id);
    for (let t = 0; t <= 160; t++) {
      if (t === at) {
        state.projectiles.push({
          id: state.nextEntityId++, ownerSlot: b.slot, x: a.x + 4 * face, y: a.y - 80, vx: -4 * face, radius: 16,
          damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8, color: '#fff', coreColor: '#fff', framesLeft: 5,
        });
      }
      step(t ? empty : grab);
      if (t === at) {
        assert.equal(a.currentMove, null);
        assert.equal(suplexDrop(a), 0);
      }
      for (const f of [a, b]) assert.ok(f.x >= ARENA_LEFT && f.x <= ARENA_RIGHT && f.y <= GROUND_Y);
    }
    assert.equal(a.health, a.maxHealth - 60);
    assert.equal(b.health, b.maxHealth - 130);
    assert.equal(b.bodyToss, undefined);
    assert.deepEqual([a.state, b.state, a.y, b.y], ['IDLE', 'IDLE', GROUND_Y, GROUND_Y]);
  }
});

test('After a finishing suplex Damian gets up, turns around and then celebrates', () => {
  for (const id of roster) for (const face of faces) for (const slot of [0, 1] as const) for (const wins of [0, 1]) {
    for (const wall of [false, true]) {
      const { state, a, b, grab, step } = match(face, 78, id, slot);
      if (wall) {
        a.x = face > 0 ? ARENA_LEFT : ARENA_RIGHT;
        b.x = a.x + face * 78;
      }
      if (slot) state.p2Rounds = wins;
      else state.p1Rounds = wins;
      b.health = 130;
      let landings = 0;
      for (let t = 0; t < 400 && !['INTRO', 'MATCH_OVER'].includes(state.phase); t++) {
        step(t ? empty : grab);
        if (t < 3 || !state.lastRoundOutcome) continue;
        assert.deepEqual(state.lastRoundOutcome, { kind: 'KO', winner: slot });
        // The KO freezes for 14 ticks in place of the usual eight.
        const tick = Math.max(3, t - 14);
        if (state.audioEvents.includes('land')) landings++;
        assert.equal(a.state, tick < SUPLEX.end ? 'ATTACK' : 'VICTORY');
        assert.equal(a.facing, tick < SUPLEX.end ? face : -face);
        assert.equal(!!b.bodyToss, tick < SUPLEX.impact);
        assert.equal(b.state, 'KNOCKDOWN');
        if (tick >= SUPLEX.impact) assert.equal(b.y, GROUND_Y);
        for (const f of [a, b]) assert.ok(f.x > ARENA_LEFT - 1e-9 && f.x < ARENA_RIGHT + 1e-9);
        if (tick >= SUPLEX.arch) assert.ok((a.x - b.x) * face > 0);
      }
      assert.equal(landings, 1);
      assert.equal(state.phase, wins ? 'MATCH_OVER' : 'INTRO');
      assert.equal(a.currentMove, null);
    }
  }
});

test('Time running out mid-throw lands both fighters for either result', () => {
  for (const id of roster) for (const at of [12, 22, 31, 40]) for (const ahead of [true, false]) {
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

test('CPU Damian mixes in the suplex and always uses it to leave the corner', () => {
  for (const face of faces) for (const corner of [false, true]) {
    let throws = 0;
    let bites = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const { state, a, b, forward, step } = match(face, 78);
      if (corner) {
        a.x = face > 0 ? ARENA_LEFT : ARENA_RIGHT;
        b.x = a.x + face * 78;
      }
      const cpu = new CpuController(0);
      cpu.reset(seed * 7919); // Neighboring seeds make the same choices.
      for (let t = 0; t < 24 && a.animId !== 'suplex' && a.animId !== 'biteGrab'; t++) {
        step(cpu.sampleInput(state), { ...forward, down: true });
      }
      if (a.animId === 'biteGrab') bites++;
      if (a.animId === 'suplex') throws++;
    }
    assert.ok(throws > 0 && throws + bites < 100, `${throws} suplexes, ${bites} bites`);
    assert.equal(bites > 0, !corner);
  }
});
