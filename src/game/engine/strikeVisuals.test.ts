import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { STRIKE_STYLES } from '../strikeStyles';
import type { CharacterId } from '../types';
import { beginMove } from './commandParser';
import { ROUND_INTRO_FRAMES } from './constants';
import { BUTTON_LIST, createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const idle = createEmptyInput();

function ready(id: CharacterId, slot: 0 | 1, distance: number) {
  const opponent = id === 'damian' ? 'soy' : 'damian';
  const state = createMatchState(slot ? opponent : id, slot ? id : opponent, 'medium');
  for (let i = 0; i < ROUND_INTRO_FRAMES; i++) stepMatch(state, idle, idle);
  state.fighters[0].x = 480 - distance / 2;
  state.fighters[1].x = 480 + distance / 2;
  return state;
}

test('all fighters show the correct strike and strength on the contact tick in either facing', () => {
  for (const id of ['soy', 'damian', 'dylan', 'lorena'] as const) {
    for (const slot of [0, 1] as const) {
      for (const [index, button] of BUTTON_LIST.entries()) {
        const state = ready(id, slot, { soy: 110, damian: 90, dylan: 94, lorena: 88 }[id]);
        let contacts = 0;
        let trails = 0;
        for (let t = 0; t < 45; t++) {
          const input = t ? idle : { ...idle, [button]: true };
          stepMatch(state, slot ? idle : input, slot ? input : idle);
          assert.ok(!state.effects.some(fx => fx.kind.endsWith('Wake')));
          for (const trail of state.attackTrails) {
            if (trail.age || trail.kind === 'echo') continue;
            trails++;
            assert.equal(trail.kind, index < 3 ? 'punch' : 'kick');
            assert.equal(trail.slot, slot);
            assert.equal(trail.facing, slot ? -1 : 1);
            assert.ok((trail.x - state.fighters[slot].x) * trail.facing > 0);
            assert.equal(state.fighters[slot].stateFrame, state.fighters[slot].currentMove!.startup);
          }
          const flare = state.hitsparks.find(sp => sp.kind === 'flare' && sp.frame === 0);
          if (!flare) continue;
          contacts++;
          assert.ok(state.audioEvents.includes('hitLight') || state.audioEvents.includes('hitHeavy'));
          assert.equal(flare.attacker, id);
          assert.equal(flare.color, STRIKE_STYLES[id].primary);
          assert.equal(flare.strike, index < 3 ? 'punch' : 'kick');
          assert.equal(flare.tier, ['light', 'medium', 'heavy'][index % 3]);
          assert.equal(Math.cos(flare.angle), slot ? -1 : 1);
          assert.equal(state.hitsparks.some(sp => sp.kind === 'ring'), index % 3 === 2);
        }
        assert.equal(contacts, 1, id + ' ' + button);
        assert.equal(trails, 1, id + ' ' + button);
        assert.equal(state.attackTrails.length, 0);
        assert.equal(state.hitsparks.length, 0);
      }
    }
  }
});

test('the spinning pose history holds actual world coordinates and drains during hitstop', () => {
  for (const [id, move] of [
    ['soy', 'special2'], ['damian', 'spinningLariat'], ['damian', 'spinningClothesline'],
    ['dylan', 'special2'], ['lorena', 'special3'],
  ] as const) {
    const state = ready(id, 0, 420);
    const f = state.fighters[0];
    const data = CHARACTERS[id].moves[move]!;
    beginMove(state, f, data);
    const poses = [];
    for (let t = 0; t < data.startup + 4; t++) {
      stepMatch(state, idle, idle);
      poses.push([f.animId, f.animFrame, f.x, f.y, f.facing]);
      assert.ok(state.attackTrails.length <= 3);
      for (const trail of state.attackTrails) {
        assert.ok(trail.kind === 'echo');
        assert.deepEqual([trail.animId, trail.animFrame, trail.x, trail.y, trail.facing], poses[t - trail.age]);
      }
    }
    assert.ok(state.attackTrails.length > 0);
    state.hitstopFrames = 6;
    for (let i = 0; i < 6; i++) stepMatch(state, idle, idle);
    assert.equal(state.attackTrails.length, 0);
  }
});

test('rapid kicks emit once per extension even when contact holds a drawing', () => {
  for (const distance of [88, 350]) {
    const state = ready('lorena', 0, distance);
    const f = state.fighters[0];
    beginMove(state, f, CHARACTERS.lorena.moves.special2);
    const cells = [];
    for (let i = 0; i < 85; i++) {
      stepMatch(state, idle, idle);
      for (const trail of state.attackTrails) {
        if (!trail.age && trail.kind === 'kick') cells.push(f.animFrame);
      }
    }
    assert.deepEqual(cells, [5, 6, 7, 6, 5]);
  }
});

test('the uppercut streak follows the rising hand and fireball startup stays clear', () => {
  for (const id of ['special1', 'special3'] as const) {
    const state = ready('soy', 0, 350);
    const f = state.fighters[0];
    beginMove(state, f, CHARACTERS.soy.moves[id]!);
    const cells = new Set<number>();
    for (let i = 0; i < 40; i++) {
      stepMatch(state, idle, idle);
      for (const trail of state.attackTrails) {
        if (trail.age) continue;
        assert.equal(trail.kind, 'punch');
        assert.ok(trail.y < f.y - 240);
        assert.ok(!cells.has(f.animFrame));
        cells.add(f.animFrame);
      }
    }
    if (id === 'special1') assert.equal(cells.size, 0);
    else assert.ok(cells.has(3) && cells.size >= 2);
  }
});

test('heavy punches retain four distinct palettes and debris motion with the same particle budget', () => {
  const colors = new Set<string>();
  const gravity = new Set<number>();
  for (const id of ['soy', 'damian', 'dylan', 'lorena'] as const) {
    const state = ready(id, 0, 94);
    stepMatch(state, { ...idle, a1H: true }, idle);
    for (let t = 0; t < 25 && !state.hitsparks.length; t++) stepMatch(state, idle, idle);
    assert.equal(state.hitsparks.length, 29);
    const style = STRIKE_STYLES[id];
    assert.equal(state.fighters[1].hitFlashColor, style.flash);
    const shards = state.hitsparks.filter(sp => sp.kind === 'shard');
    assert.ok(shards.length > 0);
    for (const sp of shards) {
      assert.equal(sp.attacker, id);
      assert.ok(sp.color === style.primary || sp.color === style.secondary);
      gravity.add(sp.gravity);
    }
    colors.add(style.primary);
  }
  assert.equal(colors.size, 4);
  assert.equal(gravity.size, 4);
});

test('high and low guards turn the shield toward the attacker and reflect the spray', () => {
  for (const slot of [0, 1] as const) {
    for (const button of BUTTON_LIST) {
      const state = ready('damian', slot, 86);
      const move = CHARACTERS.damian.moves[button];
      for (let t = 0; t <= move.startup; t++) {
        const attack = t ? idle : { ...idle, [button]: true };
        const guard = t < move.startup - 1 ? idle :
          { ...idle, left: slot === 1, right: slot === 0, down: move.hitLevel === 'low' };
        stepMatch(state, slot ? guard : attack, slot ? attack : guard);
      }
      const shield = state.effects.find(fx => fx.kind === 'block');
      assert.ok(shield);
      assert.equal(shield.facing, slot ? -1 : 1);
      assert.ok(state.hitsparks.some(sp => sp.kind === 'streak'));
      for (const sp of state.hitsparks) {
        assert.equal(sp.tier, 'block');
        assert.equal(sp.attacker, undefined);
        if (sp.kind === 'flare') assert.deepEqual([sp.x, sp.y], [shield.x, shield.y]);
        else assert.ok(sp.vx * shield.facing < 0);
      }
    }
  }
});

test('a whiff leaves one short wake and a last-frame hit suppresses it', () => {
  for (const button of BUTTON_LIST) {
    for (const lateHit of [false, true]) {
      const state = ready('damian', 0, 350);
      const move = CHARACTERS.damian.moves[button];
      const last = move.startup + move.active - 1;
      const wakes = [];
      for (let t = 0; t < last + 12; t++) {
        if (lateHit && t === last) state.fighters[1].x = state.fighters[0].x + 86;
        stepMatch(state, t ? idle : { ...idle, [button]: true }, idle);
        if (t === last) assert.equal(state.hitsparks.length > 0, lateHit);
        for (const fx of state.effects) {
          if (!fx.frame && fx.kind.endsWith('Wake')) wakes.push([t, fx.kind]);
        }
      }
      assert.deepEqual(wakes, lateHit ? [] : [[last, button.startsWith('a1') ? 'punchWake' : 'kickWake']]);
      assert.ok(!state.effects.some(fx => fx.kind.endsWith('Wake')));
    }
  }
});
