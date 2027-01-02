import assert from 'node:assert/strict';
import test from 'node:test';
import type { CharacterId, MatchState } from '../types';
import { ARENA_LEFT, GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const idle = createEmptyInput();
const left = { ...idle, left: true };
const right = { ...idle, right: true };
const roster = ['soy', 'damian', 'dylan', 'lorena'] as const;

function ready(id: CharacterId) {
  const s = createMatchState(id, id, 'medium');
  for (let t = 0; t < ROUND_INTRO_FRAMES; t++) stepMatch(s, idle, idle);
  return s;
}

function fresh(s: MatchState) {
  return s.effects.filter(fx => fx.contact && fx.frame === 0);
}

test('walking contacts follow both painted soles, mirrored on each side and locked to the floor', () => {
  for (const id of roster) {
    for (const forward of [true, false]) {
      const s = ready(id);
      const marks = new Set<number>();
      for (let t = 0; t < 36; t++) {
        stepMatch(s, forward ? right : left, forward ? left : right);
        const feet = fresh(s);
        assert.deepEqual(feet.map(fx => fx.contact?.slot), s.movementSources);
        if (!feet.length) continue;
        assert.equal(feet.length, 2);
        assert.equal(feet[0].contact?.kind, 'step');
        assert.equal(feet[0].y, GROUND_Y);
        const offset = feet[0].x - s.fighters[0].x;
        assert.ok(Math.abs(offset + feet[1].x - s.fighters[1].x) < 1e-6);
        marks.add(Math.round(offset));
        const x = feet[0].x;
        stepMatch(s, forward ? right : left, forward ? left : right);
        assert.equal(feet[0].x, x);
      }
      assert.equal(marks.size, 2, id);
    }
  }
});

test('a real reversal and stop each brake once, with no skid on the wall or across hitstop', () => {
  const s = ready('soy');
  for (let t = 0; t < 14; t++) stepMatch(s, right, idle);
  stepMatch(s, left, idle);
  assert.equal(fresh(s)[0].contact?.kind, 'pivot');
  assert.equal(fresh(s)[0].contact?.direction, 1);
  for (let t = 0; t < 14; t++) stepMatch(s, left, idle);
  stepMatch(s, idle, idle);
  assert.equal(fresh(s)[0].contact?.kind, 'stop');
  assert.equal(fresh(s)[0].contact?.direction, -1);
  s.fighters[0].x = ARENA_LEFT;
  for (let t = 0; t < 36; t++) {
    stepMatch(s, left, idle);
    assert.equal(fresh(s).length, 0);
  }
  stepMatch(s, idle, idle);
  assert.equal(s.effects.length, 0);
  for (let t = 0; t < 16; t++) stepMatch(s, right, idle);
  s.hitstopFrames = 3;
  for (let t = 0; t < 5; t++) {
    stepMatch(s, idle, idle);
    assert.equal(fresh(s).length, 0);
  }
});

test('simultaneous takeoffs and landings preserve travel direction through velocity reset', () => {
  for (const id of roster) {
    const s = ready(id);
    // Leave room for two full traveling jumps without pushbox contact.
    s.fighters[0].x = 140;
    s.fighters[1].x = 820;
    stepMatch(s, { ...right, up: true }, { ...left, up: true });
    assert.deepEqual(fresh(s).map(fx => fx.contact?.kind), ['jump', 'jump']);
    let landed = 0;
    for (let t = 0; t < 80; t++) {
      stepMatch(s, idle, idle);
      for (const fx of fresh(s)) {
        const slot = fx.contact!.slot;
        assert.equal(fx.contact!.kind, 'land');
        assert.equal(fx.contact!.direction, slot ? -1 : 1);
        assert.equal(s.fighters[slot].vx, 0);
        assert.equal(fx.x, s.fighters[slot].x);
        assert.equal(s.groundImpacts.length, 0);
        landed++;
      }
    }
    assert.equal(landed, 2, id);
    assert.equal(s.effects.length, 0);
  }
});

test('wall catch and release have separate bursts anchored at the same sole', () => {
  const s = ready('lorena');
  s.fighters[0].x = 120;
  stepMatch(s, { ...left, up: true }, idle);
  for (let t = 0; t < 14; t++) stepMatch(s, idle, idle);
  stepMatch(s, { ...idle, up: true }, idle);
  const [catchFx] = fresh(s);
  assert.equal(catchFx.contact?.kind, 'wallJump');
  for (let t = 0; t < 6; t++) stepMatch(s, idle, idle);
  const [kick] = fresh(s);
  assert.equal(kick.contact?.kind, 'wallPush');
  assert.equal(kick.x, catchFx.x);
  assert.equal(kick.y, catchFx.y);
});


test('a wakeup plants the feet once without replaying the fall', () => {
  for (const id of roster) {
    const s = ready(id);
    const f = s.fighters[0];
    f.state = 'KNOCKDOWN';
    f.stunFrames = 1;
    let plants = 0;
    for (let t = 0; t < 32; t++) {
      stepMatch(s, idle, idle);
      const marks = fresh(s);
      assert.equal(marks.length, s.audioEvents.includes('footPlant') ? 1 : 0);
      if (!marks.length) continue;
      assert.equal(marks[0].contact?.kind, 'footPlant');
      assert.equal(marks[0].y, GROUND_Y);
      assert.equal(s.groundImpacts.length, 0);
      plants++;
    }
    assert.equal(plants, 1, id);
  }
});

test('a jump into the wall settles in place without a false directional skid', () => {
  const s = ready('dylan');
  s.fighters[0].x = ARENA_LEFT;
  stepMatch(s, { ...left, up: true }, idle);
  for (let t = 0; t < 60; t++) {
    stepMatch(s, idle, idle);
    const [fx] = fresh(s);
    if (!fx) continue;
    assert.equal(fx.contact?.kind, 'land');
    assert.equal(fx.contact?.direction, 0);
    assert.equal(fx.x, ARENA_LEFT);
    return;
  }
  assert.fail('no landing');
});
