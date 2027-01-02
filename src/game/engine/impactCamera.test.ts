import assert from 'node:assert/strict';
import test from 'node:test';
import { createMatchCamera, resetMatchCamera, stepMatchCamera } from './camera';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { impactView } from './impactCamera';
import { createEmptyInput } from './inputs';
import {
  createScreenShakeState, getScreenShakeOffset, stepScreenShake,
  triggerDamageScreenShake, triggerScreenShakePreset,
} from './screenShake';
import { createMatchState, stepMatch } from './simulation';

const idle = createEmptyInput();

test('impact recoil mirrors the blow independently of the clock and settles without a final jump', () => {
  const a = createScreenShakeState();
  const b = createScreenShakeState();
  for (let i = 0; i < 73; i++) stepScreenShake(b);
  triggerDamageScreenShake(a, { damage: 126, category: 'heavy', directionX: 1 });
  triggerDamageScreenShake(b, { damage: 126, category: 'heavy', directionX: -1 });
  const first = getScreenShakeOffset(a);
  assert.ok(first.x > 6 && first.x > first.y);
  while (a.framesLeft) {
    const pos = getScreenShakeOffset(a);
    const mirror = getScreenShakeOffset(b);
    assert.equal(pos.x, -mirror.x);
    assert.equal(pos.y, mirror.y);
    if (a.framesLeft === 1) assert.ok(Math.hypot(pos.x, pos.y) < 0.1);
    stepScreenShake(a);
    stepScreenShake(b);
  }
  assert.deepEqual(getScreenShakeOffset(a), { x: 0, y: 0 });
});

test('taps, blocks and armour recoil without a zoom and a weaker hit cannot interrupt a heavy blow', () => {
  const s = createMatchState('soy', 'damian', 'medium');
  s.phase = 'FIGHTING';
  const cam = createMatchCamera(s);
  for (const kind of ['tap', 'block', 'armor', 'heavy'] as const) {
    stepScreenShake(s.shake);
    if (kind === 'tap') triggerScreenShakePreset(s.shake, kind);
    else triggerDamageScreenShake(s.shake, { damage: 130, category: kind });
    stepMatchCamera(cam, s);
    const view = impactView(cam, s)!;
    assert.equal(s.shake.kind, kind);
    assert.equal(view.scale > 1, kind === 'heavy');
    assert.equal(impactView(cam, s, true), undefined);
  }
  triggerScreenShakePreset(s.shake, 'tap');
  assert.equal(s.shake.kind, 'heavy');
});

test('a winning blow uses presentation ticks during slow motion and leaves no residual motion after reset', () => {
  const s = createMatchState('soy', 'lorena', 'medium');
  s.phase = 'FIGHTING';
  s.fighters[0].x = 400;
  s.fighters[1].x = 560;
  const cam = createMatchCamera(s);
  const base = [cam.x, cam.y, cam.zoom];
  triggerScreenShakePreset(s.shake, 'winningBlow');
  const zoom = [];
  for (let i = 0; i < 32; i++) {
    stepMatchCamera(cam, s);
    zoom.push(impactView(cam, s)?.scale ?? 1);
  }
  assert.ok(zoom[0] < zoom[4] && zoom[4] > 1.1);
  assert.ok(zoom[16] < zoom[4] && zoom[16] > 1);
  assert.equal(zoom[28], 1);
  assert.deepEqual([cam.x, cam.y, cam.zoom], base);
  resetMatchCamera(cam, s);
  assert.equal(cam.impact, undefined);
});

test('impact framing keeps the stage covered, fighters in view at both walls and high launches wide', () => {
  for (const positions of [[ARENA_LEFT, 212], [745, ARENA_RIGHT], [ARENA_LEFT, ARENA_RIGHT]]) {
    const s = createMatchState('dylan', 'soy', 'medium');
    s.phase = 'FIGHTING';
    s.fighters.forEach((f, i) => { f.x = positions[i]; });
    const cam = createMatchCamera(s);
    triggerScreenShakePreset(s.shake, 'winningBlow');
    for (let i = 0; i < 20; i++) {
      stepMatchCamera(cam, s);
      const view = impactView(cam, s)!;
      const screen = (x: number) => (480 + (x - cam.x) * cam.zoom) * view.scale + view.x;
      assert.ok(screen(0) < 0.001 && screen(960) > 959.999);
      assert.ok(screen(positions[0]) >= 47.99 && screen(positions[1]) <= 912.01);
      assert.ok((270 + (GROUND_Y - cam.y) * cam.zoom) * view.scale + view.y <= 528.01);
    }
    s.fighters[1].y -= 100;
    assert.equal(impactView(cam, s)?.scale, 1);
  }
});

test('the double suplex focuses both ground impacts and reserves the KO for the second slam', () => {
  const s = createMatchState('damian', 'dylan', 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(s, idle, idle);
  s.fighters[0].x = 260;
  s.fighters[1].x = 337;
  s.fighters[1].health = 1;
  const cam = createMatchCamera(s);
  const events = [];
  for (let i = 0; i < 140; i++) {
    const d = [4, 1, 2, 3, 6][i];
    stepMatch(s, { ...idle, left: d === 4 || d === 1, down: d <= 3, right: d === 3 || d === 6, a2H: i === 4 }, idle);
    stepMatchCamera(cam, s);
    if (s.audioEvents.includes('grab')) events.push(s.shake.kind);
    if (!s.audioEvents.includes('slam')) continue;
    events.push(s.shake.kind);
    assert.equal(cam.impact?.x, s.groundImpacts[0].x);
    assert.equal(cam.impact?.y, GROUND_Y);
    assert.equal(impactView(cam, s)?.finish, s.audioEvents.includes('ko'));
    assert.ok(getScreenShakeOffset(s.shake).y > 9);
  }
  assert.deepEqual(events, ['grab', 'groundSlam', 'slamKO']);
});
