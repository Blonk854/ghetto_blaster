import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import type { CharacterId, MatchState } from '../types';
import { beginMove } from './commandParser';
import { ROUND_INTRO_FRAMES } from './constants';
import { spawnHitsparkBurst } from './hitsparks';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const idle = createEmptyInput();
const shots = { soy: 'wave', dylan: 'disc', lorena: 'ki' } as const;
const shooters = Object.keys(shots) as (keyof typeof shots)[];

function ready(a: CharacterId, b: CharacterId, gap: number) {
  const s = createMatchState(a, b, 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(s, idle, idle);
  s.fighters[0].x = 480 - gap / 2;
  s.fighters[1].x = 480 + gap / 2;
  return s;
}

function special(s: MatchState, slot: 0 | 1) {
  const f = s.fighters[slot];
  beginMove(s, f, CHARACTERS[f.charId].moves.special1);
}

function newFlares(s: MatchState) {
  return s.hitsparks.filter(p => p.kind === 'flare' && p.frame === 0 && p.collision);
}

test('all nine clashes keep the incoming colours on their side regardless of launch order', () => {
  for (const left of shooters) for (const right of shooters) {
    const s = ready(left, right, 500);
    special(s, 0);
    special(s, 1);
    let count = 0;
    for (let i = 0; i < 90; i++) {
      stepMatch(s, idle, idle);
      const flares = newFlares(s);
      assert.equal(flares.length, Number(s.audioEvents.includes('projectileClash')));
      if (!flares.length) continue;
      count++;
      const fx = flares[0].collision;
      assert.ok(fx?.kind === 'clash');
      assert.equal(fx.left.kind, shots[left]);
      assert.equal(fx.right.kind, shots[right]);
      assert.equal(s.projectiles.length, 0);
      for (const p of s.hitsparks) {
        const owner = p.vx < 0 ? left : right;
        if (p.kind === 'streak') assert.equal(p.color, CHARACTERS[owner].moves.special1.projectile!.color);
        if (p.kind === 'shard') assert.equal(p.discFragment, owner === 'dylan');
      }
    }
    assert.equal(count, 1);
    assert.equal(s.hitsparks.length, 0);
  }
});

test('hits and guards retain the shot identity in either direction without replaying during hitstop', () => {
  for (const shooter of shooters) for (const slot of [0, 1] as const) for (const guard of [false, true]) {
    const s = ready(slot ? 'damian' : shooter, slot ? shooter : 'damian', 345);
    special(s, slot);
    let count = 0;
    for (let i = 0; i < 80; i++) {
      const input = { ...idle, down: guard, left: guard && slot === 1, right: guard && slot === 0 };
      stepMatch(s, slot ? input : idle, slot ? idle : input);
      for (const flare of newFlares(s)) {
        count++;
        const fx = flare.collision;
        assert.ok(fx?.kind === 'projectile');
        assert.equal(fx.shot.kind, shots[shooter]);
        assert.equal(fx.facing, slot ? -1 : 1);
        assert.equal(flare.tier, guard ? 'block' : 'special');
        assert.ok(s.audioEvents.includes(guard ? 'block' : 'hitHeavy'));
        assert.equal(s.hitsparks.some(p => p.discFragment), shooter === 'dylan');
        if (guard) assert.ok(s.hitsparks.filter(p => p.kind === 'streak').every(p => p.vx * fx.facing < 0));
      }
    }
    assert.equal(count, 1);
    assert.equal(s.hitsparks.length, 0);
  }
});

test('armour streaks stay on the incoming side at both extremes of the random spread', t => {
  let sample = 0;
  t.mock.method(Math, 'random', () => sample);
  for (const facing of [1, -1] as const) {
    for (sample of [0, 1 - Number.EPSILON]) {
      const s = ready('soy', 'damian', 120);
      spawnHitsparkBurst(s, 'armor', 480, 340, facing, undefined, false, undefined,
        { kind: 'armor', facing, heavy: true });
      const streaks = s.hitsparks.filter(p => p.kind === 'streak');
      assert.ok(streaks.length > 0 && streaks.every(p => p.vx * facing < 0));
    }
  }
});

test('armour responds to the contact strength and sends sparks back toward the attacker', () => {
  for (const [button, gap, start] of [['a1L', 143, 0], ['a2H', 174, 5], ['special1', 347, 30]] as const) {
    const shooter = button === 'special1' ? 'lorena' : 'soy';
    const s = ready(shooter, 'damian', gap);
    beginMove(s, s.fighters[0], CHARACTERS[shooter].moves[button]);
    let count = 0;
    for (let i = 0; i < start + 25; i++) {
      if (i === start) special(s, 1);
      stepMatch(s, idle, idle);
      for (const flare of newFlares(s)) {
        count++;
        const fx = flare.collision;
        assert.ok(fx?.kind === 'armor');
        assert.equal(fx.heavy, button !== 'a1L');
        assert.equal(fx.shot?.kind, button === 'special1' ? 'ki' : undefined);
        assert.ok(s.audioEvents.includes('armor'));
        assert.equal(s.fighters[1].state, 'ATTACK');
        assert.ok(s.hitsparks.filter(p => p.kind === 'streak').every(p => p.vx < 0));
      }
    }
    assert.equal(count, 1);
  }
});
