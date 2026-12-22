import assert from 'node:assert/strict';
import test from 'node:test';
import { createMatchState } from '../engine/simulation';
import type { MatchState } from '../types';
import { drawHud } from './hud';

/** Records text and the lowest point of every shape drawn outside the combo's own transform. */
function render(state: MatchState, bannerBelow = false) {
  const text: string[] = [];
  let depth = 0;
  let moved = Infinity;
  let lowest = 0;
  const track = (y: number) => {
    if (depth < moved) lowest = Math.max(lowest, y);
  };
  const methods: Record<string, (...args: never[]) => unknown> = {
    save: () => { depth++; },
    restore: () => { depth--; if (depth < moved) moved = Infinity; },
    translate: () => { moved = Math.min(moved, depth); },
    moveTo: (_x: number, y: number) => track(y),
    lineTo: (_x: number, y: number) => track(y),
    fillText: (value: string, _x: number, y: number) => { text.push(value); track(y); },
    measureText: (value: string) => ({ width: value.length * 8 }),
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (target, key: string) => target[key] ?? methods[key] ?? (() => {}),
  });
  drawHud(ctx as unknown as CanvasRenderingContext2D, state, 'detroit', bannerBelow);
  assert.equal(depth, 0, 'canvas state is balanced');
  return { text, lowest };
}

function fight(isDemo = false) {
  const state = createMatchState('soy', 'dylan', 'medium', isDemo);
  state.phase = 'FIGHTING';
  return state;
}

test('HUD shows both fighters, exact health, clock and round', () => {
  const state = fight();
  state.timerSeconds = 7;
  state.fighters[0].health = 679.4;
  state.fighters[1].health = -5;
  const { text } = render(state);
  for (const label of ['P1', 'BIG SOY', '680/1000', 'CPU', 'RUDE DYLAN', '0/1000', '07', 'ROUND 1']) {
    assert.ok(text.includes(label), `missing ${label}`);
  }
});

test('HUD stays above the fighters\' raised hands', () => {
  for (const round of [1, 3]) {
    const state = fight();
    state.roundNumber = round;
    assert.ok(render(state).lowest <= 90);
  }
});

test('HUD labels the deciding round and CPU demos', () => {
  const state = fight(true);
  state.roundNumber = 3;
  const { text } = render(state);
  for (const label of ['CPU 1', 'CPU 2', 'DEMO · FINAL ROUND']) assert.ok(text.includes(label), `missing ${label}`);
});

test('Combo callout needs two hits and yields to result banners', () => {
  const state = fight();
  const attacker = state.fighters[1];
  attacker.comboTimer = 30;
  attacker.comboCount = 1;
  assert.ok(!render(state).text.includes('HIT COMBO!'));
  attacker.comboCount = 3;
  assert.ok(render(state).text.includes('HIT COMBO!'));
  assert.ok(!render(state, true).text.includes('HIT COMBO!'));
  state.phase = 'ROUND_END';
  assert.ok(!render(state).text.includes('HIT COMBO!'));
});
