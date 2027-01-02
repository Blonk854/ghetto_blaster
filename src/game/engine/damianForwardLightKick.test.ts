import assert from 'node:assert/strict';
import test from 'node:test';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { CHARACTERS } from '../characters';
import type { CharacterId } from '../types';
import { CpuController } from './cpu';
import { createEmptyInput } from './inputs';
import { ARENA_LEFT, ARENA_RIGHT, createMatchState, GROUND_Y, stepMatch } from './simulation';
import { frameAtTick } from './combatHelpers';

test('Damian’s forward light kick fits the jump sheet and holds the tuck for four ticks', () => {
  const kick = animationFor('damian', 'forwardAttack2L');
  const jump = animationFor('damian', 'neutralJump');
  assert.equal(kick.id, 'forwardAttack2L');
  assert.equal(kick.loop, false);
  assert.equal(kick.frameCount, 3);
  for (const key of ['frameCount', 'frameWidth', 'frameHeight', 'footPivotX', 'footPivotY'] as const) {
    assert.equal(kick[key], jump[key]);
  }
  assert.deepEqual(kick.frameDurations, [8, 4, 8]);
  assert.deepEqual(jump.frameDurations, [15, 6, 14]);
  for (let tick = 0; tick < 20; tick++) {
    assert.equal(frameAtTick(kick, tick), tick < 8 ? 0 : tick < 12 ? 1 : 2);
  }
});

const empty = createEmptyInput();
const roster = ['soy', 'damian', 'lorena', 'dylan'] as const;

function setup(face: 1 | -1, distance = 120, opponent: CharacterId = 'soy') {
  const state = createMatchState('damian', opponent, 'hard');
  const [a, b] = state.fighters;
  state.phase = 'FIGHTING';
  Object.assign(a, { state: 'IDLE', animId: 'idle', x: 480, facing: face });
  Object.assign(b, { state: 'IDLE', animId: 'idle', x: 480 + face * distance, facing: -face });
  const forward = { ...empty, right: face === 1, left: face === -1 };
  return { state, a, b, forward, knee: { ...forward, a2L: true } };
}

test('Toward + U selects the knee without stealing neutral, crouching or air kicks or either kick motion', () => {
  for (const face of [1, -1] as const) {
    const { forward, knee } = setup(face);
    const back = { ...empty, left: forward.right, right: forward.left };
    const down = { ...empty, down: true };
    const df = { ...forward, down: true };
    const db = { ...back, down: true };
    for (const [inputs, expected] of [
      [[knee], 'forwardAttack2L'],
      [[{ ...empty, a2L: true }], 'attack2L'],
      [[{ ...back, a2L: true }], 'attack2L'],
      [[{ ...df, a2L: true }], 'crouchAttack2L'],
      [[{ ...forward, up: true }, knee], 'airAttack2'],
      [[down, df, knee], 'spinningLariat'],
      [[forward, df, down, db, { ...back, a2L: true }], 'special2'],
    ] as const) {
      const { state, a } = setup(face);
      for (const input of inputs) stepMatch(state, input, empty);
      assert.equal(a.animId, expected);
    }
  }
});

test('Buffered U remembers forward at the press, even when movement changes before recovery ends', () => {
  for (const face of [1, -1] as const) for (const toward of [true, false]) {
    const { state, a, forward, knee } = setup(face, 220);
    stepMatch(state, knee, empty);
    for (let i = 1; i < 17; i++) stepMatch(state, empty, empty);
    stepMatch(state, toward ? knee : { ...empty, a2L: true }, empty);
    for (let i = 18; i <= 20; i++) stepMatch(state, toward ? empty : forward, empty);
    assert.equal(a.stateFrame, 0);
    assert.equal(a.animId, toward ? 'forwardAttack2L' : 'attack2L');
  }
});

test('Knee travels on the three painted poses, freezes on contact and clears a crouch', () => {
  for (const face of [1, -1] as const) for (const id of roster) {
    for (const result of ['hit', 'block', 'duck', 'miss']) {
      const miss = result === 'miss';
      const { state, a, b, knee, forward } = setup(face, miss ? 218 : 115, id);
      const held = { ...empty, a2L: true };
      const hit = result === 'hit';
      const block = result === 'block';
      for (let t = 0; t <= 22; t++) {
        stepMatch(state, t ? held : knee, { ...(block && t === 8 ? forward : empty), down: result === 'duck' });
        assert.equal(a.animId, t < 20 ? 'forwardAttack2L' : 'idle');
        if (t < 20) assert.equal(a.animFrame, t < 8 ? 0 : t < 12 ? 1 : 2);
        if (miss) assert.equal(a.x, 480 + face * 4 * Math.min(t, 20));
        if (t === 10) assert.equal(a.y, GROUND_Y - 30);
        assert.equal(a.y < GROUND_Y, t > 0 && t < 20);
        assert.equal(state.audioEvents.includes('land'), t === 20);
        assert.equal(b.health, b.maxHealth - (t >= 8 && hit ? 53 : 0));
        if (hit) assert.equal(b.state === 'HITSTUN', t >= 8 && t < 22);
        // The defender times Back on the knee's first active frame.
        if (block) assert.equal(b.state === 'BLOCK_STAND', t >= 8 && t < 14);
        if (t !== 8) continue;
        assert.equal(state.hitstopFrames, hit ? 4 : block ? 3 : 0);
        if (!hit && !block) continue;
        const spark = state.hitsparks.find(p => p.kind === 'flare')!;
        const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
        assert.equal(spark.x, a.x + face * 73 * scale);
        assert.equal(spark.y, a.y - 201 * scale);
        const { x, y } = a;
        while (state.hitstopFrames > 0) {
          stepMatch(state, held, empty);
          assert.deepEqual([a.x, a.y, a.stateFrame, a.animFrame], [x, y, 8, 1]);
        }
      }
    }
  }
});

test('Only the four tucked ticks can hit, with no jump or chain cancel out of the knee', () => {
  for (const tick of [8, 9, 10, 11, 12]) {
    const { state, a, b, knee } = setup(1, 115);
    stepMatch(state, knee, empty);
    b.invulnFrames = tick;
    for (let i = 1; i <= tick; i++) stepMatch(state, empty, empty);
    assert.equal(a.stateFrame, tick);
    assert.equal(b.health, b.maxHealth - (tick < 12 ? 53 : 0));
    const remaining = 20 - tick + state.hitstopFrames;
    for (let i = 1; i < remaining; i++) {
      stepMatch(state, i === 1 ? { ...empty, a1M: true, up: true } : empty, empty);
      assert.equal(a.animId, 'forwardAttack2L');
    }
    stepMatch(state, empty, empty);
    assert.equal(a.y, GROUND_Y);
  }
});

test('The hop stops at a crouching opponent in open space and in either corner', () => {
  for (const face of [1, -1] as const) for (const id of roster) for (const corner of [false, true]) {
    const { state, a, b, knee } = setup(face, 95, id);
    const target = corner ? face === 1 ? ARENA_RIGHT : ARENA_LEFT : b.x;
    b.x = target;
    a.x = target - face * 95;
    const gap = (CHARACTERS.damian.pushWidth + CHARACTERS[id].pushWidth) / 2;
    for (let t = 0; t <= 20; t++) {
      stepMatch(state, t ? empty : knee, { ...empty, down: true });
      assert.equal(b.x, target);
      assert.equal(a.x, target - face * Math.max(gap, 95 - 4 * t));
    }
    assert.equal(a.state, 'IDLE');
  }
});

test('A projectile can knock Damian out of the hop before contact', () => {
  const { state, a, b, knee } = setup(-1);
  stepMatch(state, knee, empty);
  state.projectiles.push({
    id: state.nextEntityId++, ownerSlot: 1, x: a.x - 8, y: GROUND_Y - 90,
    vx: 4, radius: 14, damage: 60, chipDamage: 4, hitstun: 12, blockstun: 8,
    color: '#fff', coreColor: '#fff', framesLeft: 10,
  });
  for (let i = 0; i < 12; i++) stepMatch(state, empty, empty);
  assert.equal(a.state, 'KNOCKDOWN');
  assert.equal(a.currentMove, null);
  assert.equal(b.health, b.maxHealth);
});

test('A mid-hop KO or timeout lets Damian land and resets the next round', () => {
  for (const ko of [true, false]) {
    const { state, a, b, knee } = setup(1, ko ? 115 : 200);
    if (ko) b.health = 53;
    stepMatch(state, knee, empty);
    for (let i = 1; i < 8; i++) stepMatch(state, empty, empty);
    if (!ko) {
      state.timerSeconds = 1;
      state.timerSubFrame = 59;
    }
    stepMatch(state, empty, empty);
    assert.equal(state.lastRoundOutcome?.kind, ko ? 'KO' : 'TIME_DRAW');
    assert.ok(a.y < GROUND_Y);
    for (let i = 0; i < 40; i++) stepMatch(state, empty, empty);
    assert.equal(a.y, GROUND_Y);
    assert.equal(a.state, ko ? 'VICTORY' : 'DEFEAT');
    for (let i = 0; i < 100; i++) stepMatch(state, empty, empty);
    assert.equal(state.phase, 'INTRO');
  }
});

test('CPU Damian closes a short gap with the same toward + U input', () => {
  for (const face of [1, -1] as const) {
    const { state, a, b } = setup(face, 131);
    const ai = new CpuController(0);
    ai.reset(8);
    for (let i = 0; i < 18; i++) stepMatch(state, ai.sampleInput(state), empty);
    assert.equal(a.animId, 'forwardAttack2L');
    assert.equal(b.health, b.maxHealth - 53);
  }
});
