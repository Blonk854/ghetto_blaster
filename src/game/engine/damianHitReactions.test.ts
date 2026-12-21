import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const empty = createEmptyInput();

function setup(facing: 1 | -1 = 1, opponent: 'dylan' | 'soy' = 'dylan') {
  const state = createMatchState('damian', opponent, 'medium');
  for (let t = 0; t < 96; t++) stepMatch(state, empty, empty);
  const [damian, attacker] = state.fighters;
  damian.x = 480;
  attacker.x = damian.x + facing * 118;
  damian.facing = facing;
  attacker.facing = facing === 1 ? -1 : 1;
  return { state, damian, attacker };
}

test('Damian Stunned uses four equally timed paintings at the idle pivot', () => {
  const meta = animationFor('damian', 'hitstun');
  const idle = animationFor('damian', 'idle');
  const png = readFileSync('public/assets/animations/damian/stunned.png');
  assert.equal(meta.frameCount, 4);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [5, 5, 5, 5]);
  assert.equal(meta.footPivotX, idle.footPivotX);
  assert.equal(meta.footPivotY, idle.footPivotY);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('Damian Gut Hit uses four painted cells at the idle pivot', () => {
  const meta = animationFor('damian', 'closeAbdomenHit');
  const idle = animationFor('damian', 'idle');
  const png = readFileSync('public/assets/animations/damian/gut-hit.png');
  assert.equal(meta.frameCount, 4);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [3, 3, 6, 6]);
  assert.equal(meta.footPivotX, idle.footPivotX);
  assert.equal(meta.footPivotY, idle.footPivotY);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

test('Damian Face Hit gives the raised hand extra room above the same floor line', () => {
  const meta = animationFor('damian', 'closeHeadHit');
  const idle = animationFor('damian', 'idle');
  const png = readFileSync('public/assets/animations/damian/face-hit.png');
  assert.equal(meta.frameCount, 4);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [3, 3, 6, 6]);
  assert.equal(meta.footPivotX, idle.footPivotX);
  assert.equal(meta.frameHeight - meta.footPivotY, idle.frameHeight - idle.footPivotY);
  assert.equal(png.readUInt32BE(16), meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

for (const [opponent, button, reaction, holds, hitstop, down = false] of [
  ['soy', 'a2L', 'hitstun', [4, 3, 4, 3], 4, true],
  ['soy', 'a2M', 'hitstun', [5, 5, 5, 4], 6, true],
  ['dylan', 'a1M', 'closeAbdomenHit', [3, 3, 6, 6], 6],
  ['dylan', 'a1H', 'closeAbdomenHit', [4, 4, 8, 8], 9],
  ['soy', 'a1L', 'closeHeadHit', [3, 2, 4, 4], 4],
  ['soy', 'a1M', 'closeHeadHit', [3, 3, 6, 6], 6],
  ['soy', 'a1H', 'closeHeadHit', [4, 4, 8, 8], 9],
] as const) {
  test(`Damian fits ${reaction} to ${opponent} ${button} in both directions`, () => {
    const expected = holds.flatMap((ticks, frame) => Array(ticks).fill(frame));
    for (const facing of [1, -1] as const) {
      const { state, damian, attacker } = setup(facing, opponent);
      const frames: number[] = [];
      let frozen = 0;
      for (let t = down ? -8 : 0; t < 60; t++) {
        stepMatch(state, empty, { ...empty, down, [button]: t === 0 });
        if (damian.state !== 'HITSTUN') continue;
        assert.equal(damian.animId, reaction);
        assert.equal(damian.stunFrames + damian.stateFrame, expected.length);
        if (reaction === 'closeHeadHit' && state.hitstopFrames === hitstop) {
          const flare = state.hitsparks.find(p => p.kind === 'flare');
          assert.ok(flare);
          const jab = button === 'a1L';
          const scale = CHARACTERS.soy.spriteScale;
          assert.equal(flare.x, attacker.x - facing * (jab ? 90 : 104) * scale);
          assert.equal(flare.y, attacker.y - (jab ? 139.5 : 143.5) * scale);
        }
        if (state.hitstopFrames) {
          frozen++;
          assert.equal(damian.animFrame, 0);
          assert.equal(damian.stateFrame, 0);
        } else {
          frames.push(damian.animFrame);
        }
      }
      assert.equal(frozen, hitstop);
      assert.deepEqual(frames, expected);
      assert.equal(damian.animId, 'idle');
    }
  });
}

function strikeAt({ state, damian }: ReturnType<typeof setup>, height: number, input = empty) {
  state.projectiles.push({
    id: 1, ownerSlot: 1, x: damian.x, y: damian.y - height, vx: 0, radius: 10,
    damage: 30, chipDamage: 2, hitstun: 10, blockstun: 8, color: '#fff', coreColor: '#fff', framesLeft: 2,
  });
  stepMatch(state, input, empty);
}

test('Damian restarts or switches between face and gut hits during recovery', () => {
  const match = setup();
  for (const height of [110, 110, 150, 150, 110]) {
    strikeAt(match, height);
    assert.equal(match.damian.animId, height === 150 ? 'closeHeadHit' : 'closeAbdomenHit');
    assert.equal(match.damian.animFrame, 0);
    for (let t = 0; t < 13; t++) stepMatch(match.state, empty, empty);
    assert.equal(match.damian.animFrame, 3);
  }
});

test('A repeat low hit restarts Stunned and a short reaction returns to held crouch', () => {
  const match = setup();
  const down = { ...empty, down: true };
  for (let t = 0; t < 10; t++) stepMatch(match.state, down, empty);
  for (const height of [80, 30]) {
    strikeAt(match, height, down);
    assert.equal(match.damian.animId, 'hitstun');
    assert.equal(match.damian.animFrame, 0);
    for (let t = 0; t < 6; t++) stepMatch(match.state, down, empty);
    assert.equal(match.damian.stateFrame, 0);
    for (const frame of [0, 0, 1, 1, 2, 2, 2, 3, 3]) {
      stepMatch(match.state, down, empty);
      assert.equal(match.damian.animFrame, frame);
    }
  }
  stepMatch(match.state, down, empty);
  assert.equal(match.damian.animId, 'crouchIdle');
});

test('Damian keeps the existing reactions for low, crouched, blocked and airborne contacts', () => {
  const leg = setup();
  strikeAt(leg, 30);
  assert.equal(leg.damian.animId, 'hitstun');

  const crouched = setup();
  const down = { ...empty, down: true };
  for (let t = 0; t < 10; t++) stepMatch(crouched.state, down, empty);
  strikeAt(crouched, 80, down);
  assert.equal(crouched.damian.animId, 'hitstun');

  const guard = setup();
  strikeAt(guard, 110, { ...empty, left: true });
  assert.equal(guard.damian.state, 'BLOCK_STAND');

  const jump = setup();
  stepMatch(jump.state, { ...empty, up: true }, empty);
  for (let t = 0; t < 6; t++) stepMatch(jump.state, empty, empty);
  assert.ok(jump.damian.y < GROUND_Y);
  strikeAt(jump, 110);
  assert.equal(jump.damian.animId, 'knockdown');
});
