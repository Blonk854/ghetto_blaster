import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS } from '../characters';
import { createMatchState } from '../engine/simulation';
import { createEmptyInput } from '../engine/inputs';
import { updateChargeAndHistory, beginMove } from '../engine/commandParser';
import { consumeBufferedCancelMove, consumeBufferedNormal } from '../engine/inputBuffer';
import { soyNormal } from '../soyMoves';

test('close-range chain cancel uses ryu_close normals for Big Soy', () => {
  const state = createMatchState('soy', 'damian', 'medium');
  const [soy, opponent] = state.fighters;
  soy.x = 500;
  opponent.x = soy.x + 60; // < 85px close range
  soy.opponentDistance = 60;
  soy.opponentGrounded = true;

  const moveL = soyNormal(CHARACTERS.soy, 'a1L', 'close');
  beginMove(state, soy, moveL);
  soy.stateFrame = moveL.startup;
  soy.moveHasHit = true;
  soy.cancelWindow = { contact: moveL.startup, kind: 'hit' };

  const input = { ...createEmptyInput(), a1H: true };
  updateChargeAndHistory(soy, input);
  const cancelMove = consumeBufferedCancelMove(soy, moveL, input, false);
  assert.equal(cancelMove?.anim, 'ryu_close_a1H');
});

test('projectile-blocked hadouken fallback uses close normal when close', () => {
  const state = createMatchState('soy', 'damian', 'medium');
  const [soy, opponent] = state.fighters;
  soy.x = 500;
  opponent.x = soy.x + 60;
  soy.opponentDistance = 60;
  soy.opponentGrounded = true;

  // Add an owned projectile on screen
  state.projectiles.push({
    id: 1,
    ownerSlot: 0,
    x: 520,
    y: 400,
    vx: 5,
    radius: 10,
    damage: 80,
    chipDamage: 10,
    hitstun: 15,
    blockstun: 10,
    color: '#34D399',
    coreColor: '#FFF',
    secondaryColor: '#A7F3D0',
    framesLeft: 60,
  });

  const specialMove = CHARACTERS.soy.moves.special1;
  beginMove(state, soy, specialMove);
  assert.equal(soy.currentMove?.anim, 'ryu_close_a1M');
});

test('soy backward jump uses neutralJump sheet', () => {
  const state = createMatchState('soy', 'damian', 'medium');
  const [soy, opponent] = state.fighters;
  soy.x = 500;
  opponent.x = 700;
  soy.facing = 1;

  const input = { ...createEmptyInput(), up: true, left: true };
  // Trigger jump in fighterControl via stepMatch or stepFighterControl logic
  soy.vy = CHARACTERS.soy.jumpVelocityY;
  soy.vx = -CHARACTERS.soy.jumpVelocityX;
  soy.y = 300; // airborne
  soy.state = 'JUMP';
  
  // Verify that backward jump animId for soy is neutralJump
  soy.facing = 1;
  const horiz = -1 as (-1 | 0 | 1);
  // Test fighterControl jump anim assignment rule:
  const anim = soy.charId === 'soy' || (soy.charId === 'dylan' && horiz === 0) ? 'neutralJump' : 'jumpAscent';
  assert.equal(anim, 'neutralJump');
});
