import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { COUNTER_FRAMES } from '../matchFeedback';
import type { CharacterId, InputState, MatchState } from '../types';
import { beginMove } from './commandParser';
import { ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const idle = createEmptyInput();
const back = { ...idle, right: true };
const low = { ...back, down: true };

function advance(s: MatchState, frames: number, guard: InputState = idle) {
  for (let t = 0; t < frames; t++) stepMatch(s, idle, guard);
}

function fight(left: CharacterId, right: CharacterId, gap = 108) {
  const s = createMatchState(left, right, 'medium');
  advance(s, ROUND_INTRO_FRAMES);
  s.fighters[0].x = 480 - gap / 2;
  s.fighters[1].x = 480 + gap / 2;
  return s;
}

test('perfect block includes contact and two prior ticks, with the same hitstop on either side', () => {
  const punch = CHARACTERS.soy.moves.a1M;
  for (const mirror of [true, false]) for (const early of [0, 1, 2, 3]) {
    const s = mirror ? fight('lorena', 'soy') : fight('soy', 'lorena');
    const [a, b] = mirror ? [...s.fighters].reverse() : s.fighters;
    beginMove(s, a, punch);
    advance(s, punch.startup - early - 1);
    for (let i = 0; i <= early; i++) {
      stepMatch(s, mirror ? { ...idle, left: true } : idle, mirror ? idle : back);
    }
    const perfect = early < 3;
    assert.equal(b.state, 'BLOCK_STAND');
    assert.equal(b.stunFrames, punch.blockstun - (perfect ? 4 : 0));
    assert.equal(s.hitstopFrames, punch.hitstop - 2);
    assert.equal(s.audioEvents.includes('perfectBlock'), perfect);
    assert.equal(s.effects.some(fx => fx.perfectBlock), perfect);
    assert.equal(b.defenseFeedback?.hitFrame, perfect ? s.frameCount : undefined);
    if (perfect) {
      assert.equal(s.audioPositions[s.audioEvents.indexOf('perfectBlock')], s.audioPositions[s.audioEvents.indexOf('block')]);
      advance(s, COUNTER_FRAMES);
      assert.equal(b.defenseFeedback, undefined);
    }
  }
});

test('the earlier recovery lets Dylan punish a medium punch with a buffered jab', () => {
  for (const perfect of [false, true]) {
    const s = fight('soy', 'dylan');
    const [a, b] = s.fighters;
    const punch = CHARACTERS.soy.moves.a1M;
    beginMove(s, a, punch);
    // Down-Back keeps the held guard at the same distance as the timed one.
    advance(s, punch.startup - 1, perfect ? idle : low);
    stepMatch(s, idle, back);
    advance(s, s.hitstopFrames + b.stunFrames - 2);
    stepMatch(s, idle, { ...idle, a1L: true });
    advance(s, 1 + CHARACTERS.dylan.moves.a1L.startup);
    assert.equal(b.counterFeedback?.kind, perfect ? 'punish' : undefined);
    assert.equal(a.maxHealth - a.health, perfect ? 48 : 40);
  }
});

test('only a timed guard survives lethal projectile chip, evaluated on arrival', () => {
  for (const perfect of [false, true]) {
    const s = fight('soy', 'lorena', 310);
    const [a, b] = s.fighters;
    b.health = b.trailingHealth = 1;
    beginMove(s, a, CHARACTERS.soy.moves.special1);
    advance(s, 24);
    assert.equal(s.projectiles.length, 1);
    advance(s, 3, perfect ? idle : low);
    advance(s, 2, back);
    assert.equal(s.projectiles.length, 0);
    assert.equal(b.health, perfect ? 1 : 0);
    assert.equal(s.phase, perfect ? 'FIGHTING' : 'ROUND_END');
    assert.equal(s.audioEvents.includes('perfectBlock'), perfect);
  }
});

test('each kick needs its own fresh press, even during continuous blockstun', () => {
  for (const retime of [true, false]) {
    const s = fight('lorena', 'damian', 90);
    const [a, b] = s.fighters;
    beginMove(s, a, CHARACTERS.lorena.moves.special2);
    let perfect = 0;
    for (let t = 1; t <= 41; t++) {
      stepMatch(s, idle, t >= 5 && (!retime || (t - 5) % 9 === 0) ? low : idle);
      if (s.audioEvents.includes('perfectBlock')) perfect++;
    }
    assert.equal(a.moveHitCount, 5);
    assert.equal(perfect, retime ? 5 : 1);
    assert.equal(b.maxHealth - b.health, retime ? 0 : 16);
    assert.equal(a.comboCount, 0);
  }
});

test('a missed tap needs ten live ticks to rearm, and a height switch cannot refresh it', () => {
  for (const retry of [2, 9, 10, 'switch'] as const) {
    const s = fight('soy', 'dylan');
    const [a, b] = s.fighters;
    const punch = CHARACTERS.soy.moves.a1M;
    stepMatch(s, idle, low);
    if (retry === 'switch') advance(s, 3, low);
    else advance(s, retry - 1);
    beginMove(s, a, punch);
    a.stateFrame = punch.startup - 1;
    stepMatch(s, idle, back);
    assert.equal(b.state, 'BLOCK_STAND');
    assert.equal(s.audioEvents.includes('perfectBlock'), retry === 10);
  }
});

test('held guard can rise into an overhead and change height during recoil without resetting stun', () => {
  const s = fight('soy', 'lorena');
  const [a, b] = s.fighters;
  const overhead = { ...CHARACTERS.soy.moves.a1M, hitLevel: 'overhead' as const };
  beginMove(s, a, overhead);
  advance(s, overhead.startup - 1, low);
  stepMatch(s, idle, back);
  assert.equal(b.state, 'BLOCK_STAND');
  assert.equal(b.stunFrames, overhead.blockstun);
  advance(s, s.hitstopFrames);
  stepMatch(s, idle, low);
  assert.equal(b.animId, 'blockCrouch');
  stepMatch(s, idle, back);
  assert.equal(b.animId, 'blockStand');
  assert.equal(b.stunFrames, overhead.blockstun - 2);
  assert.equal(b.defenseFeedback, undefined);
});

test('a press during hitstop keeps its full window and can cover only one simultaneous contact', () => {
  const s = fight('soy', 'damian');
  const [a, b] = s.fighters;
  const punch = CHARACTERS.soy.moves.a1M;
  beginMove(s, a, punch);
  advance(s, punch.startup - 3);
  s.hitstopFrames = 6;
  advance(s, 6, back);
  advance(s, 2, back);
  s.projectiles.push({
    id: 1, ownerSlot: 0, x: b.x, y: b.y - 85, vx: 1, radius: 12,
    damage: 45, chipDamage: 7, hitstun: 14, blockstun: 11, framesLeft: 8,
    color: '#fff', coreColor: '#fff',
  });
  stepMatch(s, idle, back);
  assert.equal(s.audioEvents.filter(cue => cue === 'block').length, 2);
  assert.equal(s.audioEvents.filter(cue => cue === 'perfectBlock').length, 1);
  assert.equal(b.maxHealth - b.health, 7);
  assert.equal(b.stunFrames, 11);
});

test('a fresh guard does not defeat a command grab', () => {
  const s = fight('damian', 'dylan', 90);
  const [a, b] = s.fighters;
  const grab = CHARACTERS.damian.moves.special3;
  assert.ok(grab?.isCommandGrab);
  beginMove(s, a, grab);
  advance(s, grab.startup - 1);
  stepMatch(s, idle, back);
  assert.ok(b.bodyToss);
  assert.equal(b.maxHealth - b.health, grab.damage);
  assert.equal(b.defenseFeedback, undefined);
});
