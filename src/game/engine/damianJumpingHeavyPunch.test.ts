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
const punch = resolveNormalMove(cfg, 'a1H', false, true);

test('Airborne L uses the heavy artwork and retains Jumping Fist combat data', () => {
  assert.deepEqual(punch, { ...cfg.moves.airA1, anim: 'airAttack1H' });
  assert.equal(resolveNormalMove(cfg, 'a1M', false, true).anim, 'airAttack1M');
  assert.equal(resolveNormalMove(cfg, 'a1L', false, true).anim, 'airAttack1');
  const meta = animationFor('damian', punch.anim);
  const png = readFileSync('public/assets/animations/damian/jumping-heavy-punch.png');
  assert.equal(meta.frameCount, 3);
  assert.equal(meta.loop, false);
  assert.deepEqual(meta.frameDurations, [punch.startup, punch.active, punch.recovery]);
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

test('All three jump directions show the full heavy swing on an early miss', () => {
  for (const travel of [-1, 0, 1]) {
    const { state, a, b } = launch(1, 390, travel);
    for (let t = 1; t <= 27; t++) {
      stepMatch(state, { ...empty, a1H: t === 5 }, empty);
      if (t >= 5 && t < 27) {
        assert.equal(a.animId, travel > 0 ? 'forwardAirAttack1H' : 'airAttack1H');
        assert.equal(a.animFrame, t < 10 ? 0 : t < 18 ? 1 : 2);
      }
    }
    assert.equal(a.animId, 'jumpDescent');
    assert.equal(b.health, b.maxHealth);
  }
});

test('Heavy punch holds the lowered fist through impact and follows through before touchdown', () => {
  for (const facing of [1, -1] as const) {
    for (const guard of ['none', 'standing', 'low']) {
      const { state, a, b } = launch(facing, 122);
      const blocked = guard === 'standing';
      const start = guard === 'low' ? 22 : 20;
      const block = { ...empty, right: facing === 1, left: facing === -1, down: guard === 'low' };
      let contact = false;
      for (let t = 1; t <= 42; t++) {
        const guarding = (guard === 'low' && t > start) || (blocked && t === start + 5);
        stepMatch(state, { ...empty, a1H: t === start }, guarding ? block : empty);
        if (t < start || a.animId === 'jumpLand') continue;
        assert.equal(a.animId, 'airAttack1H');
        assert.equal(a.animFrame, a.stateFrame < 5 ? 0 : a.stateFrame < 13 ? 1 : 2);
        if (!state.hitstopFrames) continue;
        assert.equal(a.animFrame, 1);
        if (contact) continue;
        contact = true;
        assert.equal(state.hitstopFrames, blocked ? 4 : 6);
        assert.equal(b.state, blocked ? 'BLOCK_STAND' : 'HITSTUN');
        const spark = state.hitsparks.find(s => s.kind === 'flare');
        assert.ok(spark);
        const box = getWorldBox(a, punch.hitbox);
        assert.ok(spark.x >= box.left && spark.x <= box.right);
        assert.ok(spark.y >= box.top && spark.y <= box.bottom);
        const scale = cfg.spriteScale / SPRITE_BAKE_SCALE;
        assert.equal(spark.x, a.x + facing * 158 * scale);
        assert.equal(spark.y, a.y - 117 * scale);
      }
      assert.ok(contact);
      assert.equal(a.animId, 'jumpLand');
      assert.equal(b.health, b.maxHealth - (blocked ? 0 : 83));
    }
  }
});
