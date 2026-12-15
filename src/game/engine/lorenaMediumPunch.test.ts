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

const holds = [1, 2, 2, 1, 4, 1, 2, 1, 2, 2, 1, 1, 2];
const frames = holds.flatMap((ticks, frame) => Array<number>(ticks).fill(frame));
const palm = 4;

test('Lorena attack1M sheet matches the wide cells and inspector timing', () => {
  const meta = animationFor('lorena', 'attack1M');
  const png = readFileSync('public/assets/animations/lorena/medium-punch-v2.png');
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.equal(meta.frameCount, holds.length);
  assert.deepEqual(meta.frameDurations, holds);
  assert.equal(meta.frameWidth, 224);
  assert.equal(meta.frameHeight, 200);
  assert.equal(meta.footPivotX, 96);
  assert.equal(meta.footPivotY, 184);
});

test('Lorena steps, lunges and recovers on a miss just outside palm range in both facings', () => {
  const move = CHARACTERS.lorena.moves.a1M;
  const totalTicks = move.startup + move.active + move.recovery;
  assert.equal(move.startup, 6);
  assert.equal(move.active, 4);
  assert.equal(move.recovery, 12);

  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 170);
    const hp = opp.health;
    const empty = createEmptyInput();
    stepMatch(state, empty, empty);

    assert.equal(frames.length, totalTicks);
    for (let t = 0; t < totalTicks; t++) {
      stepMatch(state, t === 0 ? { ...empty, a1M: true } : empty, empty);
      assert.equal(lorena.state, 'ATTACK');
      assert.equal(lorena.animId, 'attack1M');
      assert.equal(lorena.stateFrame, t);
      assert.equal(lorena.animFrame, frames[t]);
      assert.equal(lorena.animFrame === palm, t >= move.startup && t < move.startup + move.active);
    }
    assert.equal(opp.health, hp);

    stepMatch(state, empty, empty);
    assert.equal(lorena.state, 'IDLE');
    assert.equal(lorena.animId, 'idle');
  }
});

test('The original palm connects on any active tick and stays extended through hitstop', () => {
  const move = CHARACTERS.lorena.moves.a1M;
  const empty = createEmptyInput();
  assert.equal(move.damage, 67);

  for (const facing of [1, -1] as const) {
    for (const distance of [110, 169]) {
      for (let tick = move.startup; tick < move.startup + move.active; tick++) {
        const { state, lorena, opp } = makeFightingFixture(facing, distance);
        const hp = opp.health;
        stepMatch(state, empty, empty);
        if (tick > move.startup) opp.invulnFrames = tick + 1;
        for (let t = 0; t <= tick; t++) {
          assert.equal(opp.health, hp);
          stepMatch(state, t === 0 ? { ...empty, a1M: true } : empty, empty);
        }
        assert.equal(hp - opp.health, move.damage);
        assert.equal(lorena.animFrame, palm);
        assert.equal(state.hitstopFrames, move.hitstop);
        for (let i = 0; i < move.hitstop; i++) {
          stepMatch(state, empty, empty);
          assert.equal(lorena.stateFrame, tick);
          assert.equal(lorena.animFrame, palm);
        }
      }
    }
  }
});

test('A blocked medium palm finishes its recovery into guard', () => {
  const empty = createEmptyInput();
  const move = CHARACTERS.lorena.moves.a1M;
  for (const facing of [1, -1] as const) {
    const { state, lorena, opp } = makeFightingFixture(facing, 110);
    stepMatch(state, empty, empty);
    const hp = opp.health;
    const away = { ...empty, right: facing === 1, left: facing === -1 };
    for (const [tick, frame] of frames.entries()) {
      stepMatch(state, tick === 0 ? { ...empty, a1M: true } : empty, away);
      assert.equal(lorena.animFrame, frame);
      if (tick === move.startup) {
        assert.equal(opp.state, 'BLOCK_STAND');
        const freeze = state.hitstopFrames;
        assert.ok(freeze > 0);
        for (let i = 0; i < freeze; i++) {
          stepMatch(state, empty, away);
          assert.equal(lorena.animFrame, palm);
        }
      }
    }
    stepMatch(state, empty, empty);
    assert.equal(lorena.animId, 'idle');
    assert.equal(hp - opp.health, move.chipDamage);
  }
});
