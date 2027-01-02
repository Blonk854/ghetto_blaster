import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import type { MoveData } from '../types';
import { getFighterHurtbox } from './combatHelpers';
import { GROUND_Y } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

function makeFightingState(lorenaOnLeft = true) {
  const state = createMatchState('lorena', 'damian', 'medium');
  state.phase = 'FIGHTING';
  const [lorena, opp] = state.fighters;
  lorena.state = 'IDLE';
  lorena.animId = 'idle';
  lorena.animFrame = 0;
  lorena.invulnFrames = 0;
  lorena.y = GROUND_Y;
  opp.state = 'IDLE';
  opp.animId = 'idle';
  opp.animFrame = 0;
  opp.invulnFrames = 0;
  opp.y = GROUND_Y;

  if (lorenaOnLeft) {
    lorena.x = 360;
    lorena.facing = 1;
    opp.x = 450;
    opp.facing = -1;
  } else {
    lorena.x = 540;
    lorena.facing = -1;
    opp.x = 450;
    opp.facing = 1;
  }
  // These chip and recoil fixtures start with Back already held.
  lorena.prevInput = { ...createEmptyInput(), left: lorenaOnLeft, right: !lorenaOnLeft };
  return state;
}

function makeTestStrike(hitLevel: MoveData['hitLevel'], overrides: Partial<MoveData> = {}): MoveData {
  return {
    id: 'a1M',
    name: `Test ${hitLevel}`,
    anim: 'attack1M',
    startup: 1,
    active: 3,
    recovery: 10,
    damage: 60,
    chipDamage: 8,
    hitstun: 14,
    blockstun: 10,
    hitstop: 5,
    knockbackX: 6,
    knockbackY: 0,
    knockdown: false,
    hitLevel,
    cancelable: false,
    hitbox: { x: 10, y: -110, w: 110, h: 105 },
    ...overrides,
  };
}

function startOppMove(state: ReturnType<typeof makeFightingState>, move: MoveData) {
  const opp = state.fighters[1];
  opp.state = 'ATTACK';
  opp.stateFrame = 0;
  opp.currentMove = move;
  opp.moveHasHit = false;
  opp.animId = move.anim;
  opp.animFrame = 0;
}

test('Lorena block sheets fit three registered cells without altering other fighters', () => {
  for (const id of ['blockStand', 'blockCrouch'] as const) {
    const lorenaMeta = animationFor('lorena', id);
    assert.equal(lorenaMeta.frameCount, 3);
    assert.equal(lorenaMeta.frameWidth, 192);
    assert.equal(lorenaMeta.frameHeight, 200);
    assert.equal(lorenaMeta.footPivotX, 96);
    assert.equal(lorenaMeta.footPivotY, 184);
    assert.equal(lorenaMeta.loop, false);

    const stance = id === 'blockStand' ? 'stand' : 'crouch';
    const png = readFileSync(`public/assets/animations/lorena/block-${stance}-v2.png`);
    assert.equal(png.readUInt32BE(16), lorenaMeta.frameWidth * SPRITE_BAKE_SCALE * lorenaMeta.frameCount);
    assert.equal(png.readUInt32BE(20), lorenaMeta.frameHeight * SPRITE_BAKE_SCALE);
    assert.equal(animationFor('damian', id).frameCount, 1);
    assert.equal(animationFor('dylan', id).frameCount, 1);
    assert.equal(animationFor('soy', id).frameCount, 1);
  }
});

test('Standing block recoils in both facings, takes only chip damage and recovers to idle', () => {
  for (const lorenaOnLeft of [true, false]) {
    const state = makeFightingState(lorenaOnLeft);
    const [lorena] = state.fighters;
    const startHp = lorena.health;
    const move = makeTestStrike('mid', { damage: 70, chipDamage: 9, blockstun: 8, hitstop: 5 });
    startOppMove(state, move);

    const empty = createEmptyInput();
    const holdBack = lorenaOnLeft ? { ...empty, left: true } : { ...empty, right: true };

    stepMatch(state, holdBack, empty);
    assert.equal(lorena.state, 'BLOCK_STAND');
    assert.equal(lorena.animId, 'blockStand');
    assert.equal(lorena.animFrame, 0);
    assert.equal(lorena.health, startHp - 9);
    assert.equal(lorena.facing, lorenaOnLeft ? 1 : -1);
    assert(state.audioEvents.includes('block'), 'blocking should emit block audio event');
    assert(state.effects.some((e) => e.kind === 'block'), 'blocking should spawn block effect');

    // Standing hurtbox stays full height
    const hurt = getFighterHurtbox(lorena);
    assert.equal(hurt.bottom - hurt.top, CHARACTERS.lorena.pushHeight);

    // Exhaust hitstop (3 ticks) + blockstun (8 ticks) while releasing input to return to IDLE
    const frames = [lorena.animFrame];
    for (let t = 0; t < 11; t++) {
      stepMatch(state, empty, empty);
      if (lorena.state === 'BLOCK_STAND') {
        assert.equal(lorena.animId, 'blockStand');
        frames.push(lorena.animFrame);
      }
    }
    assert.deepEqual(frames, [0, 0, 0, 0, 0, 1, 1, 2, 2, 2, 2]);
    assert.equal(lorena.state, 'IDLE');
    assert.equal(lorena.animId, 'idle');
  }
});

test('Crouching block recoils in both facings, keeps a low hurtbox and recovers to crouchIdle', () => {
  for (const lorenaOnLeft of [true, false]) {
    const state = makeFightingState(lorenaOnLeft);
    const [lorena] = state.fighters;
    const startHp = lorena.health;
    const lowMove = makeTestStrike('low', {
      damage: 55,
      chipDamage: 5,
      blockstun: 7,
      hitstop: 4,
      hitbox: { x: 10, y: -48, w: 110, h: 48 },
    });
    startOppMove(state, lowMove);

    const empty = createEmptyInput();
    const holdDownBack = lorenaOnLeft
      ? { ...empty, down: true, left: true }
      : { ...empty, down: true, right: true };

    stepMatch(state, holdDownBack, empty);
    assert.equal(lorena.state, 'BLOCK_CROUCH');
    assert.equal(lorena.animId, 'blockCrouch');
    assert.equal(lorena.animFrame, 0);
    assert.equal(lorena.health, startHp - 5);

    const hurt = getFighterHurtbox(lorena);
    assert.equal(hurt.bottom - hurt.top, Math.round(CHARACTERS.lorena.pushHeight * 0.68));

    // Stay holding down so recovery returns directly to crouchIdle
    const frames = [lorena.animFrame];
    for (let t = 0; t < 10; t++) {
      stepMatch(state, { ...empty, down: true }, empty);
      if (lorena.state === 'BLOCK_CROUCH') {
        assert.equal(lorena.animId, 'blockCrouch');
        frames.push(lorena.animFrame);
      }
    }
    assert.deepEqual(frames, [0, 0, 0, 0, 0, 1, 1, 2, 2, 2]);
    assert.equal(lorena.state, 'CROUCH');
    assert.equal(lorena.animId, 'crouchIdle');
  }
});

test('Sustained guard holds still until a second blocked hit restarts recoil', () => {
  const empty = createEmptyInput();
  for (const down of [false, true]) {
    const state = makeFightingState();
    const [lorena] = state.fighters;
    const guard = { ...empty, left: true, down };
    const move = makeTestStrike('mid', { blockstun: 18, knockbackX: 0 });
    startOppMove(state, move);
    for (let t = 0; t < 18; t++) {
      stepMatch(state, guard, empty);
      assert.equal(lorena.animId, down ? 'blockCrouch' : 'blockStand');
      if (t >= 7) assert.equal(lorena.animFrame, 2);
    }
    startOppMove(state, move);
    stepMatch(state, guard, empty);
    assert.equal(lorena.animFrame, 0);
    assert.equal(lorena.stunFrames, move.blockstun);
    assert.equal(lorena.health, CHARACTERS.lorena.maxHealth - 2 * move.chipDamage);
  }
});

test('High/low guard rules enforce overheads beating crouch block and lows beating stand block, plus chain blockStand -> blockCrouch', () => {
  const empty = createEmptyInput();

  // Overhead beats down-back
  {
    const state = makeFightingState(true);
    const [lorena] = state.fighters;
    startOppMove(state, makeTestStrike('overhead', { damage: 65, chipDamage: 6 }));
    stepMatch(state, { ...empty, down: true, left: true }, empty);
    assert.equal(lorena.state, 'HITSTUN');
    assert.equal(lorena.health, CHARACTERS.lorena.maxHealth - 65);
  }

  // Overhead is blocked standing
  {
    const state = makeFightingState(true);
    const [lorena] = state.fighters;
    startOppMove(state, makeTestStrike('overhead', { damage: 65, chipDamage: 6 }));
    stepMatch(state, { ...empty, left: true }, empty);
    assert.equal(lorena.state, 'BLOCK_STAND');
    assert.equal(lorena.animId, 'blockStand');
    assert.equal(lorena.health, CHARACTERS.lorena.maxHealth - 6);
  }

  // Low beats standing back
  {
    const state = makeFightingState(true);
    const [lorena] = state.fighters;
    startOppMove(state, makeTestStrike('low', { damage: 50, chipDamage: 4, hitbox: { x: 10, y: -48, w: 110, h: 48 } }));
    stepMatch(state, { ...empty, left: true }, empty);
    assert.equal(lorena.state, 'HITSTUN');
    assert.equal(lorena.health, CHARACTERS.lorena.maxHealth - 50);
  }

  // High-to-low block transition during blockstun switches cleanly from blockStand to blockCrouch
  {
    const state = makeFightingState(true);
    const [lorena] = state.fighters;
    startOppMove(state, makeTestStrike('high', { damage: 40, chipDamage: 4, blockstun: 12, hitstop: 3 }));
    stepMatch(state, { ...empty, left: true }, empty);
    assert.equal(lorena.state, 'BLOCK_STAND');
    assert.equal(lorena.animId, 'blockStand');

    // Clear hitstop, still in BLOCK_STAND, then immediately follow with a low strike while holding down-back
    state.hitstopFrames = 0;
    startOppMove(state, makeTestStrike('low', { damage: 45, chipDamage: 5, blockstun: 10, hitstop: 3, hitbox: { x: 10, y: -48, w: 110, h: 48 } }));
    stepMatch(state, { ...empty, down: true, left: true }, empty);
    assert.equal(lorena.state, 'BLOCK_CROUCH');
    assert.equal(lorena.animId, 'blockCrouch');
    assert.equal(lorena.animFrame, 0);
    assert.equal(lorena.health, CHARACTERS.lorena.maxHealth - 9);
  }

  // Airborne Lorena cannot air-block
  {
    const state = makeFightingState(true);
    const [lorena] = state.fighters;
    lorena.state = 'JUMP';
    lorena.y = GROUND_Y - 50;
    startOppMove(state, makeTestStrike('mid', { damage: 50, chipDamage: 5, hitbox: { x: 10, y: -150, w: 110, h: 140 } }));
    stepMatch(state, { ...empty, left: true }, empty);
    assert.equal(lorena.state, 'KNOCKDOWN');
    assert.equal(lorena.health, CHARACTERS.lorena.maxHealth - 50);
  }
});
