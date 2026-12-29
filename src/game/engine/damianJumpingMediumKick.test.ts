import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CHARACTERS } from '../characters';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { getWorldBox } from './combatHelpers';
import { resolveNormalMove } from './inputBuffer';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

const cfg = CHARACTERS.damian;
const empty = createEmptyInput();
const kick = resolveNormalMove(cfg, 'a2M', false, true);

test('Airborne I selects the five medium kick cells with the longest active window', () => {
  assert.equal(kick.anim, 'airAttack2M');
  assert.deepEqual([kick.startup, kick.active, kick.recovery], [8, 10, 12]);
  assert.equal(resolveNormalMove(cfg, 'a2L', false, true).anim, 'airAttack2');
  assert.equal(resolveNormalMove(cfg, 'a2M', false, false).anim, 'attack2M');
  const meta = animationFor('damian', kick.anim);
  const png = readFileSync('public/assets/animations/damian/jumping-medium-kick.png');
  assert.equal(meta.frameCount, 5);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [kick.startup, kick.active, 4, 4, 4]);
  assert.equal(png.readUInt32BE(16), meta.frameCount * meta.frameWidth * SPRITE_BAKE_SCALE);
  assert.equal(png.readUInt32BE(20), meta.frameHeight * SPRITE_BAKE_SCALE);
});

function launch(facing: 1 | -1, distance: number, travel = 0) {
  const state = createMatchState('damian', 'soy', 'medium');
  state.phase = 'FIGHTING';
  const [a, b] = state.fighters;
  Object.assign(a, { state: 'IDLE', animId: 'idle', facing, x: 480 });
  Object.assign(b, { state: 'IDLE', animId: 'idle', facing: -facing, x: 480 + facing * distance });
  stepMatch(state, { ...empty, up: true, left: travel < 0, right: travel > 0 }, empty);
  return { state, a, b };
}

test('Medium kick plays the full flip on early misses in neutral and moving jumps', () => {
  for (const travel of [-1, 0, 1]) {
    const { state, a, b } = launch(1, 390, travel);
    const holds = [0, 0, 0, 0, 0];
    for (let t = 1; t <= 33; t++) {
      stepMatch(state, { ...empty, a2M: t === 3 }, empty);
      if (t >= 3 && t < 33) {
        assert.equal(a.animId, 'airAttack2M');
        assert.equal(a.animFrame === 1, t >= 11 && t < 21);
        holds[a.animFrame]++;
      }
    }
    assert.deepEqual(holds, [8, 10, 4, 4, 4]);
    assert.equal(a.animId, 'jumpDescent');
    assert.equal(b.health, b.maxHealth);
  }
});

test('The lower heel holds through hitstop, standing block and late hits on low guard', () => {
  for (const facing of [1, -1] as const) {
    for (const guard of ['none', 'standing', 'low']) {
      const { state, a, b } = launch(facing, 130);
      const low = guard === 'low';
      const blocked = guard === 'standing';
      const block = { ...empty, down: low, right: facing === 1, left: facing === -1 };
      const contact = low ? 27 : 15;
      for (let t = 1; t <= contact; t++) {
        const guarding = (low && t >= 21) || (blocked && t === contact);
        stepMatch(state, { ...empty, a2M: t === (low ? 18 : 7) }, guarding ? block : empty);
        if (t < contact) assert.equal(b.health, b.maxHealth);
      }
      assert.equal(b.state, blocked ? 'BLOCK_STAND' : 'HITSTUN');
      assert.equal(state.hitstopFrames, blocked ? 5 : 7);
      const spark = state.hitsparks.find(s => s.kind === 'flare');
      assert.ok(spark);
      const box = getWorldBox(a, kick.hitbox);
      assert.ok(spark.x >= box.left && spark.x <= box.right);
      assert.ok(spark.y >= box.top && spark.y <= box.bottom);
      const scale = cfg.spriteScale / SPRITE_BAKE_SCALE;
      assert.equal(spark.x, a.x + facing * 160 * scale);
      assert.equal(spark.y, a.y - 103 * scale);
      for (let pause = state.hitstopFrames; pause > 0; pause--) {
        stepMatch(state, empty, empty);
        assert.equal(a.animId, 'airAttack2M');
        assert.equal(a.animFrame, 1);
      }
      for (let t = 0; t < (low ? 8 : 20); t++) stepMatch(state, empty, empty);
      assert.equal(a.animId, 'jumpLand');
      assert.equal(b.health, b.maxHealth - (blocked ? 0 : 94));
    }
  }
});
