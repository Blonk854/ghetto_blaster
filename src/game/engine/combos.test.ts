import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import type { CharacterId, InputState } from '../types';
import { canStrike, cancelAvailable } from './combos';
import { beginMove } from './commandParser';
import { GROUND_Y, ROUND_INTRO_FRAMES } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const idle = createEmptyInput();
const jab = { ...idle, a1L: true };
const medium = { ...idle, a1M: true };
const heavy = { ...idle, a1H: true };
const launcher = { ...heavy, down: true };

function bout(id: CharacterId = 'soy', target: CharacterId = 'damian', slot = 0, facing: 1 | -1 = 1) {
  const s = slot ? createMatchState(target, id, 'medium') : createMatchState(id, target, 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(s, idle, idle);
  const a = s.fighters[slot], b = s.fighters[1 - slot];
  a.x = 480 - facing * 45;
  b.x = 480 + facing * 45;
  a.facing = facing;
  b.facing = facing === 1 ? -1 : 1;
  function step(input = idle, defense = idle) {
    if (slot) stepMatch(s, defense, input);
    else stepMatch(s, input, defense);
  }
  function strike(input: InputState, defense = idle) {
    step(input, defense);
    for (let t = 0; t < 30 && !s.hitstopFrames; t++) step(idle, defense);
    assert.ok(s.hitstopFrames, 'expected contact');
    while (s.hitstopFrames) step();
  }
  return { s, a, b, step, strike };
}

for (const [id, target] of [
  ['soy', 'damian'], ['damian', 'lorena'], ['lorena', 'dylan'], ['dylan', 'soy'],
] as const) {
  test(`${id} can chain, launch and juggle twice from either side and either slot`, () => {
    for (const facing of [1, -1] as const) for (const slot of [0, 1]) {
      const { a, b, s, step } = bout(id, target, slot, facing);
      const route = [jab, medium, launcher, medium, heavy];
      const hits = [];
      let sent = 0, landings = 0;
      for (let t = 0; t < 175; t++) {
        const press = !sent || (s.hitstopFrames === 2 && a.comboCount === sent && sent < route.length);
        step(press ? route[sent++] : idle);
        if (a.comboFeedback?.hitFrame === s.frameCount) {
          const { scale, technique, damage } = a.comboFeedback;
          assert.equal(damage, b.maxHealth - b.health);
          hits.push([a.comboCount, scale, technique, b.recovery?.airHitsLeft]);
          if (a.comboCount >= 3) {
            assert.ok(b.y < GROUND_Y);
            assert.equal(canStrike(b), a.comboCount < 5);
          }
        }
        if (s.groundImpacts.some(fx => fx.age === 0)) landings++;
      }
      assert.deepEqual(hits, [
        [1, 100, undefined, undefined], [2, 90, 'chain', undefined], [3, 80, 'launcher', 2],
        [4, 70, 'juggle', 1], [5, 60, 'juggle', 0],
      ]);
      assert.equal(landings, 1);
      assert.equal(b.state, 'IDLE');
      assert.equal(b.y, GROUND_Y);
    }
  });
}

test('a link on the last tick of hitstun scales, the first free tick starts fresh even with a visible combo', () => {
  for (const stun of [2, 1]) {
    const { s, a, b, step, strike } = bout();
    strike(jab);
    const move = a.currentMove!;
    beginMove(s, a, move);
    a.stateFrame = move.startup - 1;
    b.stunFrames = stun;
    const hp = b.health;
    assert.ok(a.comboTimer > 0);
    step();
    assert.equal(hp - b.health, stun === 2 ? 38 : 42);
    assert.equal(a.comboCount, stun);
    assert.equal(a.comboFeedback?.technique, stun === 2 ? 'link' : undefined);
    assert.equal(a.comboFeedback?.damage, stun === 2 ? 80 : 42);
  }
});

test('normal cancels end after six live frames and never open on a block, miss or armoured hit', () => {
  for (const wait of [5, 6]) {
    const { a, step, strike } = bout();
    strike(jab);
    for (let i = 0; i < wait; i++) step();
    step(medium);
    assert.equal(a.currentMove?.id, wait === 5 ? 'a1M' : 'a1L');
  }
  for (const kind of ['block', 'miss', 'armour']) {
    const { s, a, b, step, strike } = bout();
    if (kind === 'miss') {
      b.x += 160;
      step(jab);
      for (let i = 0; i < 6; i++) step();
    } else {
      if (kind === 'armour') beginMove(s, b, CHARACTERS.damian.moves.special1);
      strike(jab, { ...idle, right: kind === 'block' });
    }
    assert.equal(a.cancelWindow?.kind, kind === 'block' ? 'block' : undefined);
    step(medium);
    assert.equal(a.currentMove?.id, 'a1L');
    assert.equal(a.comboCount, 0);
  }
});

test('a guarded special cancel must finish by frame three and perfect block closes the window', () => {
  for (const wait of [0, 1, 'perfect'] as const) {
    const { s, a, b, step, strike } = bout();
    if (wait === 'perfect') {
      beginMove(s, a, CHARACTERS.soy.moves.a1L);
      a.stateFrame = a.currentMove!.startup - 1;
      strike(idle, { ...idle, right: true });
      assert.equal(b.defenseFeedback?.kind, 'perfectBlock');
      assert.equal(cancelAvailable(a), false);
    } else {
      strike(jab, { ...idle, right: true });
      if (wait) step();
    }
    step({ ...idle, down: true });
    step({ ...idle, down: true, right: true });
    step({ ...medium, right: true });
    assert.equal(a.currentMove?.id, wait === 0 ? 'special1' : 'a1L');
  }
});

test('a raw crouching heavy launches a jumper but leaves a standing opponent grounded', () => {
  for (const airborne of [true, false]) {
    const { a, b, strike } = bout();
    if (airborne) {
      b.state = 'JUMP';
      b.y = GROUND_Y - 64;
    }
    strike(launcher);
    assert.equal(a.comboFeedback?.technique, airborne ? 'launcher' : undefined);
    assert.equal(b.state, airborne ? 'KNOCKDOWN' : 'HITSTUN');
    assert.equal(b.recovery?.airHitsLeft, airborne ? 2 : undefined);
    assert.equal(b.y < GROUND_Y, airborne);
  }
});

test('an owned projectile cannot turn a blocked special cancel into a normal', () => {
  const { s, a, step, strike } = bout();
  strike(jab, { ...idle, right: true });
  s.projectiles.push({
    id: 1, ownerSlot: 0, x: 800, y: 400, vx: 5, radius: 10, framesLeft: 60,
    damage: 80, chipDamage: 10, hitstun: 15, blockstun: 10,
    color: '#34D399', coreColor: '#FFF', secondaryColor: '#A7F3D0',
  });
  step({ ...idle, down: true });
  step({ ...idle, down: true, right: true });
  step({ ...medium, right: true });
  assert.equal(a.currentMove?.id, 'a1L');
  assert.equal(a.canceledInto, undefined);
});

test('an early heavy ends a juggle and an unused juggle expires on landing', () => {
  for (const finish of [true, false]) {
    const { b, step, strike } = bout();
    strike(jab);
    strike(launcher);
    assert.equal(b.recovery?.airHitsLeft, 2);
    if (finish) {
      strike(heavy);
      assert.ok(b.y < GROUND_Y);
      assert.equal(canStrike(b), false);
    }
    for (let i = 0; i < 50 && b.y < GROUND_Y; i++) step();
    assert.equal(b.y, GROUND_Y);
    assert.equal(b.recovery?.airHitsLeft, 0);
    assert.equal(canStrike(b), false);
  }
});
