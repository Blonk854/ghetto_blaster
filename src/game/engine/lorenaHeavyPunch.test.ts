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

const meta = animationFor('lorena', 'attack1H');
const holds = [2, 2, 3, 1, 1, 1, 5, 2, 3, 2, 3, 3, 2, 3];
const frames = holds.flatMap((ticks, frame) => Array<number>(ticks).fill(frame));
const strike = 6;

test('Lorena standing heavy punch sheet matches its frame dimensions and timing', () => {
  const png = readFileSync('public/assets/animations/lorena/heavy-punch-v2.png');
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(meta.frameCount, holds.length);
  assert.deepEqual(meta.frameDurations, holds);
  assert.equal(meta.frameWidth, 224);
  assert.equal(meta.frameHeight, 200);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 184);
});

test('Neutral L and Back + L trigger attack1H synced to startup/active/recovery in both facings', () => {
  const move = CHARACTERS.lorena.moves.a1H;
  const totalTicks = move.startup + move.active + move.recovery;
  assert.deepEqual([move.startup, move.active, move.recovery], [10, 5, 18]);
  assert.equal(frames.length, totalTicks);
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    const backInput = facing === 1 ? { ...empty, left: true, a1H: true } : { ...empty, right: true, a1H: true };
    const fwdInput = facing === 1 ? { ...empty, right: true, a1H: true } : { ...empty, left: true, a1H: true };

    for (const press of [{ ...empty, a1H: true }, backInput]) {
      const { state, lorena, opp } = makeFightingFixture(facing, 154);
      const hp = opp.health;
      stepMatch(state, empty, empty);
      for (let t = 0; t < totalTicks; t++) {
        stepMatch(state, t === 0 ? press : empty, empty);
        assert.equal(lorena.state, 'ATTACK');
        assert.equal(lorena.animId, 'attack1H');
        assert.equal(lorena.stateFrame, t);
        assert.equal(lorena.animFrame, frames[t]);
        assert.equal(lorena.animFrame === strike, t >= move.startup && t < move.startup + move.active);
      }
      assert.equal(opp.health, hp);
      stepMatch(state, empty, empty);
      assert.equal(lorena.state, 'IDLE');
      assert.equal(lorena.animId, 'idle');
    }

    // Forward + L continues to select forwardAttack1H
    const fwd = makeFightingFixture(facing, 340);
    stepMatch(fwd.state, empty, empty);
    stepMatch(fwd.state, fwdInput, empty);
    assert.equal(fwd.lorena.animId, 'forwardAttack1H');
  }
});

test('Standing heavy punch connects on any active tick and holds the strike through hitstop', () => {
  const move = CHARACTERS.lorena.moves.a1H;
  const scale = CHARACTERS.lorena.spriteScale;
  assert.equal(move.damage, 97);
  const empty = createEmptyInput();

  for (const facing of [1, -1] as const) {
    for (const distance of [88, 128, 153]) {
      for (let tick = move.startup; tick < move.startup + move.active; tick++) {
        const { state, lorena, opp } = makeFightingFixture(facing, distance);
        stepMatch(state, empty, empty);
        const hp = opp.health;
        if (tick > move.startup) opp.invulnFrames = tick + 1;
        for (let t = 0; t <= tick; t++) {
          assert.equal(opp.health, hp);
          stepMatch(state, t === 0 ? { ...empty, a1H: true } : empty, empty);
        }
        assert.equal(hp - opp.health, move.damage);
        assert.equal(state.hitstopFrames, move.hitstop);
        assert.equal(lorena.animFrame, strike);
        const flare = state.hitsparks.find(p => p.kind === 'flare');
        assert.ok(flare);
        const x = SPRITE_BAKE_SCALE * (meta.footPivotX + (flare.x - lorena.x) * facing / scale);
        const y = SPRITE_BAKE_SCALE * (meta.footPivotY + (flare.y - lorena.y) / scale);
        if (distance === 88) assert.ok(x >= 316 && x <= 328 && y >= 145 && y <= 154);
        else assert.ok(x >= 350 && x <= 375 && y >= 138 && y <= 147);
        for (let i = 0; i < move.hitstop; i++) {
          stepMatch(state, empty, empty);
          assert.equal(lorena.stateFrame, tick);
          assert.equal(lorena.animFrame, strike);
        }
      }
    }
  }
});

test('A blocked heavy punch unwinds to guard in both directions', () => {
  const empty = createEmptyInput();
  const move = CHARACTERS.lorena.moves.a1H;
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 110);
    stepMatch(state, empty, empty);
    const hp = opp.health;
    const away = { ...empty, right: facing === 1, left: facing === -1 };
    for (const [tick, frame] of frames.entries()) {
      stepMatch(state, tick === 0 ? { ...empty, a1H: true } : empty, away);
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

test('Standing M. Punch chain-cancels into neutral Standing H. Punch on hit', () => {
  const empty = createEmptyInput();
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 92);
    const startHp = opp.health;
    for (let t = 0; t < 16; t++) {
      stepMatch(state, t === 0 ? { ...empty, a1M: true } : empty, empty);
      if (opp.health < startHp) break;
    }
    assert.ok(opp.health < startHp, 'attack1M should hit before chain cancel');

    let canceledToHeavy = false;
    for (let t = 0; t < 10; t++) {
      stepMatch(state, t === 0 ? { ...empty, a1H: true } : empty, empty);
      if (lorena.animId === 'attack1H') {
        canceledToHeavy = true;
        break;
      }
    }
    assert.equal(canceledToHeavy, true, `facing=${facing} should chain-cancel into attack1H`);
  }
});
