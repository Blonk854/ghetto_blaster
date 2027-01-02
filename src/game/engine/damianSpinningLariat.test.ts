import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { animationFor, DAMIAN_CLOTHESLINE_CELLS, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { frameAtTick } from './combatHelpers';
import type { CharacterId, MoveButton } from '../types';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';

test('Damian’s Spinning Lariat holds guard then plays seven turn poses', () => {
  const meta = animationFor('damian', 'spinningLariat');
  const atlas = readFileSync('public/assets/animations/damian/spinning-lariat.png');
  assert.equal(meta.frameCount, 8);
  assert.equal(atlas.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(atlas.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
  assert.deepEqual([meta.footPivotX, meta.footPivotY], [128, 208]);
  assert.equal(meta.loop, false);
  for (let tick = 0; tick < 27; tick++) {
    assert.equal(frameAtTick(meta, tick), tick < 6 ? 0 : 1 + Math.floor((tick - 6) / 3));
  }
  assert.equal(frameAtTick(meta, 27), 7);
});

test('Spinning Clothesline adds the last Lariat turn without restarting guard', () => {
  const lariat = animationFor('damian', 'spinningLariat');
  const clothesline = animationFor('damian', 'spinningClothesline');
  assert.equal(clothesline.id, 'spinningClothesline');
  assert.equal(clothesline.frameCount, 12);
  assert.equal(clothesline.loop, false);
  for (let tick = 0; tick < 39; tick++) {
    const frame = frameAtTick(clothesline, tick);
    const source = frameAtTick(lariat, tick < 27 ? tick : tick - 12);
    assert.equal(frame, tick < 27 ? source : source + 4);
    assert.equal(DAMIAN_CLOTHESLINE_CELLS[frame], source);
  }
  assert.equal(frameAtTick(clothesline, 39), 11);
});

const empty = createEmptyInput();
const roster = ['soy', 'dylan', 'lorena', 'damian'] as const;

function setup(id: CharacterId = 'soy', face: 1 | -1 = 1, distance = 103) {
  const state = createMatchState('damian', id, 'hard');
  const [a, b] = state.fighters;
  state.phase = 'FIGHTING';
  Object.assign(a, { x: 480, state: 'IDLE', animId: 'idle', facing: face });
  Object.assign(b, { x: 480 + face * distance, state: 'IDLE', animId: 'idle', facing: -face });
  function motion(button: MoveButton = 'a2L', dirs = [2, 3, 6]) {
    dirs.forEach((dir, index) => {
      const horizontal = ([3, 6].includes(dir) ? 1 : [1, 4].includes(dir) ? -1 : 0) * face;
      stepMatch(state, {
        ...empty, down: dir <= 3, left: horizontal < 0, right: horizontal > 0,
        [button]: index === dirs.length - 1,
      }, empty);
    });
  }
  return { state, a, b, motion };
}

test('Quarter-circle forward selects Lariat or Clothesline by strength and preserves the other specials', () => {
  for (const face of [1, -1] as const) {
    for (const [button, dirs, expected] of [
      ['a2L', [2, 3, 6], 'spinningLariat'],
      ['a2M', [4, 2, 3, 6, 5], 'spinningLariat'],
      ['a2H', [2, 3, 6], 'spinningClothesline'],
      ['a2H', [6], 'forwardAttack2H'],
      ['a2M', [2, 6], 'attack2M'],
      ['a2L', [2, 3, 6, 2, 1, 4], 'special2'],
      ['a2L', [2, 3, 6, 2, 1, 4, 6], 'special2'],
      ['a2M', [2, 1, 4, 2, 3, 6], 'spinningLariat'],
      ['a1M', [2, 3, 6], 'special1'],
      ['a1H', [6, 3, 2, 1, 4], 'special3'],
    ] as const) {
      const { a, motion } = setup('soy', face);
      motion(button, [...dirs]);
      assert.equal(a.currentMove?.anim, expected);
    }
  }
  const air = setup();
  stepMatch(air.state, { ...empty, up: true }, empty);
  air.motion();
  assert.equal(air.a.animId, 'airAttack2');
});

test('Only the three extended sweeps hit, hold the contact drawing through hitstop and knock down once', () => {
  for (const id of roster) for (const face of [1, -1] as const) {
    for (const [vulnerable, hit] of [[1, 9], [11, 11], [12, 15], [18, 21], [23, 23], [24, 0]]) {
      const { state, a, b, motion } = setup(id, face);
      motion('a2M');
      b.invulnFrames = vulnerable;
      for (let tick = 1; tick <= 27; tick++) {
        stepMatch(state, { ...empty, a2M: true }, empty);
        if (tick === hit) {
          assert.equal(state.hitstopFrames, 9);
          assert.equal(b.state, 'KNOCKDOWN');
          assert.equal(b.vx, face * 10);
          for (let pause = 0; pause < 9; pause++) {
            stepMatch(state, { ...empty, a2M: true }, empty);
            assert.equal(a.animFrame, tick < 12 ? 2 : tick < 18 ? 4 : 6);
            assert.equal(a.stateFrame, tick);
          }
        }
        assert.equal(a.state, tick < 27 ? 'ATTACK' : 'IDLE');
        assert.equal(a.x, 480);
        assert.equal(b.health, b.maxHealth - (hit && tick >= hit ? 120 : 0));
      }
      assert.equal(a.moveHitCount, hit ? 1 : 0);
    }
  }
});

test('Front and rear arms use distinct reaches, pushing outward without turning Damian', () => {
  for (const face of [1, -1] as const) for (const side of [1, -1]) {
    for (const guard of ['perfect', 'held', null]) {
      const { state, a, b, motion } = setup('soy', face);
      motion();
      const dir = face * side;
      // Model a target crossing Damian after the spin has locked his facing.
      b.x = a.x + dir * 125;
      const when = side === 1 ? 9 : 15;
      for (let tick = 1; tick <= when; tick++) {
        const back = guard !== null && tick === when;
        if (back && guard === 'held') b.prevInput = { ...empty, right: dir > 0, left: dir < 0 };
        stepMatch(state, empty, { ...empty, right: back && dir > 0, left: back && dir < 0 });
        if (tick < when) assert.equal(b.health, b.maxHealth);
      }
      assert.equal(a.facing, face);
      assert.equal(b.state, guard ? 'BLOCK_STAND' : 'KNOCKDOWN');
      const damage = guard === 'perfect' ? 0 : guard ? 12 : 120;
      assert.equal(b.health, b.maxHealth - damage);
      assert.equal(Math.sign(b.vx), dir);
      for (let n = 0; n < 40; n++) stepMatch(state, empty, empty);
      assert.equal(b.health, b.maxHealth - damage);
    }
  }
});

test('Crouch evades all sweeps and a low kick can interrupt the turn', () => {
  for (const id of roster) {
    const { state, a, b, motion } = setup(id);
    motion();
    for (let tick = 1; tick <= 27; tick++) stepMatch(state, empty, { ...empty, down: true });
    assert.equal(b.health, b.maxHealth);
    assert.equal(a.state, 'IDLE');
  }
  const { state, a, b, motion } = setup('dylan');
  motion();
  for (let tick = 1; tick <= 16; tick++) {
    stepMatch(state, empty, { ...empty, down: true, a2H: tick === 5 });
  }
  assert.equal(a.state, 'KNOCKDOWN');
  assert.ok(a.health < a.maxHealth);
  assert.equal(b.health, b.maxHealth);
});

test('No projectile immunity, armor or normal cancel into Lariat', () => {
  const { state, a, motion } = setup('soy', 1, 260);
  motion();
  for (let tick = 0; tick < 9; tick++) stepMatch(state, empty, empty);
  state.projectiles.push({
    id: state.nextEntityId++, ownerSlot: 1, x: a.x + 4, y: a.y - 80, vx: -4, radius: 16,
    damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8, color: '#fff', coreColor: '#fff', framesLeft: 5,
  });
  stepMatch(state, empty, empty);
  assert.equal(a.state, 'HITSTUN');
  assert.equal(a.health, a.maxHealth - 60);

  const cancel = setup();
  stepMatch(cancel.state, { ...empty, a1H: true }, empty);
  for (let i = 0; i < 13; i++) stepMatch(cancel.state, empty, empty);
  assert.ok(cancel.state.hitstopFrames > 0);
  cancel.motion();
  assert.equal(cancel.a.inputBuffer.special?.moveId, 'spinningLariat');
  for (let i = 0; i < 22; i++) {
    stepMatch(cancel.state, empty, empty);
    assert.equal(cancel.a.animId, 'attack1H');
  }
});

test('Lariat finishes once at either wall and leaves no attack in the next round', () => {
  for (const id of roster) for (const face of [1, -1] as const) {
    const { state, a, b, motion } = setup(id, face);
    b.x = face === 1 ? ARENA_RIGHT : ARENA_LEFT;
    a.x = b.x - 105 * face;
    b.health = 120;
    motion();
    for (let i = 0; i < 9; i++) stepMatch(state, empty, empty);
    assert.equal(b.health, 0);
    assert.equal(state.lastRoundOutcome?.kind, 'KO');
    assert.equal(a.state, 'VICTORY');
    for (let i = 0; i < 135; i++) stepMatch(state, empty, empty);
    assert.equal(state.p1Rounds, 1);
    assert.equal(state.phase, 'INTRO');
    assert.ok(state.fighters.every(f => !f.currentMove && f.health === f.maxHealth));
  }
});

test('An out-of-range spin deals no chip and timeout ends the move', () => {
  const { state, a, b, motion } = setup('lorena', 1, 230);
  motion();
  for (let i = 0; i < 16; i++) stepMatch(state, empty, empty);
  assert.equal(b.health, b.maxHealth);
  state.timerSeconds = 1;
  state.timerSubFrame = 59;
  stepMatch(state, empty, empty);
  assert.equal(state.lastRoundOutcome?.kind, 'TIME_DRAW');
  assert.equal(a.animId, 'defeat');
});

test('CPU Damian answers a jump-in with the same motion and catches the airborne opponent', () => {
  for (const face of [1, -1] as const) {
    const { state, a, b } = setup('soy', face, 156);
    const cpu = new CpuController(0);
    cpu.reset(8);
    for (let i = 0; i < 3; i++) {
      stepMatch(state, empty, { ...empty, left: face === 1, right: face === -1, up: i === 0 });
    }
    for (let n = 0; n < 30 && b.health === b.maxHealth; n++) stepMatch(state, cpu.sampleInput(state), empty);
    assert.equal(a.animId, 'spinningLariat');
    assert.equal(a.animFrame, 2);
    assert.ok(b.y < GROUND_Y);
    assert.equal(b.state, 'KNOCKDOWN');
  }
});
