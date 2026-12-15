import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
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

const meta = animationFor('lorena', 'forwardAttack1H');
const holds = [2, 2, 1, 3, 1, 1, 5, 2, 3, 2, 2, 3, 3, 3];
const frames = holds.flatMap((ticks, frame) => Array<number>(ticks).fill(frame));
const strike = 6;

test('Lorena forward heavy punch sheet matches its frame dimensions and timing', () => {
  const png = readFileSync('public/assets/animations/lorena/forward-heavy-punch-v2.png');
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(meta.frameCount, holds.length);
  assert.deepEqual(meta.frameDurations, holds);
  assert.equal(meta.frameWidth, 192);
  assert.equal(meta.frameHeight, 200);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 184);
});

test('Forward + L triggers forwardAttack1H while neutral L and Back + L keep attack1H', () => {
  const move = CHARACTERS.lorena.moves.a1H;
  const totalTicks = move.startup + move.active + move.recovery;
  assert.deepEqual([move.startup, move.active, move.recovery], [10, 5, 18]);
  assert.equal(totalTicks, frames.length);
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    const fwdInput = facing === 1 ? { ...empty, right: true, a1H: true } : { ...empty, left: true, a1H: true };
    const backInput = facing === 1 ? { ...empty, left: true, a1H: true } : { ...empty, right: true, a1H: true };

    // Forward + L -> forwardAttack1H with exact startup/active/recovery frame counts
    const f1 = makeFightingFixture(facing, 130);
    stepMatch(f1.state, empty, empty);
    const hp = f1.opp.health;
    for (let t = 0; t < totalTicks; t++) {
      stepMatch(f1.state, t === 0 ? fwdInput : empty, empty);
      assert.equal(f1.lorena.state, 'ATTACK');
      assert.equal(f1.lorena.animId, 'forwardAttack1H');
      assert.equal(f1.lorena.stateFrame, t);
      assert.equal(f1.lorena.animFrame, frames[t]);
      assert.equal(f1.lorena.animFrame === strike, t >= move.startup && t < move.startup + move.active);
    }
    assert.equal(f1.opp.health, hp);
    stepMatch(f1.state, empty, empty);
    assert.equal(f1.lorena.state, 'IDLE');
    assert.equal(f1.lorena.animId, 'idle');

    // Neutral L -> attack1H
    const f2 = makeFightingFixture(facing, 320);
    stepMatch(f2.state, empty, empty);
    stepMatch(f2.state, { ...empty, a1H: true }, empty);
    assert.equal(f2.lorena.animId, 'attack1H');

    // Back + L -> attack1H
    const f3 = makeFightingFixture(facing, 320);
    stepMatch(f3.state, empty, empty);
    stepMatch(f3.state, backInput, empty);
    assert.equal(f3.lorena.animId, 'attack1H');
  }
});

test('Forward heavy punch connects on any active tick and holds the strike through hitstop', () => {
  const move = CHARACTERS.lorena.moves.a1H;
  const scale = CHARACTERS.lorena.spriteScale;
  assert.equal(move.damage, 97);
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    for (const distance of [78, 108, 129]) {
      for (let tick = move.startup; tick < move.startup + move.active; tick++) {
        const { state, lorena, opp } = makeFightingFixture(facing, distance);
        stepMatch(state, empty, empty);
        const hp = opp.health;
        if (tick > move.startup) opp.invulnFrames = tick + 1;
        for (let t = 0; t <= tick; t++) {
          assert.equal(opp.health, hp);
          stepMatch(state, t === 0 ? { ...empty, right: facing === 1, left: facing === -1, a1H: true } : empty, empty);
        }
        assert.equal(hp - opp.health, move.damage);
        assert.equal(state.hitstopFrames, move.hitstop);
        assert.equal(lorena.animFrame, strike);
        const flare = state.hitsparks.find(p => p.kind === 'flare');
        assert.ok(flare);
        const x = SPRITE_BAKE_SCALE * (meta.footPivotX + (flare.x - lorena.x) * facing / scale);
        const y = SPRITE_BAKE_SCALE * (meta.footPivotY + (flare.y - lorena.y) / scale);
        assert.ok(x >= 295 && x <= 338 && Math.abs(y - 150) < 0.01);
        assert.deepEqual(lorena.currentMove?.hitbox, { x: 22, y: -138, w: 54, h: 38 });
        assert.equal(lorena.currentMove?.hitLevel, 'mid');
        for (let i = 0; i < move.hitstop; i++) {
          stepMatch(state, empty, empty);
          assert.equal(lorena.stateFrame, tick);
          assert.equal(lorena.animFrame, strike);
        }
      }
    }
  }
});

test('A blocked forward heavy punch unwinds to guard in both directions', () => {
  const empty = createEmptyInput();
  const move = CHARACTERS.lorena.moves.a1H;
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 88);
    stepMatch(state, empty, empty);
    const hp = opp.health;
    const away = { ...empty, right: facing === 1, left: facing === -1 };
    for (const [tick, frame] of frames.entries()) {
      stepMatch(state, tick === 0 ? { ...away, a1H: true } : empty, away);
      assert.equal(lorena.animFrame, frame);
      if (tick === move.startup) {
        assert.equal(opp.state, 'BLOCK_STAND');
        const freeze = state.hitstopFrames;
        assert.ok(freeze > 0);
        for (let i = 0; i < freeze; i++) {
          stepMatch(state, empty, away);
          assert.equal(lorena.animFrame, strike);
        }
      }
    }
    stepMatch(state, empty, empty);
    assert.equal(lorena.animId, 'idle');
    assert.equal(hp - opp.health, move.chipDamage);
  }
});

test('Standing M. Punch chain-cancels into Forward H. Punch on hit', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 86);
    const startHp = opp.health;
    for (let t = 0; t < 16; t++) {
      stepMatch(state, t === 0 ? { ...empty, a1M: true } : empty, empty);
      if (opp.health < startHp) break;
    }
    assert.ok(opp.health < startHp, 'attack1M should hit before chain cancel');

    const fwdHold = facing === 1 ? { ...empty, right: true } : { ...empty, left: true };
    const fwdHeavy = { ...fwdHold, a1H: true };
    let canceledToFwdHeavy = false;
    for (let t = 0; t < 10; t++) {
      stepMatch(state, t === 0 ? fwdHeavy : fwdHold, empty);
      if (lorena.animId === 'forwardAttack1H') {
        canceledToFwdHeavy = true;
        break;
      }
    }
    assert.equal(canceledToFwdHeavy, true, `facing=${facing} should chain-cancel into forwardAttack1H`);
  }
});
