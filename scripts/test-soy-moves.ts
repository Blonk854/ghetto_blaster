import assert from 'node:assert/strict';
import { CHARACTERS } from '../src/game/characters';
import { createMatchState, stepMatch } from '../src/game/engine/simulation';
import { createEmptyInput } from '../src/game/engine/inputs';
import { updateChargeAndHistory, beginMove } from '../src/game/engine/commandParser';
import { consumeBufferedSpecial, consumeBufferedNormal, clearInputBuffer } from '../src/game/engine/inputBuffer';
import { stepFighterControl } from '../src/game/engine/fighterControl';
import { resolveCombatCollisions } from '../src/game/engine/combatCollision';
import { getFighterHurtbox } from '../src/game/engine/combatHelpers';
import { GROUND_Y } from '../src/game/engine/constants';
import { soySpecial } from '../src/game/soyMoves';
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
    if (soy.state === 'LAND') {
      assert.equal(soy.y, GROUND_Y);
      assert.equal(soy.animId, 'jumpLand');
      break;
    }
    assert.equal(soy.animId, 'neutralJump');
    assert(soy.y < GROUND_Y);
    if (poses[poses.length - 1] !== soy.animFrame) poses.push(soy.animFrame);
  }
  assert.deepEqual(poses, [0, 1, 0]);
  assert.equal(soy.state, 'LAND');
  for (let i = 0; i < 5; i++) stepMatch(state, createEmptyInput(), createEmptyInput());
  assert.equal(soy.animId, 'idle');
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
}
// A light air normal should resume the corresponding jump family even though
// finishing the attack clears horizontal velocity.
for (const diagonal of [false, true]) {
  const state = fixture(), [soy] = state.fighters;
  const empty = createEmptyInput();
  stepMatch(state, { ...empty, up: true, right: diagonal }, empty);
  assert.equal(soy.animId, diagonal ? 'forwardJump' : 'neutralJump');
  stepMatch(state, { ...empty, a1L: true }, empty);
  assert.equal(soy.animId, diagonal ? 'ryu_jump_a1L' : 'ryu_neutral_a1L');
  for (let i = 0; i < 32 && soy.state === 'ATTACK'; i++) stepMatch(state, empty, empty);
  assert.equal(soy.state, 'JUMP');
  assert.equal(soy.animId, diagonal ? 'jumpApex' : 'neutralJump');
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
for (const backward of [false,true]) {
  const state=fixture(),[f,opp]=state.fighters; opp.x=f.x+65;
  f.opponentDistance=65; f.opponentGrounded=true;
  const input=createEmptyInput(); input[backward?'left':'right']=true; input.a1M=true;
  updateChargeAndHistory(f,input);
  const move=consumeBufferedNormal(f,input,false)!;
  assert(move.isCommandGrab); assert.equal(Math.sign(move.knockbackX),backward?-1:1);
  beginMove(state,f,move); f.stateFrame=move.startup;
  const guard=createEmptyInput(); guard.right=true;
  resolveCombatCollisions(state,[input,guard]); assert.equal(opp.state,'KNOCKDOWN');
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
    ['a2L', 'attack2L', 2, [3, 3, 4, 4, 4]],
    ['a2M', 'attack2M', 2, [5, 4, 4, 7, 6]],
    ['a2H', 'attack2H', 2, [7, 6, 5, 10, 10]],
    ['a1L', 'ryu_close_a1L', 1, [4, 3, 7]],
    ['a1H', 'ryu_close_a1H', 2, [5, 4, 5, 10, 9]],
    ['a2L', 'ryu_close_a2L', 2, [2, 2, 3, 4, 3]],
    ['a2H', 'ryu_close_a2H', 1, [9, 5, 19]],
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
assert(CHARACTERS.damian.moves.special3 === undefined);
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
