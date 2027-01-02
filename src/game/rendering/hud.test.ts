import assert from 'node:assert/strict';
import test from 'node:test';
import { createMatchState } from '../engine/simulation';
import { registerComboHit } from '../matchFeedback';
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

test('each combo displays its own total and clears when the timer runs out', () => {
  const state = fight();
  const [a, b] = state.fighters;
  registerComboHit(a, 40, 0);
  registerComboHit(b, 38, 0);
  assert.ok(!render(state).text.some(label => label.endsWith(' DMG')));
  registerComboHit(a, 76, 0);
  registerComboHit(b, 67, 0);
  const damage = () => render(state).text.filter(label => label.endsWith(' DMG'));
  assert.deepEqual(damage(), ['116 DMG', '105 DMG']);
  a.comboTimer = 0;
  assert.deepEqual(damage(), ['105 DMG']);
  state.phase = 'ROUND_END';
  assert.deepEqual(damage(), []);
});

test('critical labels respect the strict threshold, coexist with HP and clear at round end', () => {
  const state = fight();
  const [a, b] = state.fighters;
  a.health = a.trailingHealth = a.maxHealth / 5;
  b.health = b.trailingHealth = 1;
  const warnings = () => render(state).text.filter(label => label === 'CRITICAL').length;
  assert.equal(warnings(), 1);
  a.health--;
  assert.equal(warnings(), 2);
  const { text, lowest } = render(state);
  assert.ok(text.includes('199/1000') && text.includes('1/1000'));
  assert.ok(lowest <= 90);
  b.health = 0;
  assert.equal(warnings(), 1);
  state.phase = 'ROUND_END';
  assert.equal(warnings(), 0);
});

test('HUD reuses one strip while gauges and combo timers advance, then refreshes changed readouts', () => {
  const state = fight();
  const [a, b] = state.fighters;
  const labels: string[] = [];
  const live: string[] = [];
  let redraws = 0;
  let allocations = 0;
  let scale = 1;
  function context(canvas: object, text: string[]) {
    return new Proxy({
      canvas,
      getTransform: () => ({ a: scale }),
      clearRect: () => { redraws++; },
      fillText: (label: string) => text.push(label),
      measureText: (label: string) => ({ width: label.length * 8 }),
      createLinearGradient: () => ({ addColorStop() {} }),
    }, {
      get: (target, key) => Reflect.get(target, key) ?? (() => {}),
    }) as unknown as CanvasRenderingContext2D;
  }
  const surface = {
    width: 960,
    ownerDocument: {
      fonts: { status: 'loaded' },
      createElement: () => {
        allocations++;
        return { getContext() { return context(this, labels); } };
      },
    },
  };
  const ctx = context(surface, live);
  const paint = () => drawHud(ctx, state, 'soy', false);
  paint();
  b.health -= 90;
  paint();
  assert.ok(labels.includes(`${b.health}/${b.maxHealth}`));
  b.trailingHealth -= 5;
  a.comboTimer = 40;
  a.comboCount = 2;
  state.frameCount++;
  paint();
  assert.ok(live.includes('HIT COMBO!'));
  assert.equal(redraws, 2);
  state.timerSeconds = 14;
  paint();
  assert.ok(labels.includes('14'));
  state.p1Rounds++;
  paint();
  state.roundNumber++;
  paint();
  assert.equal(redraws, 5);
  assert.equal(allocations, 1);
  scale = 1.5;
  surface.width = 1440;
  paint();
  assert.equal(allocations, 2);
  b.health = 1;
  b.criticalPulseFrame = state.frameCount;
  paint();
  assert.ok(live.includes('CRITICAL'));
  assert.equal(redraws, 6, 'heartbeat bypasses the cached strip');
  state.frameCount += 26;
  paint();
  assert.ok(labels.includes(`1/${b.maxHealth}`));
});
