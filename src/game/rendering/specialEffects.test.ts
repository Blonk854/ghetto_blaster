import assert from 'node:assert/strict';
import test from 'node:test';
import { beginMove, CHARACTERS } from '../engine/commandParser';
import { ROUND_INTRO_FRAMES } from '../engine/constants';
import { createEmptyInput } from '../engine/inputs';
import { createMatchState, stepMatch } from '../engine/simulation';
import { soySpecial } from '../soyMoves';
import type { CharacterId, MatchState } from '../types';
import { drawProjectileWake, drawSpecialFocus } from './specialEnergy';
import { drawSpecialMotion, throwPhase } from './specialMotion';

const idle = createEmptyInput();
function ready(id: CharacterId, distance = 390) {
  const state = createMatchState(id, id === 'soy' ? 'dylan' : 'soy', 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(state, idle, idle);
  state.fighters[0].x = 480 - distance / 2;
  state.fighters[1].x = 480 + distance / 2;
  return state;
}

// Capture geometry without requiring a browser or modifying the match.
function paint(state: MatchState) {
  const calls: unknown[][] = [];
  let depth = 0;
  let painted = false;
  const ctx = new Proxy({} as CanvasRenderingContext2D, {
    get: (_, key) => (...args: unknown[]) => {
      for (const n of args) if (typeof n === 'number') assert.ok(Number.isFinite(n));
      if (key === 'save') depth++;
      if (key === 'restore') assert.ok(--depth >= 0);
      if (key === 'fill' || key === 'stroke' || key === 'fillRect') painted = true;
      calls.push([key, ...args]);
      return { addColorStop() {} };
    },
  });
  const [f, opponent] = state.fighters;
  drawSpecialMotion(ctx, f, opponent);
  drawSpecialFocus(ctx, f);
  for (const shot of state.projectiles) drawProjectileWake(ctx, shot, state.fighters[shot.ownerSlot]);
  assert.equal(depth, 0);
  return painted ? calls : [];
}

test('every special draws during its own animation and clears on recovery', () => {
  for (const id of ['soy', 'dylan', 'lorena', 'damian'] as const) {
    for (const move of Object.values(CHARACTERS[id].moves)) {
      if (!move.isSpecial) continue;
      const s = ready(id, move.isCommandGrab ? 76 : 450);
      const [f] = s.fighters;
      beginMove(s, f, move);
      let visible = false;
      for (let i = 0; i < 140; i++) {
        const marks = paint(s);
        if (marks.length && f.state === 'ATTACK') visible = true;
        if (f.state !== 'ATTACK' && !s.projectiles.length) break;
        stepMatch(s, idle, idle);
      }
      assert.ok(visible, move.name);
      assert.deepEqual(paint(s), [], move.name);
    }
  }
});

test('held frames repeat exactly, and cancelling an attack removes its energy immediately', () => {
  const s = ready('lorena');
  const [f] = s.fighters;
  beginMove(s, f, CHARACTERS.lorena.moves.special1);
  for (let t = 0; t < 8; t++) stepMatch(s, idle, idle);
  const before = JSON.stringify(s);
  const charge = paint(s);
  assert.ok(charge.length);
  assert.equal(JSON.stringify(s), before);
  s.hitstopFrames = 2;
  stepMatch(s, idle, idle);
  assert.deepEqual(paint(s), charge);
  f.state = 'HITSTUN';
  assert.deepEqual(paint(s), []);
  beginMove(s, f, CHARACTERS.lorena.moves.a1L);
  assert.deepEqual(paint(s), []);
});

test('projectile wakes mirror travel and follow the projectile clock after recovery', () => {
  for (const lifetime of [58, 76, 96]) {
    const s = ready('lorena', 680);
    const [f] = s.fighters;
    const move = CHARACTERS.lorena.moves.special1;
    beginMove(s, f, { ...move, projectile: { ...move.projectile!, lifetime } });
    for (let t = 0; t < move.startup + 12; t++) stepMatch(s, idle, idle);
    const shot = s.projectiles[0];
    const wake = paint(s);
    assert.ok(wake.length);
    f.currentMove = null;
    f.state = 'IDLE';
    assert.deepEqual(paint(s), wake);
    shot.vx *= -1;
    assert.ok(paint(s).some(([op, x]) => op === 'scale' && x === -1));
    shot.framesLeft--;
    assert.notDeepEqual(paint(s), wake);
    s.projectiles.length = 0;
    assert.deepEqual(paint(s), []);
  }
});

test('hurricane wind follows the active window for each strength', () => {
  for (const button of ['a2L', 'a2M', 'a2H'] as const) {
    const s = ready('soy');
    const move = soySpecial(CHARACTERS.soy.moves.special2, button);
    beginMove(s, s.fighters[0], move);
    for (let t = 0; t <= move.startup + move.active; t++) {
      assert.equal(paint(s).length > 0, t >= move.startup && t < move.startup + move.active);
      stepMatch(s, idle, idle);
    }
  }
});

test('missed command grabs never draw a lift, and the double suplex pauses between slams', () => {
  for (const move of Object.values(CHARACTERS.damian.moves)) {
    if (!move.isSpecial || !move.isCommandGrab) continue;
    const s = ready('damian');
    beginMove(s, s.fighters[0], move);
    for (let t = 0; t < 64; t++) {
      assert.deepEqual(paint(s), []);
      stepMatch(s, idle, idle);
    }
  }
  const phase = (t: number) => throwPhase('doubleRussianSuplex', t);
  assert.equal(phase(25), -1);
  assert.equal(phase(30), 0);
  assert.equal(phase(34), undefined);
  assert.equal(phase(49), undefined);
  assert.equal(phase(50), -1);
  assert.equal(phase(56), 0);
  assert.equal(phase(65), undefined);
});
