import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { animationFor, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { GROUND_Y } from './constants';
import { createEmptyInput } from './inputs';
import { createMatchState, stepMatch } from './simulation';

function readPngDims(path: string): { width: number; height: number } {
  const buf = fs.readFileSync(path);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function makeFixture(p1Char: 'damian' | 'soy', p2Char: 'lorena', distance = 74) {
  const state = createMatchState(p1Char, p2Char, 'medium');
  state.phase = 'FIGHTING';
  state.fighters.forEach((f) => {
    f.state = 'IDLE';
    f.animId = 'idle';
    f.invulnFrames = 0;
  });
  const [attacker, lorena] = state.fighters;
  attacker.x = 600;
  lorena.x = attacker.x + distance;
  attacker.facing = 1;
  lorena.facing = -1;
  return { state, attacker, lorena };
}

test('Lorena Hitstun, Knockdown, Wakeup, and Defeat metadata match 2x PNG atlases without altering other fighters', () => {
  const specs = [
    { id: 'hitstun' as const, file: 'public/assets/animations/lorena/hitstun.png', fc: 2, fw: 192, fh: 200, px: 96, py: 184, dur: 6 },
    { id: 'knockdown' as const, file: 'public/assets/animations/lorena/knockdown.png', fc: 4, fw: 224, fh: 200, px: 112, py: 184, dur: 6 },
    { id: 'wakeup' as const, file: 'public/assets/animations/lorena/wakeup.png', fc: 3, fw: 224, fh: 200, px: 112, py: 184, dur: 5 },
    { id: 'defeat' as const, file: 'public/assets/animations/lorena/defeat.png', fc: 2, fw: 224, fh: 200, px: 112, py: 184, dur: 12 },
  ];

  for (const s of specs) {
    const meta = animationFor('lorena', s.id);
    assert.equal(meta.frameCount, s.fc);
    assert.equal(meta.frameWidth, s.fw);
    assert.equal(meta.frameHeight, s.fh);
    assert.equal(meta.footPivotX, s.px);
    assert.equal(meta.footPivotY, s.py);
    assert.equal(meta.frameDuration, s.dur);
    assert.equal(meta.loop, false);

    const png = readPngDims(s.file);
    assert.equal(png.width, s.fw * SPRITE_BAKE_SCALE * s.fc);
    assert.equal(png.height, s.fh * SPRITE_BAKE_SCALE);
  }

  for (const other of ['soy', 'damian', 'dylan'] as const) {
    assert.equal(animationFor(other, 'hitstun').frameCount, other === 'soy' ? 2 : 3);
    assert.equal(animationFor(other, 'knockdown').frameWidth, other === 'soy' ? 240 : 192);
    assert.equal(animationFor(other, 'wakeup').frameWidth, 192);
    assert.equal(animationFor(other, 'defeat').frameWidth, 192);
  }
});

test('Lorena HITSTUN visits face-hit and body-hit frames and recovers cleanly to IDLE or CROUCH', () => {
  const empty = createEmptyInput();
  for (const holdDown of [false, true]) {
    const { state, attacker, lorena } = makeFixture('damian', 'lorena', 72);
    stepMatch(state, { ...empty, a1M: true }, { ...empty, down: holdDown });

    let enteredHitstun = false;
    let recovered = false;
    const seen = new Set<number>();

    for (let t = 0; t < 60; t++) {
      stepMatch(state, empty, { ...empty, down: holdDown });
      if (String(lorena.state) === 'HITSTUN') {
        enteredHitstun = true;
        assert.equal(String(lorena.animId), 'hitstun');
        seen.add(lorena.animFrame);
      } else if (enteredHitstun) {
        recovered = true;
        assert.equal(String(lorena.state), holdDown ? 'CROUCH' : 'IDLE');
        assert.equal(String(lorena.animId), holdDown ? 'crouchIdle' : 'idle');
        break;
      }
      if (String(attacker.state) === 'ATTACK' && attacker.stateFrame > 40) break;
    }

    assert.equal(enteredHitstun, true, `expected Lorena to enter HITSTUN (holdDown=${holdDown})`);
    assert.equal(recovered, true, `expected Lorena to recover from HITSTUN (holdDown=${holdDown})`);
    assert.deepEqual([...seen].sort((a, b) => a - b), [0, 1]);
  }
});

test('Lorena KNOCKDOWN visits all 4 fall/supine frames, transitions to invulnerable 3-frame WAKEUP, and returns to IDLE', () => {
  const empty = createEmptyInput();
  const { state, attacker, lorena } = makeFixture('damian', 'lorena', 72);

  // Trigger sweeping knockdown attack from Damian (down + a2M triggers crouchA2 with knockdown: true)
  stepMatch(state, { ...empty, down: true, a2H: true }, empty);

  let enteredKd = false;
  let enteredWakeup = false;
  let returnedIdle = false;
  const kdFrames = new Set<number>();
  const wuFrames = new Set<number>();

  for (let t = 0; t < 160; t++) {
    stepMatch(state, empty, empty);
    if (String(lorena.state) === 'KNOCKDOWN') {
      enteredKd = true;
      assert.equal(String(lorena.animId), 'knockdown');
      kdFrames.add(lorena.animFrame);
    } else if (String(lorena.state) === 'WAKEUP') {
      if (!enteredWakeup) {
        enteredWakeup = true;
        assert.ok(lorena.invulnFrames > 0, 'wakeup should grant invulnerability frames');
        assert.equal(lorena.y, GROUND_Y);
      }
      assert.equal(String(lorena.animId), 'wakeup');
      wuFrames.add(lorena.animFrame);
    } else if (enteredWakeup && String(lorena.state) === 'IDLE') {
      returnedIdle = true;
      assert.equal(String(lorena.animId), 'idle');
      break;
    }
    if (t === 1 && String(attacker.state) !== 'ATTACK') {
      // fallback re-trigger not needed, assert later
    }
  }

  assert.equal(enteredKd, true, 'expected sweep to put Lorena into KNOCKDOWN');
  assert.equal(enteredWakeup, true, 'expected KNOCKDOWN to transition into WAKEUP');
  assert.equal(returnedIdle, true, 'expected WAKEUP to return cleanly to IDLE');
  assert.deepEqual([...kdFrames].sort((a, b) => a - b), [0, 1, 2, 3]);
  assert.deepEqual([...wuFrames].sort((a, b) => a - b), [0, 1, 2]);
});

test('Lorena plays all knockdown frames on KO defeat and both defeat frames on TIME_OVER loss', () => {
  const empty = createEmptyInput();

  // 1) KO outcome -> KNOCKDOWN[0..3] during ROUND_END
  {
    const { state, attacker, lorena } = makeFixture('damian', 'lorena', 72);
    lorena.health = 5;
    stepMatch(state, { ...empty, a1H: true }, empty);

    const seen = new Set<number>();
    for (let t = 0; t < 80; t++) {
      stepMatch(state, empty, empty);
      if (String(state.phase) === 'ROUND_END' && String(lorena.state) === 'KNOCKDOWN') {
        assert.equal(String(lorena.animId), 'knockdown');
        seen.add(lorena.animFrame);
      }
      if (String(attacker.state) === 'VICTORY' && seen.size === 4) break;
    }

    assert.equal(String(state.phase), 'ROUND_END');
    assert.equal(state.lastRoundOutcome?.kind, 'KO');
    assert.deepEqual([...seen].sort((a, b) => a - b), [0, 1, 2, 3]);
  }

  // 2) TIME_OVER outcome -> DEFEAT[0, 1] during ROUND_END
  {
    const { state, attacker, lorena } = makeFixture('damian', 'lorena', 160);
    attacker.health = 800;
    lorena.health = 400;
    state.timerSeconds = 1;
    state.timerSubFrame = 59;

    const seen = new Set<number>();
    for (let t = 0; t < 40; t++) {
      stepMatch(state, empty, empty);
      if (String(state.phase) === 'ROUND_END' && String(lorena.state) === 'DEFEAT') {
        assert.equal(String(lorena.animId), 'defeat');
        seen.add(lorena.animFrame);
      }
    }

    assert.equal(String(state.phase), 'ROUND_END');
    assert.equal(state.lastRoundOutcome?.kind, 'TIME_OVER');
    assert.deepEqual([...seen].sort((a, b) => a - b), [0, 1]);
  }
});
