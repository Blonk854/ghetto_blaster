import assert from 'node:assert/strict';
import { CHARACTERS } from '../src/game/characters';
import { createMatchState, stepMatch } from '../src/game/engine/simulation';
import { createEmptyInput } from '../src/game/engine/inputs';
import { updateChargeAndHistory, beginMove } from '../src/game/engine/commandParser';
import { consumeBufferedSpecial, consumeBufferedNormal, clearInputBuffer } from '../src/game/engine/inputBuffer';
import { stepFighterControl } from '../src/game/engine/fighterControl';
import { resolveCombatCollisions } from '../src/game/engine/combatCollision';
import { getFighterHurtbox } from '../src/game/engine/combatHelpers';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, STAGE_HEIGHT } from '../src/game/engine/constants';
import { createMatchCamera, stepMatchCamera } from '../src/game/engine/camera';
import { soyNormal, soySpecial } from '../src/game/soyMoves';
import { animationFor } from '../src/game/sprites/spriteMetadata';
import { MoveButton } from '../src/game/types';

const buttons: MoveButton[] = ['a1L','a1M','a1H','a2L','a2M','a2H'];
function fixture() {
  const state = createMatchState('soy','damian','medium');
  state.phase = 'FIGHTING';
  state.fighters.forEach(f => { f.state = 'IDLE'; f.invulnFrames = 0; });
  return state;
}
for (const facing of [1,-1] as const) for (const [motion,button,id] of [
  [[2,3,6],'a1L','special1'], [[2,1,4],'a2H','special2'], [[6,2,3],'a1M','special3'],
  [[6,2,3,6],'a1H','special3'],
] as const) {
  const state = fixture(), f = state.fighters[0]; f.facing = facing;
  motion.forEach((dir,i) => {
    const input = createEmptyInput();
    input.down = [1,2,3].includes(dir);
    if ([3,6].includes(dir)) input[facing === 1 ? 'right' : 'left'] = true;
    if ([1,4].includes(dir)) input[facing === 1 ? 'left' : 'right'] = true;
    if (i === motion.length - 1) input[button] = true;
    updateChargeAndHistory(f,input); f.prevInput = input;
  });
  assert.equal(consumeBufferedSpecial(f,false)?.id,id);
  assert.equal(consumeBufferedSpecial(f,true),null, 'No airborne World Warrior specials');
}
for (const context of ['stand','close','crouch','jump','neutral'] as const) {
  const animations = new Set();
  for (const button of buttons) {
    const state = fixture(), f = state.fighters[0], input = createEmptyInput();
    f.opponentDistance = context === 'close' ? 65 : 150; f.opponentGrounded = true;
    f.vx = context === 'jump' ? 3 : 0;
    input.down = context === 'crouch'; input[button] = true;
    updateChargeAndHistory(f,input);
    const move = consumeBufferedNormal(f,input,context === 'jump' || context === 'neutral')!;
    animations.add(move.anim);
    if (context === 'crouch' && button === 'a2H') assert(move.knockdown);
    if (context === 'crouch' && button === 'a2L') assert(!move.knockdown);
  }
  assert.equal(animations.size,6,`${context} must have six distinct normal animations`);
}
// Painted reactions use the attacker's hitstop and stun budget.
assert.equal(animationFor('soy', 'hitstun').frameCount, 2);
assert.equal(animationFor('soy', 'closeAbdomenHit').frameCount, 4);
assert.equal(animationFor('soy', 'closeHeadHit').frameCount, 3);
assert.equal(animationFor('soy', 'crouchingHit').frameCount, 2);
assert.equal(animationFor('soy', 'knockdown').frameCount, 6);
assert.equal(animationFor('soy', 'wakeup').frameCount, 8);
for (const facing of [1, -1] as const) {
  for (const holdDown of [false, true]) {
    const state = fixture(), [soy, damian] = state.fighters;
    soy.x = 500;
    damian.x = soy.x + 74 * facing;
    const fall: number[] = [], rise: number[] = [];
    for (let tick = 0; tick < 100; tick++) {
      stepMatch(state, { ...createEmptyInput(), down: holdDown },
        { ...createEmptyInput(), down: true, a2H: tick === 0 });
      if (state.hitstopFrames) continue;
      if (soy.state === 'KNOCKDOWN') {
        assert.equal(soy.animId, 'knockdown');
        fall.push(soy.animFrame);
      } else if (soy.state === 'WAKEUP') {
        assert.equal(soy.animId, 'wakeup');
        assert.equal(soy.y, GROUND_Y);
        assert.equal(soy.invulnFrames, 14 - rise.length);
        rise.push(soy.animFrame);
      } else if (rise.length) break;
    }
    assert.deepEqual(fall, [3, 4, 4, 4, 4, 13].flatMap((n, i) => Array(n).fill(i)));
    assert.deepEqual(rise, Array.from({ length: 15 }, (_, tick) => Math.floor(tick / 2)));
    assert.equal(soy.animId, holdDown ? 'crouchIdle' : 'idle');
  }
  // A long launch must not show ground impact or the resting pose in the air.
  for (const ko of [false, true]) {
    const state = fixture(), [soy, damian] = state.fighters;
    soy.x = 500;
    damian.x = soy.x + 74 * facing;
    soy.y = GROUND_Y - 40;
    soy.facing = facing;
    damian.facing = facing === 1 ? -1 : 1;
    if (ko) soy.health = 1;
    const move = CHARACTERS.damian.moves.a1H;
    beginMove(state, damian, move);
    damian.stateFrame = move.startup - 1;
    const seen = new Set<number>();
    for (let tick = 0; tick < 80; tick++) {
      stepMatch(state, createEmptyInput(), createEmptyInput());
      if (soy.animId !== 'knockdown') break;
      if (soy.y < GROUND_Y) assert(soy.animFrame < 2);
      seen.add(soy.animFrame);
    }
    assert.deepEqual([...seen], [0, 1, 2, 3, 4, 5]);
    assert.equal(soy.animId, ko ? 'knockdown' : 'wakeup');
  }
  for (const [button, holdDown, holds] of [
    ['a2L', true, [5, 9]],
    ['a2M', false, [7, 12]],
  ] as const) {
    const state = fixture(), [soy, damian] = state.fighters;
    soy.x = 500;
    damian.x = soy.x + 96 * facing;
    const down = { ...createEmptyInput(), down: true };
    for (let i = 0; i < 8; i++) stepMatch(state, down, createEmptyInput());
    assert.equal(soy.animId, 'crouchIdle');
    const top = getFighterHurtbox(soy).top;
    const health = soy.health, move = CHARACTERS.damian.moves[button];
    const frames: number[] = [];
    for (let tick = 0; tick < 60; tick++) {
      const input = holdDown || !frames.length ? down : createEmptyInput();
      stepMatch(state, input, { ...createEmptyInput(), [button]: tick === 0 });
      if (soy.state !== 'HITSTUN') {
        if (frames.length) break;
        continue;
      }
      assert.equal(soy.animId, 'crouchingHit');
      assert.equal(soy.y, GROUND_Y);
      assert.equal(getFighterHurtbox(soy).top, top);
      frames.push(soy.animFrame);
    }
    assert.equal(health - soy.health, move.damage);
    assert.equal(frames.length, move.hitstop + move.hitstun);
    assert.deepEqual(frames, [...Array(move.hitstop + holds[0]).fill(0), ...Array(holds[1]).fill(1)]);
    assert.equal(soy.animId, holdDown ? 'crouchIdle' : 'idle');
  }
  for (const [button, distance, reaction, holds] of [
    ['a1L', 85, 'hitstun', [7, 6]],
    ['a1M', 85, 'hitstun', [9, 9]],
    ['a2M', 85, 'hitstun', [10, 9]],
    ['a1L', 84, 'closeHeadHit', [3, 4, 6]],
    ['a1M', 84, 'closeAbdomenHit', [3, 3, 6, 6]],
    ['a2M', 84, 'closeAbdomenHit', [4, 3, 6, 6]],
  ] as const) {
    const state = fixture(), [soy, damian] = state.fighters;
    soy.x = 500;
    damian.x = soy.x + distance * facing;
    const health = soy.health, move = CHARACTERS.damian.moves[button];
    const frames: number[] = [];
    for (let tick = 0; tick < 60; tick++) {
      const down = button === 'a2M' && frames.length > 0;
      stepMatch(state, { ...createEmptyInput(), down }, { ...createEmptyInput(), [button]: tick === 0 });
      if (soy.state !== 'HITSTUN') {
        if (frames.length) break;
        continue;
      }
      assert.equal(soy.animId, reaction);
      assert.equal(soy.y, GROUND_Y);
      assert.equal(soy.facing, facing);
      frames.push(soy.animFrame);
    }
    assert.equal(health - soy.health, move.damage);
    assert.equal(frames.length, move.hitstop + move.hitstun);
    assert.deepEqual(frames, holds.flatMap((n, frame) =>
      Array(n + (frame === 0 ? move.hitstop : 0)).fill(frame)));
    assert.equal(soy.animId, button === 'a2M' ? 'crouchIdle' : 'idle');
  }
  for (const [button, distance, crouched, blocking, expected] of [
    ['a1M', 85, false, false, 'hitstun'],
    ['a1L', 85, false, false, 'hitstun'],
    ['a1L', 74, false, false, 'closeHeadHit'],
    ['a1L', 74, false, true, 'blockStand'],
    ['a1L', 74, true, false, 'crouchingHit'],
    ['a2L', 74, false, false, 'hitstun'],
    ['a2M', 74, true, false, 'crouchingHit'],
    ['a2L', 74, true, true, 'blockCrouch'],
    ['a2H', 74, true, false, 'knockdown'],
    ['a1M', 74, false, true, 'blockStand'],
    ['a1H', 74, false, false, 'knockdown'],
  ] as const) {
    const state = fixture(), [soy, damian] = state.fighters;
    soy.x = 500;
    soy.facing = facing;
    if (crouched) soy.state = 'CROUCH';
    damian.x = soy.x + distance * facing;
    damian.facing = facing === 1 ? -1 : 1;
    const move = CHARACTERS.damian.moves[button];
    beginMove(state, damian, move);
    damian.stateFrame = move.startup;
    const input = createEmptyInput();
    input.down = crouched;
    if (blocking) input[facing === 1 ? 'left' : 'right'] = true;
    resolveCombatCollisions(state, [input, createEmptyInput()]);
    assert.equal(soy.animId, expected, button + ' at ' + distance);
  }
  // A projectile can interrupt the crouching uppercut while low or during its rise.
  for (const [tick, expected] of [[0, 'crouchingHit'], [5, 'hitstun'], [14, 'crouchingHit']] as const) {
    const state = fixture(), soy = state.fighters[0];
    soy.facing = facing;
    beginMove(state, soy, soyNormal(CHARACTERS.soy, 'a1H', 'crouch'));
    soy.stateFrame = tick;
    state.projectiles.push({
      id: state.nextEntityId++, ownerSlot: 1, x: soy.x, y: GROUND_Y - 60, vx: -4 * facing,
      radius: 10, damage: 30, chipDamage: 2, hitstun: 16, blockstun: 8,
      color: '#fff', coreColor: '#fff', framesLeft: 10,
    });
    resolveCombatCollisions(state, [createEmptyInput(), createEmptyInput()]);
    assert.equal(soy.animId, expected);
    assert.equal(soy.currentMove, null);
  }
  // Soy's close elbow is a mid for blocking, but makes contact at head height.
  const mirror = createMatchState('soy', 'soy', 'medium');
  const [defender, attacker] = mirror.fighters;
  mirror.phase = 'FIGHTING';
  mirror.fighters.forEach(f => { f.state = 'IDLE'; f.invulnFrames = 0; });
  defender.x = 500;
  attacker.x = defender.x + facing * 74;
  for (let tick = 0; tick < 10 && defender.state !== 'HITSTUN'; tick++) {
    stepMatch(mirror, createEmptyInput(), { ...createEmptyInput(), a1L: tick === 0 });
  }
  assert.equal(attacker.animId, 'ryu_close_a1L');
  assert.equal(defender.animId, 'closeHeadHit');
}
// Touchdown advances the animation clock once. Show the dip for two ticks
// and the rise for three, whether the jump or an air normal hits the floor.
function checkLanding(state: ReturnType<typeof fixture>) {
  const [soy] = state.fighters;
  const x = soy.x;
  for (const frame of [0, 0, 1, 1, 1]) {
    assert.equal(soy.state, 'LAND');
    assert.equal(soy.animId, 'jumpLand');
    assert.equal(soy.animFrame, frame);
    assert.equal(soy.y, GROUND_Y);
    assert.equal(soy.x, x);
    assert.equal(soy.currentMove, null);
    stepMatch(state, createEmptyInput(), createEmptyInput());
  }
  assert.equal(soy.animId, 'idle');
}

// Neutral jump reuses the extended drawing before landing in either facing.
for (const facing of [1, -1] as const) {
  const state = fixture(), [soy, opponent] = state.fighters;
  soy.x = 600;
  opponent.x = soy.x + facing * 250;
  const poses: number[] = [];
  for (let tick = 0; tick < 60; tick++) {
    stepMatch(state, { ...createEmptyInput(), up: tick === 0 }, createEmptyInput());
    assert.equal(soy.x, 600);
    assert.equal(soy.facing, facing);
    if (soy.state === 'LAND') break;
    assert.equal(soy.animId, 'neutralJump');
    assert(soy.y < GROUND_Y);
    if (poses[poses.length - 1] !== soy.animFrame) poses.push(soy.animFrame);
  }
  assert.deepEqual(poses, [0, 1, 0]);
  checkLanding(state);
}
// Only forward takeoffs play the six-drawing flip.
for (const facing of [1, -1] as const) for (const forward of [true, false]) {
  const state = fixture(), [soy, opponent] = state.fighters;
  soy.x = 600;
  opponent.x = soy.x + facing * 300;
  const dir = forward ? facing : -facing;
  const frames = new Set<number>();
  for (let tick = 0; tick < 60; tick++) {
    const input = createEmptyInput();
    if (tick === 0) { input.up = true; input[dir === 1 ? 'right' : 'left'] = true; }
    stepMatch(state, input, createEmptyInput());
    if (soy.state === 'LAND') break;
    assert.equal(soy.animId === 'forwardJump', forward);
    frames.add(soy.animFrame);
  }
  assert.equal(soy.state, 'LAND');
  assert.equal(Math.sign(soy.x - 600), dir);
  if (forward) assert.deepEqual([...frames], [0, 1, 2, 3, 4, 5]);
  checkLanding(state);
}
for (const facing of [1, -1] as const) {
  const state = fixture(), [soy, opponent] = state.fighters;
  soy.x = 500;
  opponent.x = soy.x + facing * 400;
  for (let tick = 0; tick < 50 && soy.state !== 'LAND'; tick++) {
    const input = createEmptyInput();
    if (tick === 0) { input.up = true; input[facing === 1 ? 'right' : 'left'] = true; }
    if (tick === 32) input.a2H = true;
    stepMatch(state, input, createEmptyInput());
    if (tick === 32) assert.equal(soy.animId, 'ryu_jump_a2H');
  }
  checkLanding(state);
}
// An early traveling normal has 18, 11 or just one airborne tick left.
// Count the apex as part of the tuck and never loop back out of high guard.
for (const facing of [1, -1] as const) for (const direction of [0, facing, -facing]) {
  const empty = createEmptyInput();
  for (const button of buttons) {
    const match = fixture(), [fighter, opponent] = match.fighters;
    fighter.x = 480;
    opponent.x = fighter.x + facing * 390;
    stepMatch(match, { ...empty, up: true, right: direction > 0, left: direction < 0 }, empty);
    assert.equal(fighter.animId, direction === facing ? 'forwardJump' : 'neutralJump');
    stepMatch(match, { ...empty, [button]: true }, empty);
    assert.equal(fighter.animId, `ryu_${direction ? 'jump' : 'neutral'}_${button}`);
    const poses = [];
    for (let i = 0; i < 45 && fighter.state !== 'LAND'; i++) {
      stepMatch(match, empty, empty);
      if (fighter.state !== 'JUMP') continue;
      assert.equal(fighter.facing, facing);
      assert.equal(fighter.vx, 0);
      assert(fighter.y < GROUND_Y);
      assert.equal(fighter.animId, direction === 0 ? 'neutralJump' : fighter.vy <= 2.2 ? 'jumpApex' : 'jumpDescent');
      poses.push(fighter.animFrame);
    }
    if (direction !== 0) {
      const holds = button.endsWith('L') ? [4, 4, 10] : button.endsWith('M') ? [3, 4, 4] : [0, 0, 1];
      assert.deepEqual(poses, holds.flatMap((ticks, frame) => Array(ticks).fill(frame)), button);
    } else {
      assert(poses.length > 0);
      assert.equal(poses.at(-1), 0);
    }
    checkLanding(match);
  }
}
// Hadouken uses two 100 ms wind-ups, then holds the palms out through recovery.
const hadouken = animationFor('soy', 'special1');
assert.deepEqual([hadouken.frameCount, hadouken.frameWidth, hadouken.frameHeight], [3, 224, 200]);
for (const facing of [1, -1] as const) for (const [button, speed] of [
  ['a1L', 5.2], ['a1M', 7.4], ['a1H', 9.6],
] as const) {
  const state = fixture(), [soy, opponent] = state.fighters;
  // Keep even the heavy projectile out of hitstop until after recovery.
  soy.x = facing === 1 ? 200 : 760;
  opponent.x = soy.x + facing * 500;
  const forward = facing === 1 ? 'right' : 'left';
  const empty = createEmptyInput();
  stepMatch(state, { ...empty, down: true }, empty);
  stepMatch(state, { ...empty, down: true, [forward]: true }, empty);
  const start = soy.x;
  for (let tick = 0; tick < 41; tick++) {
    stepMatch(state, tick ? empty : { ...empty, [forward]: true, [button]: true }, empty);
    assert.equal(soy.animId, 'special1');
    assert.equal(soy.animFrame, tick < 6 ? 0 : tick < 12 ? 1 : 2);
    assert.equal(soy.x, start);
    assert.equal(soy.y, GROUND_Y);
    if (tick < 12) assert.equal(state.projectiles.length, 0);
    if (tick === 12) {
      assert.equal(state.projectiles.length, 1);
      const [ball] = state.projectiles;
      assert.equal(ball.vx, speed * facing);
      // Wrist contact in the 2x release drawing, relative to the foot pivot.
      const scale = CHARACTERS.soy.spriteScale / 2;
      assert(Math.hypot((ball.x - soy.x) * facing - 214 * scale, ball.y - soy.y + 202 * scale) < ball.radius);
    }
  }
  stepMatch(state, empty, empty);
  assert.equal(soy.animId, 'idle');
  for (let i = 0; i < 30 && state.projectiles.length; i++) stepMatch(state, empty, empty);
  assert.equal(opponent.maxHealth - opponent.health, 85);

  // Full extension reaches beyond a point-blank defender, including a low guard.
  const close = createMatchState('soy', 'lorena', 'medium');
  close.phase = 'FIGHTING';
  const [attacker, defender] = close.fighters;
  attacker.x = 480;
  attacker.facing = facing;
  defender.x = attacker.x + facing * 60;
  defender.state = 'IDLE';
  defender.invulnFrames = 0;
  beginMove(close, attacker, soySpecial(CHARACTERS.soy.moves.special1, button));
  for (let tick = 1; tick <= 12; tick++) stepMatch(close, empty, { ...empty, down: true, [forward]: true });
  assert.equal(attacker.animFrame, 2);
  assert.equal(defender.state, 'BLOCK_CROUCH');
  assert.equal(defender.maxHealth - defender.health, 16);
  assert.equal(close.projectiles.length, 0);
}
// At this spacing both palm thrusts reach past the midpoint on release.
{
  const state = createMatchState('soy', 'soy', 'medium');
  state.phase = 'FIGHTING';
  state.fighters.forEach((f, i) => {
    f.x = 380 + 200 * i;
    f.facing = i ? -1 : 1;
    f.invulnFrames = 0;
    beginMove(state, f, CHARACTERS.soy.moves.special1);
  });
  for (let i = 0; i < 12; i++) stepMatch(state, createEmptyInput(), createEmptyInput());
  assert.equal(state.projectiles.length, 0);
  assert(state.audioEvents.includes('block'));
  for (const f of state.fighters) assert.equal(f.health, f.maxHealth);
}
// Forward, down, down-forward + punch. The ascent covers the original
// travel distance, then Soy turns underneath his fist and drops in place.
for (const facing of [1, -1] as const) for (const [button, travel, flight] of [
  ['a1L', 41.6, 26], ['a1M', 84, 35], ['a1H', 123, 41],
] as const) {
  const state = fixture(), [soy, opponent] = state.fighters;
  soy.x = 480;
  soy.facing = facing;
  opponent.x = soy.x + facing * 370;
  const forward = facing === 1 ? 'right' : 'left';
  const empty = createEmptyInput();
  stepMatch(state, { ...empty, [forward]: true }, empty);
  stepMatch(state, { ...empty, down: true }, empty);
  const start = soy.x;
  const poses: number[] = [];
  for (let tick = 0; tick < flight + 2 + 18; tick++) {
    stepMatch(state, tick ? empty : { ...empty, [forward]: true, down: true, [button]: true }, empty);
    assert.equal(soy.animId, 'special3');
    assert.equal(soy.facing, facing);
    assert.equal(soy.y < GROUND_Y, tick >= 3 && tick < flight + 2);
    if (tick < 3) assert.equal(soy.x, start);
    if (tick >= 2 + Math.floor(flight / 2)) assert(Math.abs(soy.x - start - travel * facing) < 0.001);
    if (tick >= flight + 2) {
      assert.equal(soy.state, 'LAND');
      assert.equal(soy.animFrame, 9 + Math.floor((tick - flight - 2) / 6));
    }
    if (poses.at(-1) !== soy.animFrame) poses.push(soy.animFrame);
  }
  assert.deepEqual(poses, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  stepMatch(state, empty, empty);
  assert.equal(soy.animId, 'idle');
  assert.equal(opponent.health, opponent.maxHealth);

  const close = fixture(), [attacker, target] = close.fighters;
  attacker.x = 460;
  target.x = attacker.x + facing * 90;
  attacker.facing = facing;
  const camera = createMatchCamera(close);
  beginMove(close, attacker, soySpecial(CHARACTERS.soy.moves.special3!, button));
  for (let i = 0; i < 100 && attacker.currentMove; i++) {
    const before = target.health;
    stepMatch(close, empty, empty);
    stepMatchCamera(camera, close);
    if (target.health < before) assert.equal(attacker.animFrame, 3);
    if (attacker.animFrame >= 3 && attacker.animFrame <= 8) {
      const fistHeight = [471, 465, 456, 448, 452, 445][attacker.animFrame - 3];
      const top = Math.round(attacker.y) - fistHeight * CHARACTERS.soy.spriteScale / 2;
      assert(STAGE_HEIGHT / 2 + (top - camera.y) * camera.zoom > 78, 'Raised fist behind HUD');
      assert(STAGE_HEIGHT / 2 + (target.y - camera.y) * camera.zoom < STAGE_HEIGHT - 4);
    }
  }
  assert.equal(target.maxHealth - target.health, 125);
  assert.equal(attacker.state, 'LAND');
}
// The fist passes back over Soy's head partway through the active window.
// Measure the defender's near edge at the height of the raised fist.
for (const facing of [1, -1] as const) for (const [tick, reach] of [[3, 64], [12, 42]] as const) {
  for (const gap of [0, 1]) {
    const state = fixture(), [soy, target] = state.fighters;
    const empty = createEmptyInput();
    soy.facing = facing;
    soy.x = 460;
    beginMove(state, soy, soySpecial(CHARACTERS.soy.moves.special3!, 'a1H'));
    for (let i = 0; i < tick; i++) stepFighterControl(state, soy, target, empty);
    const hurt = getFighterHurtbox(target);
    target.x = soy.x + facing * (reach + gap + (hurt.right - hurt.left) / 2);
    target.y = soy.y - 276;
    resolveCombatCollisions(state, [empty, empty]);
    assert.equal(target.maxHealth - target.health, gap ? 0 : 125);
  }
}
// Quarter-circle back + kick plays complete turns between the same wind-up and exit.
for (const facing of [1, -1] as const) for (const [button, turns] of [
  ['a2L', 2], ['a2M', 3], ['a2H', 4],
] as const) {
  const state = fixture(), [soy, opponent] = state.fighters;
  soy.x = 480;
  opponent.x = soy.x + facing * 370;
  const back = facing === 1 ? 'left' : 'right';
  const empty = createEmptyInput();
  stepMatch(state, { ...empty, down: true }, empty);
  stepMatch(state, { ...empty, down: true, [back]: true }, empty);
  const frames = [
    0, 0, 1, 2, 2, 3, 3,
    ...Array(turns).fill([4, 4, 5, 5, 6, 6, 7, 7]).flat(),
    8, 8, 8, 9, 9, 9, 10, 10, 10,
  ];
  for (const [tick, frame] of frames.entries()) {
    const x = soy.x;
    stepMatch(state, tick ? empty : { ...empty, [back]: true, [button]: true }, empty);
    assert.equal(soy.animId, 'special2');
    assert.equal(soy.animFrame, frame);
    assert.equal(soy.facing, facing);
    assert.equal(soy.y < GROUND_Y, frame >= 4);
    assert.equal(Math.sign(soy.x - x), frame < 4 ? 0 : facing);
  }
  for (let tick = 0; tick <= 12; tick++) {
    stepMatch(state, empty, empty);
    assert.equal(soy.state, tick < 12 ? 'LAND' : 'IDLE');
    assert.equal(soy.y, GROUND_Y);
    assert.equal(soy.animId, 'idle');
  }
  assert.equal(opponent.health, opponent.maxHealth);
}
// Test both sides during each quarter turn, including the edge of the shoe.
for (const facing of [1, -1] as const) for (const side of [1, -1]) {
  for (let spin = 0; spin < 8; spin++) for (const distance of [120, 124]) {
    const state = fixture(), [soy, opponent] = state.fighters;
    const move = soySpecial(CHARACTERS.soy.moves.special2, 'a2H');
    soy.facing = facing;
    soy.x = 480;
    beginMove(state, soy, move);
    soy.stateFrame = move.startup + 8 + spin;
    soy.y = GROUND_Y - 36;
    const halfWidth = (getFighterHurtbox(opponent).right - getFighterHurtbox(opponent).left) / 2;
    opponent.x = soy.x + facing * side * (distance + halfWidth);
    resolveCombatCollisions(state, [createEmptyInput(), createEmptyInput()]);
    const extended = side === 1 ? spin === 2 || spin === 3 : spin === 6 || spin === 7;
    assert.equal(opponent.maxHealth - opponent.health, extended && distance === 120 ? 105 : 0);
  }
}
for (const id of ['special2','special3'] as const) for (const button of ['a1L','a1M','a1H'] as const) {
  const state = fixture(), [f,opp] = state.fighters;
  const move = soySpecial(CHARACTERS.soy.moves[id]!,button);
  beginMove(state,f,move);
  let leftGround = false, landed = false;
  for (let tick=0;tick<160;tick++) {
    stepFighterControl(state,f,opp,createEmptyInput());
    if (f.stateFrame < move.startup && !leftGround) assert.equal(f.y,GROUND_Y);
    if (f.y < GROUND_Y) leftGround = true;
    if (leftGround && f.state === 'LAND') { landed=true; break; }
  }
  assert(leftGround && landed,`${id} must launch and land`);
  for (let i=1;i<move.landRecovery!;i++) {
    stepFighterControl(state,f,opp,createEmptyInput()); assert.equal(f.state,'LAND');
  }
}
for (const [button, anim, release] of [['a1M','shoulderThrow',16], ['a1H','hipThrow',13]] as const)
for (const facing of [1,-1] as const) for (const backward of [false,true]) {
  for (const scenario of ['standing','crouching','corner','miss']) {
    const state = scenario === 'corner' ? createMatchState('lorena','soy','medium') : fixture();
    state.phase = 'FIGHTING';
    const soy = state.fighters[scenario === 'corner' ? 1 : 0], opp = state.fighters[1 - soy.slot];
    const direction = backward ? -facing : facing;
    soy.x = scenario === 'corner'
      ? (direction > 0 ? ARENA_RIGHT : ARENA_LEFT) - (backward ? 0 : 74 * facing)
      : 480;
    opp.x = soy.x + 74 * facing;
    for (const f of state.fighters) {
      f.state = 'IDLE'; f.animId = 'idle'; f.invulnFrames = 0;
    }
    if (scenario === 'miss') opp.invulnFrames = 10;
    const guard = { ...createEmptyInput(), down: scenario === 'crouching', [facing > 0 ? 'right' : 'left']: true };
    const holds = Array(9).fill(0);
    const hp = opp.health;
    for (let t = 0; t < 40; t++) {
      const input = createEmptyInput();
      if (!t) { input[button] = true; input[direction > 0 ? 'right' : 'left'] = true; }
      const frozen = state.hitstopFrames > 0;
      if (soy.slot === 0) stepMatch(state,input,guard);
      else stepMatch(state,guard,input);
      if (frozen) continue;
      if (soy.state === 'IDLE') break;
      assert.equal(soy.animId,anim);
      assert.equal(soy.y,GROUND_Y);
      const low = anim === 'hipThrow' && soy.animFrame >= 2 && soy.animFrame <= 7;
      assert.equal(getFighterHurtbox(soy).top < GROUND_Y - 120, !low);
      holds[soy.animFrame]++;
      for (const f of state.fighters) assert(f.x >= ARENA_LEFT && f.x <= ARENA_RIGHT);
      if (scenario === 'miss' || soy.stateFrame < 2) {
        assert.equal(opp.health,hp);
        continue;
      }
      assert.equal(opp.state,'KNOCKDOWN');
      assert.equal(hp - opp.health,120);
      if (soy.stateFrame === 7) {
        assert.equal(soy.x,opp.x);
        assert(opp.y < GROUND_Y - (anim === 'hipThrow' ? 105 : 125));
        assert.equal(soy.facing,facing);
      }
      if (soy.stateFrame === release) {
        assert.equal(soy.animFrame,anim === 'hipThrow' ? 4 : 5);
        assert.equal(Math.sign(opp.x - soy.x),direction);
        assert.equal(Math.sign(opp.vx),direction);
        assert(opp.vy > 0 && opp.y < GROUND_Y);
      }
    }
    assert.deepEqual(holds,[4,3,3,3,3,3,3,3,3]);
    assert.equal(soy.animId,'idle');
    assert.equal(opp.y,GROUND_Y);
    if (scenario !== 'miss') assert.equal(Math.sign(opp.x - soy.x),direction);
  }
}
{
  const state=fixture(),[f,opp]=state.fighters;
  beginMove(state,f,CHARACTERS.soy.moves.special1);
  for(let i=0;i<12;i++) stepFighterControl(state,f,opp,createEmptyInput());
  assert.equal(state.projectiles.length,1);
  beginMove(state,f,CHARACTERS.soy.moves.special1);
  assert(!f.currentMove?.projectile);
  clearInputBuffer(f);
}
// The shared five-pose straight must reach full extension on the first
// damaging tick for both strengths, and hold it until recovery starts.
for (const button of ['a1M', 'a1H'] as const) {
  const state = fixture();
  const [soy, opponent] = state.fighters;
  const move = CHARACTERS.soy.moves[button];
  soy.x = 500;
  opponent.x = 700;
  const counts = [0, 0, 0, 0, 0];
  for (let tick = 0; tick < move.startup + move.active + move.recovery; tick++) {
    const input = createEmptyInput();
    input[button] = tick === 0;
    stepMatch(state, input, createEmptyInput());
    assert.equal(soy.animId, move.anim);
    assert.equal(soy.animFrame === 2, tick >= move.startup && tick < move.startup + move.active);
    counts[soy.animFrame]++;
  }
  assert.deepEqual(counts, [
    Math.ceil(move.startup / 2), Math.floor(move.startup / 2), move.active,
    Math.ceil(move.recovery / 2), Math.floor(move.recovery / 2),
  ]);
}
// Painted normals stay grounded and connect on the contact drawing.
for (const facing of [1, -1] as const) {
  for (const [button, anim, contact, holds] of [
    ['a1L', 'attack1L', 1, [5, 3, 7]],
    ['a1M', 'attack1M', 2, [4, 4, 4, 6, 6]],
    ['a1H', 'attack1H', 2, [6, 6, 5, 9, 9]],
    ['a2L', 'attack2L', 2, [3, 3, 4, 4, 4]],
    ['a2M', 'attack2M', 2, [5, 4, 4, 7, 6]],
    ['a2H', 'attack2H', 2, [7, 6, 5, 10, 10]],
    ['a1L', 'ryu_close_a1L', 1, [4, 3, 7]],
    ['a1M', 'ryu_close_a1M', 4, [2, 1, 2, 1, 4, 5, 2, 3, 2]],
    ['a1H', 'ryu_close_a1H', 2, [5, 4, 5, 10, 9]],
    ['a2L', 'ryu_close_a2L', 2, [2, 2, 3, 4, 3]],
    ['a2M', 'ryu_close_a2M', 3, [2, 2, 2, 4, 2, 2, 3, 3, 2]],
    ['a2H', 'ryu_close_a2H', 4, [3, 2, 2, 2, 5, 7, 6, 6]],
    ['a1L', 'ryu_crouch_a1L', 1, [4, 3, 7]],
    ['a1M', 'ryu_crouch_a1M', 1, [6, 4, 12]],
    ['a1H', 'ryu_crouch_a1H', 2, [5, 4, 5, 19]],
    ['a2L', 'ryu_crouch_a2L', 1, [4, 3, 7]],
    ['a2M', 'ryu_crouch_a2M', 1, [6, 4, 12]],
    ['a2H', 'ryu_crouch_a2H', 1, [9, 5, 7, 6, 6]],
  ] as const) {
    const state = fixture();
    const [soy, opponent] = state.fighters;
    soy.x = 600;
    opponent.x = soy.x + facing * (anim.startsWith('attack') ? 100 : 70);
    const crouching = anim.startsWith('ryu_crouch_');
    const holdDown = crouching && facing === 1;
    let crouchingBounds: ReturnType<typeof getFighterHurtbox> | undefined;
    if (crouching) {
      const down = { ...createEmptyInput(), down: true };
      for (let i = 0; i < 8; i++) stepMatch(state, down, createEmptyInput());
      assert.equal(soy.animId, 'crouchIdle');
      crouchingBounds = getFighterHurtbox(soy);
    }
    const initialHealth = opponent.health;
    const counts = holds.map(() => 0);
    for (let tick = 0; tick < 90; tick++) {
      const frozen = state.hitstopFrames > 0;
      const before = opponent.health;
      const input = createEmptyInput();
      input[button] = tick === 0;
      input.down = crouching && (tick === 0 || holdDown);
      stepMatch(state, input, createEmptyInput());
      if (soy.state !== 'ATTACK') break;
      assert.equal(soy.animId, anim);
      assert.equal(soy.facing, facing);
      assert.equal(soy.y, GROUND_Y);
      if (crouchingBounds) {
        const rises = anim === 'ryu_crouch_a1H' && (soy.animFrame === 1 || soy.animFrame === 2);
        if (rises) assert.equal(getFighterHurtbox(soy).top, GROUND_Y - CHARACTERS.soy.pushHeight);
        else assert.deepEqual(getFighterHurtbox(soy), crouchingBounds);
      }
      const move = soy.currentMove!;
      if (crouching && button.startsWith('a2')) {
        assert.equal(move.hitLevel, 'low');
        assert.equal(move.knockdown, button === 'a2H');
      }
      assert.equal(soy.animFrame === contact,
        soy.stateFrame >= move.startup && soy.stateFrame < move.startup + move.active);
      if (!frozen) counts[soy.animFrame]++;
      if (opponent.health < before) {
        assert.equal(soy.animFrame, contact);
        if (anim === 'ryu_crouch_a2H') assert.equal(opponent.state, 'KNOCKDOWN');
      }
    }
    assert.equal(soy.state, holdDown ? 'CROUCH' : 'IDLE');
    assert.equal(soy.animId, holdDown ? 'crouchIdle' : 'idle');
    assert(opponent.health < initialHealth);
    if (crouching) {
      const crouchDamage = { a1L: 40, a1M: 70, a1H: 105, a2L: 40, a2M: 70, a2H: 105 };
      assert.equal(initialHealth - opponent.health, crouchDamage[button]);
    }
    assert.deepEqual(counts, holds);
  }
}
// Select each normal at its intended range, then test just inside and outside the painted limb.
for (const facing of [1, -1] as const) for (const gap of [-3, 3]) for (const [button, anim, edge, damage] of [
  ['a1L', 'attack1L', 374, 42],
  ['a1L', 'ryu_close_a1L', 282, 40],
  ['a1M', 'ryu_close_a1M', 298, 70],
  ['a1H', 'ryu_close_a1H', 322, 105],
  ['a2L', 'attack2L', 386, 46], ['a2M', 'attack2M', 386, 78],
  ['a2L', 'ryu_close_a2L', 459, 40], ['a2M', 'ryu_close_a2M', 441, 70],
  ['a2H', 'ryu_close_a2H', 537, 105],
] as const) {
  const state = fixture(), [soy, opponent] = state.fighters;
  soy.x = 600;
  opponent.x = soy.x + facing * (anim.startsWith('attack') ? 100 : 70);
  const health = opponent.health;
  stepMatch(state, { ...createEmptyInput(), [button]: true }, createEmptyInput());
  assert.equal(soy.animId, anim);
  const reach = (edge / 2 - animationFor('soy', anim).footPivotX) * CHARACTERS.soy.spriteScale;
  const halfWidth = getFighterHurtbox(opponent).right - opponent.x;
  opponent.x = soy.x + facing * (reach + gap + halfWidth);
  for (let i = 0; i < 60 && soy.state === 'ATTACK'; i++) {
    stepMatch(state, createEmptyInput(), createEmptyInput());
  }
  assert.equal(soy.animId, 'idle');
  assert.equal(health - opponent.health, gap < 0 ? damage : 0);
}
// Test the edge of each painted arm in its 2x cell, relative to the x=192 pivot.
// The uppercut rises above a crouching defender, so test its reach standing.
for (const facing of [1, -1] as const) for (const [button, edge] of [
  ['a1L', 440], ['a1M', 440], ['a1H', 348],
] as const) {
  const reach = (edge - 192) / 2 * CHARACTERS.soy.spriteScale;
  for (const gap of [-3, 3]) {
    const state = fixture(), [soy, opponent] = state.fighters;
    const halfWidth = getFighterHurtbox(opponent).right - opponent.x;
    soy.x = 600;
    opponent.x = soy.x + facing * (reach + gap + halfWidth);
    const down = { ...createEmptyInput(), down: true };
    const defender = button === 'a1H' ? createEmptyInput() : down;
    for (let i = 0; i < 8; i++) stepMatch(state, down, defender);
    const health = opponent.health;
    stepMatch(state, { ...down, [button]: true }, defender);
    assert.equal(soy.animId, `ryu_crouch_${button}`);
    for (let tick = 0; tick < 60 && soy.state === 'ATTACK'; tick++) stepMatch(state, down, defender);
    assert.equal(soy.animId, 'crouchIdle');
    assert.equal(opponent.health < health, gap < 0, `${button} facing ${facing}, gap ${gap}`);
  }
}
assert.equal(CHARACTERS.damian.moves.special3?.name, 'Spinning Piledriver');
// Press on descent so airborne strikes can reach a grounded opponent before landing.
for (const facing of [1, -1] as const) for (const traveling of [false, true]) {
  for (const [button, damage] of [
    ['a1L', 40], ['a1M', 70], ['a1H', 105], ['a2L', 40], ['a2M', 70], ['a2H', 105],
  ] as const) {
    const neutralKick = !traveling && button.startsWith('a2');
    const diagonalLightKick = traveling && button === 'a2L';
    const state = fixture(), [soy, opponent] = state.fighters;
    const empty = createEmptyInput();
    soy.x = 600;
    const distance = diagonalLightKick ? 194 : traveling ? 235 : 100;
    opponent.x = soy.x + facing * distance;
    const health = opponent.health;
    const jump = { ...empty, up: true, left: traveling && facing < 0, right: traveling && facing > 0 };
    stepMatch(state, jump, empty);
    for (let tick = 0; tick < 90; tick++) {
      const before = opponent.health;
      stepMatch(state, { ...empty, [button]: tick === 26 }, empty);
      if (soy.currentMove) {
        const move = soy.currentMove;
        assert.equal(soy.animId, `ryu_${traveling ? 'jump' : 'neutral'}_${button}`);
        assert.equal(move.hitLevel, 'overhead');
        const active = soy.stateFrame >= move.startup && soy.stateFrame < move.startup + move.active;
        if (diagonalLightKick) assert.equal(soy.animFrame, 0);
        else assert.equal(soy.animFrame === (neutralKick ? 2 : 1), active);
        if (opponent.health < before) assert(active);
      }
    }
    assert.equal(health - opponent.health, damage);
    assert.equal(soy.y, GROUND_Y);
    assert.equal(soy.animId, 'idle');
  }
}
console.log('Passed Soy move checks, including all six crouching normals in both facings.');
