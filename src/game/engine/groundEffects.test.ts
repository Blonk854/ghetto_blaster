import assert from 'node:assert/strict';
import test from 'node:test';
import type { CharacterId } from '../types';
import { ARENA_RIGHT, GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { IMPACT_FRAMES } from './groundEffects';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const idle = createEmptyInput();
function ready(left: CharacterId, right: CharacterId, distance = 77) {
  const s = createMatchState(left, right, 'medium');
  for (let t = 0; t < ROUND_INTRO_FRAMES; t++) stepMatch(s, idle, idle);
  s.fighters[0].x = 390;
  s.fighters[1].x = 390 + distance;
  return s;
}

test('throw arcs sample the lifted fighter and clear on the slam for all four throwers', () => {
  for (const id of ['soy', 'damian', 'dylan', 'lorena'] as const) {
    const s = ready(id, id === 'damian' ? 'soy' : 'damian');
    const target = s.fighters[1];
    let longest = 0;
    let slams = 0;
    for (let t = 0; t < 100; t++) {
      const button = id === 'damian' ? 'a2M' : 'a1M';
      stepMatch(s, t ? idle : { ...idle, right: true, [button]: true }, idle);
      const path = s.throwPaths[1];
      longest = Math.max(longest, path.length);
      assert.equal(s.throwPaths[0].length, 0);
      if (path.length) {
        assert.ok(target.y < GROUND_Y);
        assert.deepEqual(path[path.length - 1], { x: target.x, y: target.y });
      }
      const fresh = s.groundImpacts.find(fx => fx.age === 0);
      assert.equal(!!fresh, s.audioEvents.includes('slam'), id);
      if (fresh) {
        slams++;
        assert.equal(path.length, 0);
        assert.equal(fresh.kind, 'slam');
        assert.equal(fresh.slot, 1);
        assert.equal(fresh.x, target.x);
      }
    }
    assert.ok(longest >= 3 && longest <= 9, id);
    assert.equal(slams, 1);
    assert.equal(s.groundImpacts.length, 0);
  }
});

test('a sweep hits the floor once on the painted back contact in either fall sequence', () => {
  for (const id of ['soy', 'damian', 'dylan', 'lorena'] as const) {
    const s = ready(id, 'lorena', 100);
    let falls = 0;
    for (let t = 0; t < 95; t++) {
      stepMatch(s, idle, { ...idle, down: t < 24, a2H: t === 8 });
      const fresh = s.groundImpacts.find(fx => !fx.age);
      assert.equal(!!fresh, s.audioEvents.includes('bodyFall'));
      if (fresh) {
        falls++;
        assert.equal(fresh.slot, 0);
        assert.equal(fresh.kind, 'bodyFall');
        assert.equal(s.fighters[0].animFrame, id === 'soy' ? 2 : 3);
      }
      assert.equal(s.throwPaths[0].length, 0);
    }
    assert.equal(falls, 1);
  }
});

test('both double suplex contacts get distinct origins, including a finishing throw', () => {
  for (const knockout of [false, true]) {
    const s = ready('damian', 'dylan');
    if (knockout) s.fighters[1].health = 1;
    const origins = [];
    for (let t = 0; t < 130; t++) {
      const d = [4, 1, 2, 3, 6][t];
      stepMatch(s, { ...idle, left: d === 4 || d === 1, down: d <= 3, right: d === 3 || d === 6, a2H: t === 4 }, idle);
      const fresh = s.groundImpacts.find(fx => !fx.age);
      assert.equal(!!fresh, s.audioEvents.includes('slam'));
      if (!fresh) continue;
      assert.equal(fresh.knockout, knockout);
      assert.equal(fresh.x, fresh.skidX);
      assert.equal(fresh.x, s.fighters[1].x);
      origins.push(fresh.x);
    }
    assert.equal(origins.length, 2);
    assert.notEqual(origins[0], origins[1]);
  }
});

test('skids track actual KO travel up to a wall and impacts expire even in hitstop', () => {
  const s = ready('soy', 'lorena');
  const f = s.fighters[1];
  s.phase = 'ROUND_END';
  Object.assign(f, { health: 0, state: 'KNOCKDOWN', animId: 'knockdown', pendingFall: 'bodyFall',
    x: ARENA_RIGHT - 12, y: GROUND_Y - 1, vx: 10, vy: 4 });
  stepMatch(s, idle, idle);
  const fx = s.groundImpacts[0];
  assert.ok(fx.knockout);
  assert.equal(fx.x, ARENA_RIGHT - 6);
  for (let i = 0; i < 4; i++) stepMatch(s, idle, idle);
  assert.ok(f.vx > 0);
  assert.equal(fx.skidX, ARENA_RIGHT);
  assert.equal(fx.x, ARENA_RIGHT - 6);
  s.hitstopFrames = IMPACT_FRAMES;
  for (let i = 0; i < IMPACT_FRAMES; i++) stepMatch(s, idle, idle);
  assert.equal(s.groundImpacts.length, 0);
});

test('regular jump landings leave no slam or throw effects', () => {
  const s = ready('soy', 'lorena', 300);
  for (let t = 0; t < 90; t++) {
    stepMatch(s, { ...idle, up: t === 0 }, idle);
    assert.deepEqual(s.throwPaths, [[], []]);
    assert.equal(s.groundImpacts.length, 0);
  }
});
