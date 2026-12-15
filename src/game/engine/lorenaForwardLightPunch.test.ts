import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS } from '../characters';
import { animationFor, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { getWorldBox } from './combatHelpers';
import { createMatchState, stepMatch } from './simulation';
import { createEmptyInput } from './inputs';

function makeFightingFixture(facing: 1 | -1, distance: number) {
  const state = createMatchState('lorena', 'damian', 'medium');
  state.phase = 'FIGHTING';
  state.fighters.forEach((f) => {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  });
  const [lorena, opp] = state.fighters;
  lorena.x = 500;
  opp.x = lorena.x + facing * distance;
  return { state, lorena, opp };
}

const meta = animationFor('lorena', 'forwardAttack1L');
const frames = [0, 0, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6];

test('Lorena forward elbow sheet dimensions and frame durations match all seven drawings', () => {
  const png = readFileSync('public/assets/animations/lorena/forward-light-punch-v2.png');
  assert.equal(png.readUInt32BE(16), meta.frameWidth * meta.frameCount * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(meta.frameCount, 7);
  for (let i = 0; i < meta.frameCount; i++) {
    assert.equal(frameTicks(meta, i), frames.filter(frame => frame === i).length);
  }
  assert.equal(meta.frameWidth, 192);
  assert.equal(meta.frameHeight, 200);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 184);
});

test('Forward + J triggers forwardAttack1L while neutral J and Back + J keep attack1L', () => {
  const move = CHARACTERS.lorena.moves.a1L;
  const totalTicks = move.startup + move.active + move.recovery;
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    const fwdInput = facing === 1 ? { ...empty, right: true, a1L: true } : { ...empty, left: true, a1L: true };
    const backInput = facing === 1 ? { ...empty, left: true, a1L: true } : { ...empty, right: true, a1L: true };

    // Damian extends 41 units toward an elbow with 65.52 units of reach.
    const f1 = makeFightingFixture(facing, 107);
    stepMatch(f1.state, empty, empty);
    const hp = f1.opp.health;
    assert.deepEqual([move.startup, move.active, move.recovery], [4, 3, 7]);
    for (let t = 0; t < totalTicks; t++) {
      stepMatch(f1.state, t === 0 ? fwdInput : empty, empty);
      assert.equal(f1.lorena.state, 'ATTACK');
      assert.equal(f1.lorena.animId, 'forwardAttack1L');
      assert.equal(f1.lorena.stateFrame, t);
      assert.equal(f1.lorena.animFrame, frames[t]);
    }
    stepMatch(f1.state, empty, empty);
    assert.equal(f1.lorena.state, 'IDLE');
    assert.equal(f1.opp.health, hp);

    // Neutral J -> attack1L
    const f2 = makeFightingFixture(facing, 280);
    stepMatch(f2.state, empty, empty);
    stepMatch(f2.state, { ...empty, a1L: true }, empty);
    assert.equal(f2.lorena.animId, 'attack1L');

    // Back + J -> attack1L
    const f3 = makeFightingFixture(facing, 280);
    stepMatch(f3.state, empty, empty);
    stepMatch(f3.state, backInput, empty);
    assert.equal(f3.lorena.animId, 'attack1L');
  }
});

test('Forward L. Punch hits on the elbow drawing at close range and cancels into M. Punch', () => {
  const move = CHARACTERS.lorena.moves.a1L;
  const totalTicks = move.startup + move.active + move.recovery;
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 80);
    const startHp = opp.health;
    const fwdPress = facing === 1 ? { ...empty, right: true, a1L: true } : { ...empty, left: true, a1L: true };
    let hitFrame = -1;

    for (let t = 0; t < totalTicks + 2; t++) {
      stepMatch(state, t === 0 ? fwdPress : empty, empty);
      if (opp.health < startHp) {
        hitFrame = lorena.animFrame;
        break;
      }
    }
    assert.equal(startHp - opp.health, move.damage);
    assert.equal(hitFrame, 2);

    // Cancel into standing M. Punch after hitstop clears
    let canceledToMedium = false;
    for (let t = 0; t < 8; t++) {
      stepMatch(state, t === 0 ? { ...empty, a1M: true } : empty, empty);
      if (lorena.animId === 'attack1M') {
        canceledToMedium = true;
        break;
      }
    }
    assert.equal(canceledToMedium, true);
  }
});

test('Forward elbow reaches Damian on any active tick and holds the contact drawing through hitstop', () => {
  const empty = createEmptyInput();
  const scale = CHARACTERS.lorena.spriteScale;
  const move = CHARACTERS.lorena.moves.a1L;
  for (const facing of [1, -1] as const) {
    const press = { ...empty, a1L: true, right: facing === 1, left: facing === -1 };
    for (const distance of [70, 106]) {
      for (const tick of [4, 5, 6]) {
        const { state, lorena, opp } = makeFightingFixture(facing, distance);
        stepMatch(state, empty, empty);
        const hp = opp.health;
        if (tick > move.startup) opp.invulnFrames = tick + 1;
        for (let t = 0; t <= tick; t++) {
          assert.equal(opp.health, hp);
          stepMatch(state, t === 0 ? press : empty, empty);
        }
        assert.equal(hp - opp.health, move.damage);
        assert.equal(lorena.animFrame, 2);
        assert.equal(state.hitstopFrames, move.hitstop);
        const flare = state.hitsparks.find(p => p.kind === 'flare');
        assert.ok(flare);
        const x = SPRITE_BAKE_SCALE * (meta.footPivotX + (flare.x - lorena.x) * facing / scale);
        const y = SPRITE_BAKE_SCALE * (meta.footPivotY + (flare.y - lorena.y) / scale);
        assert.ok(x >= 269 && x <= 299 && y >= 121 && y <= 127);
        // Use the directional move's actual box. Neutral J has a longer reach.
        assert.ok(lorena.currentMove);
        const box = getWorldBox(lorena, lorena.currentMove.hitbox);
        const edge = facing === 1 ? box.right : box.left;
        const tip = SPRITE_BAKE_SCALE * (meta.footPivotX + (edge - lorena.x) * facing / scale);
        assert.ok(Math.abs(tip - 299) < 1);
        assert.ok(box.top <= flare.y && flare.y <= box.bottom);
        for (let i = 0; i < move.hitstop; i++) {
          stepMatch(state, empty, empty);
          assert.equal(lorena.stateFrame, tick);
          assert.equal(lorena.animFrame, 2);
        }
      }
    }
  }
});

test('A blocked elbow holds at contact and plays the full follow-through back to guard', () => {
  const empty = createEmptyInput();
  const move = CHARACTERS.lorena.moves.a1L;
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 80);
    stepMatch(state, empty, empty);
    const hp = opp.health;
    const away = { ...empty, right: facing === 1, left: facing === -1 };
    for (const [tick, frame] of frames.entries()) {
      stepMatch(state, tick === 0 ? { ...away, a1L: true } : empty, away);
      assert.equal(lorena.animId, 'forwardAttack1L');
      assert.equal(lorena.stateFrame, tick);
      assert.equal(lorena.animFrame, frame);
      if (tick === move.startup) {
        assert.equal(opp.state, 'BLOCK_STAND');
        const freeze = state.hitstopFrames;
        assert.ok(freeze > 0);
        for (let i = 0; i < freeze; i++) {
          stepMatch(state, empty, away);
          assert.equal(lorena.animFrame, 2);
        }
      }
    }
    stepMatch(state, empty, empty);
    assert.equal(lorena.animId, 'idle');
    assert.equal(hp - opp.health, move.chipDamage);
  }
});
