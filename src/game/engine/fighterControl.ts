import { footContact } from './footwork';
import { CHARACTERS } from '../characters';
import { AIR_TOSS_RELEASE } from '../dylanThrows';
import {
  AIR_TOSS, atomicDropHeight, atomicDropTravel, BITE, doubleSuplexTravel, CHEST_GRAB, FACE_GRAB, groundedThrow, isAirToss, isAtomicDrop, isChestGrab, isDoubleSuplex, isFaceGrab, isGrounder, isGroundedThrow, isPiledriver, isSuplex, PILEDRIVER, piledriverHeight, SUPLEX,
} from '../damianThrows';
import { shoryukenFlightTicks } from '../soyMoves';
import { animationFor, frameTicks, LORENA_FLIP_GUARD, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { CharacterConfig, FighterRuntime, InputState, MatchState } from '../types';
import { cueAt, cueMovement, DAMIAN_KICK_LANDING, setAnim, spawnEffect } from './combatHelpers';
import { groundContact } from './groundEffects';
import { isBlockingMove } from './guard';
import { beginMove, tryStartAttack, tryStartCancelMove } from './commandParser';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, VISUAL_HITBOX_SCALE, WAKEUP_FRAMES } from './constants';
import { startRise, stepRetreat } from './recovery';
import { clearInputBuffer, consumeBufferedJump } from './inputBuffer';
import { specialMotion } from './specialAudio';

function advanceKick(f: FighterRuntime, opp: FighterRuntime, distance: number): void {
  const separation = (CHARACTERS[f.charId].pushWidth + CHARACTERS[opp.charId].pushWidth) / 2;
  const room = (opp.x - f.x) * f.facing - separation;
  f.x += f.facing * Math.min(distance, Math.max(0, room));
}

// Ease through the pivot and tuck. The painted cells already include the vertical lift.
function heavyKickTravel(tick: number): number {
  const t = Math.max(0, Math.min(1, (tick - 4) / (DAMIAN_KICK_LANDING - 4)));
  return 112 * t * t * (3 - 2 * t);
}

function stepAttackState(
  state: MatchState,
  f: FighterRuntime,
  opp: FighterRuntime,
  cfg: CharacterConfig,
  input: InputState,
  airborne: boolean
): boolean {
  const m = f.currentMove!;
  if (m.isSpecial) {
    const cue = specialMotion(f, m);
    if (cue) cueAt(state, cue, f.x);
  }
  const driving = isPiledriver(f) && f.moveHasHit;
  const biting = m.anim === 'biteGrab' && f.moveHasHit;
  const falling = isSuplex(f) && f.moveHasHit;
  const dropping = isAtomicDrop(f);
  const slamming = (isGrounder(f) || isChestGrab(f)) && f.moveHasHit;
  const total = driving ? PILEDRIVER.end : biting ? BITE.end : isFaceGrab(f) && f.moveHasHit ? FACE_GRAB.end
    : isGroundedThrow(f) && f.moveHasHit ? groundedThrow(f).end
    : m.startup + m.active + m.recovery;
  if (biting && f.stateFrame === BITE.release) setAnim(f, 'idle');
  if (isFaceGrab(f) && f.moveHasHit && f.stateFrame === FACE_GRAB.release) setAnim(f, 'idle');
  if (isChestGrab(f) && f.moveHasHit && f.stateFrame === CHEST_GRAB.crouch) setAnim(f, 'crouchIdle');
  const shoryuken = f.charId === 'soy' && m.id === 'special3';
  const overhead = f.charId === 'damian' && m.anim === 'forwardAttack2H';

  // An early dive can finish before touchdown. Recover on the descent
  // with no second attack, and turn toward the opponent when the feet plant.
  if (m.anim === 'siberianSplash' || m.anim === 'kneeDrop') {
    stepJumpFlight(state, f, cfg);
    if (f.y === GROUND_Y) {
      f.facing = opp.x >= f.x ? 1 : -1;
    } else if (f.stateFrame >= total) {
      setAnim(f, 'jumpDescent');
    }
    return true;
  }

  if (isAirToss(f)) {
    if (f.stateFrame < (f.moveHasHit ? AIR_TOSS.end : total)) {
      stepJumpFlight(state, f, cfg);
      return true;
    }
    // Come down facing the opponent he just threw over his head.
    if (f.moveHasHit) f.facing = opp.x >= f.x ? 1 : -1;
    f.currentMove = null;
    f.state = 'JUMP';
    f.stateFrame = 0;
    return false;
  }

  // Return to the same jump arc after recovery, advancing physics once per tick.
  if (f.charId === 'damian' && (m.anim.startsWith('airAttack') || m.anim === 'forwardAirAttack1H' || m.anim === 'jumpHeadbutt')) {
    if (f.stateFrame < total) {
      stepJumpFlight(state, f, cfg);
      return true;
    }
    f.currentMove = null;
    f.state = 'JUMP';
    f.stateFrame = 0;
    return false;
  }

  // Spawn projectile on the first active frame if applicable
  if (m.projectile && f.stateFrame === m.startup) {
    state.projectiles.push({
      canceled: f.canceledInto === 'specialCancel',
      id: state.nextEntityId++,
      ownerSlot: f.slot,
      launchX: f.charId === 'soy' ? f.x : undefined,
      x: f.x + m.projectile.offsetX * VISUAL_HITBOX_SCALE * f.facing,
      y: f.y + m.projectile.offsetY * VISUAL_HITBOX_SCALE,
      vx: m.projectile.speed * f.facing,
      radius: Math.round(m.projectile.radius * VISUAL_HITBOX_SCALE),
      damage: m.projectile.damage,
      chipDamage: m.projectile.chipDamage,
      hitstun: m.projectile.hitstun,
      blockstun: m.projectile.blockstun,
      color: m.projectile.color,
      coreColor: m.projectile.coreColor,
      secondaryColor: cfg.fxSecondaryColor,
      framesLeft: m.projectile.lifetime,
    });
    cueAt(state, f.charId === 'dylan' ? 'discThrow' : f.charId === 'lorena' ? 'kiRelease' : 'waveRelease', f.x);
  }

  // Cancel window from normals into specials or higher-tier chain normals
  if (f.cancelWindow) {
    const cancelMove = tryStartCancelMove(state, f, m, input, airborne);
    if (cancelMove) {
      beginMove(state, f, cancelMove);
      f.canceledInto = cancelMove.isSpecial ? 'specialCancel' : 'chain';
      return true;
    }
  }

  if (m.launchOnActive && f.stateFrame === m.startup) {
    f.vy = m.velocityY ?? 0;
    f.vx = (m.velocityX ?? 0) * f.facing;
  }
  // Airborne or forward-moving attack physics
  if (isDoubleSuplex(f)) {
    // The painted cells include the height of the second throw.
    if (f.moveHasHit) f.x += doubleSuplexTravel(f.stateFrame) * f.facing;
  } else if (dropping) {
    const travel = atomicDropTravel(f.stateFrame, f.moveHasHit);
    if (f.moveHasHit) f.x += travel * f.facing;
    else advanceKick(f, opp, travel);
    f.y = GROUND_Y - (f.moveHasHit ? atomicDropHeight(f.stateFrame) : 0);
  } else if (falling) {
    // Carried back by the throw until his own back is down.
    if (f.stateFrame > SUPLEX.fall && f.stateFrame <= SUPLEX.impact + 1) f.x -= 7 * f.facing;
  } else if (driving) {
    f.y = GROUND_Y - piledriverHeight(f.stateFrame);
  } else if (overhead || (f.charId === 'damian' && m.anim === 'forwardAttack2L')) {
    if (overhead) {
      advanceKick(f, opp, heavyKickTravel(f.stateFrame) - heavyKickTravel(f.stateFrame - 1));
    } else {
      // Keep the tuck at the apex and include the landing in the kick's recovery.
      const progress = f.stateFrame / total;
      f.y = GROUND_Y - 4 * 30 * progress * (1 - progress);
      advanceKick(f, opp, 80 / total);
    }
    if (f.stateFrame === (overhead ? DAMIAN_KICK_LANDING : total)) {
      footContact(state, f, 'land');
    }
  } else if (airborne || (m.velocityY !== undefined && (!m.launchOnActive || f.stateFrame >= m.startup))) {
    const hovering = m.hoverFrames && f.stateFrame >= m.startup + 6 && f.stateFrame < m.startup + m.hoverFrames;
    if (hovering) f.vy = 0;
    else f.vy += cfg.gravity;
    if (shoryuken) {
      // Cover the same distance during the ascent, then fall vertically.
      const flight = shoryukenFlightTicks(m, cfg.gravity);
      const rise = Math.floor(flight / 2);
      f.vx = f.stateFrame - m.startup < rise ? m.velocityX! * f.facing * flight / rise : 0;
    }
    f.x += f.vx;
    f.y += f.vy;
    if (f.y >= GROUND_Y) {
      // Finish a low Air Toss before landing, even if the catch was on descent.
      if (f.charId === 'dylan' && m.isAirGrab && f.moveHasHit && f.stateFrame <= AIR_TOSS_RELEASE) {
        f.y = GROUND_Y - 1;
        f.vy = 0;
        f.vx = 0;
        return true;
      }
      f.y = GROUND_Y;
      f.vy = 0;
      f.vx = 0;
      f.wallJumpUsed = false;
      // On a low catch finish the grip and release from the planted stance.
      if (m.isAirGrab && f.moveHasHit && f.animFrame < 2) {
        setAnim(f, 'shoulderThrow');
        footContact(state, f, 'land');
        return true;
      }
      f.currentMove = null;
      f.stunFrames = m.landRecovery ?? 0;
      f.state = 'LAND';
      f.stateFrame = 0;
      if (shoryuken) {
        // Keep the uppercut sheet for the landing, knee dip and guard recovery.
        f.animFrame = 9;
      } else {
        setAnim(f, f.charId === 'soy' && m.id === 'special2' ? 'idle' : 'jumpLand', true);
      }
      footContact(state, f, 'land');
      return true;
    }
  } else if (m.velocityX !== undefined && !m.launchOnActive) {
    if (f.stateFrame < m.startup + m.active) {
      if (!m.advanceOnActive || f.stateFrame >= m.startup) {
        f.x += f.vx;
      }
    } else {
      f.vx *= 0.72;
      f.x += f.vx;
    }
  }

  if (f.stateFrame >= total && !(m.launchOnActive && f.y < GROUND_Y)) {
    const prevVx = f.vx;
    f.currentMove = null;
    if ((m.id === 'atomicDrop' || m.id === 'doubleRussianSuplex') && f.moveHasHit) {
      // Land from the hop with his usual five-tick crouch.
      f.y = GROUND_Y;
      f.vx = f.vy = f.stunFrames = 0;
      f.state = 'LAND';
      f.stateFrame = 0;
      setAnim(f, 'jumpLand', true);
      footContact(state, f, 'land');
      return true;
    }
    if (f.y < GROUND_Y) {
      f.state = 'JUMP';
      f.stateFrame = 0;
      if (
        f.charId === 'lorena' &&
        (m.anim === 'forwardAirAttack1' ||
          m.anim === 'forwardAirAttack2' ||
          m.anim === 'forwardAirAttack2H' ||
          (m.anim === 'stompKick' && prevVx * f.facing > 0.1))
      ) {
        f.vx = prevVx;
        setAnim(f, 'forwardJump', true);
        f.animFrame = LORENA_FLIP_GUARD;
      } else if (
        f.charId === 'lorena' &&
        (m.anim === 'airAttack1' ||
          m.anim === 'airAttack2' ||
          m.anim === 'airAttack2H' ||
          m.anim === 'stompKick' ||
          m.anim === 'airBodyToss')
      ) {
        f.vx = prevVx;
        setAnim(f, 'neutralJump');
      } else {
        f.vx = 0;
        if (f.charId === 'dylan' && prevVx * f.facing > 0.1) {
          setAnim(f, 'forwardJump', true);
          f.animFrame = 6;
        } else if (
          (f.charId === 'soy' && m.anim.startsWith('ryu_neutral_')) ||
          f.charId === 'lorena' || f.charId === 'dylan'
        ) {
          // Backward air attacks interrupt Dylan's flip. Recover upright through touchdown.
          setAnim(f, 'neutralJump');
        } else {
          setAnim(f, f.vy <= 2.2 ? 'jumpApex' : 'jumpDescent', false);
        }
      }
    } else {
      f.vx = 0;
      f.state = input.down ? 'CROUCH' : 'IDLE';
      f.stateFrame = 0;
      setAnim(f, input.down ? 'crouchIdle' : overhead || slamming ? 'crouchUp' : 'idle', true);
      if (overhead && !input.down) f.animFrame = 1;
    }
    return false;
  }

  return true;
}

const LORENA_WALL_JUMP_CLING_TICKS = 6;

function spawnWallDust(state: MatchState, f: FighterRuntime, cfg: CharacterConfig, cue: 'wallPush' | 'wallJump'): void {
  // Lower sole at (118, 310) in the 2× sheet, before launch velocity is applied.
  const { footPivotX, footPivotY } = animationFor(f.charId, 'wallJump');
  const x = f.x + f.facing * (118 / SPRITE_BAKE_SCALE - footPivotX) * cfg.spriteScale;
  const y = f.y + (310 / SPRITE_BAKE_SCALE - footPivotY) * cfg.spriteScale;
  footContact(state, f, cue, x, y, cfg.accentColor);
}

function stepAirborneState(
  state: MatchState,
  f: FighterRuntime,
  opp: FighterRuntime,
  cfg: CharacterConfig,
  input: InputState
): void {
  // Release control for air attacks while the wall clip finishes the leg extension.
  if (f.state === 'WALL_JUMP' && f.charId === 'lorena') {
    if (f.stateFrame < LORENA_WALL_JUMP_CLING_TICKS) {
      f.vx = 0;
      f.vy = 0;
      return;
    }
    f.vx = f.facing * cfg.wallJumpVx;
    f.vy = cfg.wallJumpVy;
    f.state = 'JUMP';
    f.stateFrame = 0;
    spawnWallDust(state, f, cfg, 'wallPush');
  }

  const airMove = tryStartAttack(f, input, true, opp);
  if (airMove) {
    beginMove(state, f, airMove);
    if (f.charId === 'damian' && (airMove.anim.startsWith('airAttack') || airMove.anim === 'forwardAirAttack1H' ||
        airMove.anim === 'siberianSplash' || airMove.anim === 'jumpHeadbutt' || airMove.anim === 'kneeDrop' ||
        airMove.anim === 'aerialShoulderToss')) {
      stepJumpFlight(state, f, cfg);
    }
    return;
  }

  // Lorena's exclusive Wall Jump!
  if (
    cfg.canWallJump &&
    !f.wallJumpUsed &&
    f.y < GROUND_Y - 36 &&
    input.up &&
    !f.prevInput.up &&
    (f.x <= ARENA_LEFT + 22 || f.x >= ARENA_RIGHT - 22)
  ) {
    const fromLeftWall = f.x <= ARENA_LEFT + 22;
    f.wallJumpUsed = true;
    f.facing = fromLeftWall ? 1 : -1;
    f.state = 'WALL_JUMP';
    f.stateFrame = 0;
    if (f.charId === 'lorena') {
      f.x = fromLeftWall ? ARENA_LEFT : ARENA_RIGHT;
      f.vx = 0;
      f.vy = 0;
      spawnWallDust(state, f, cfg, 'wallJump');
    } else {
      f.vx = fromLeftWall ? cfg.wallJumpVx : -cfg.wallJumpVx;
      f.vy = cfg.wallJumpVy;
      footContact(state, f, 'wallJump', f.x, f.y - 50, cfg.accentColor);
    }
    setAnim(f, 'wallJump', true);
    return;
  }

  stepJumpFlight(state, f, cfg);
}

function stepJumpFlight(state: MatchState, f: FighterRuntime, cfg: CharacterConfig): void {
  f.vy += cfg.gravity;
  f.x += f.vx;
  f.y += f.vy;

  if (f.state === 'ATTACK') {
    if (f.y < GROUND_Y) return;
    f.currentMove = null;
    clearInputBuffer(f);
  }

  if (f.state === 'WALL_JUMP' && f.stateFrame > 12) {
    f.state = 'JUMP';
  }

  const wallLaunch = f.charId === 'lorena' && f.animId === 'wallJump';
  if (f.state !== 'WALL_JUMP' && !wallLaunch && f.animId !== 'neutralJump' && f.animId !== 'forwardJump' && f.animId !== 'backwardJump') {
    if (f.vy < -2.2) {
      setAnim(f, 'jumpAscent', false);
    } else if (f.vy <= 2.2) {
      setAnim(f, 'jumpApex', false);
    } else {
      setAnim(f, 'jumpDescent', false);
    }
  }

  if (f.y >= GROUND_Y) {
    f.y = GROUND_Y;
    f.vy = 0;
    f.vx = 0;
    f.wallJumpUsed = false;
    f.state = 'LAND';
    f.stateFrame = 0;
    setAnim(f, f.charId === 'lorena' && f.animId === 'backwardJump' ? 'backwardJumpLand' : 'jumpLand', true);
    footContact(state, f, 'land');
  }
}

function recoverToStance(f: FighterRuntime, down: boolean): void {
  const kneeling = (f.charId === 'lorena' && f.animId === 'wakeup') ||
    ((f.charId === 'lorena' || f.charId === 'dylan') && f.animId === 'crouchingHit');
  f.state = down ? 'CROUCH' : 'IDLE';
  f.stateFrame = 0;
  setAnim(f, down ? 'crouchIdle' : kneeling ? 'crouchUp' : 'idle');
}

function startCrouchTransition(f: FighterRuntime, down: boolean): void {
  const id = down ? 'crouchDown' : 'crouchUp';
  // All fighters use the same drawings in reverse. Keep the visible cell on a direction change.
  const reversing = f.animId === (down ? 'crouchUp' : 'crouchDown');
  const frame = reversing ? animationFor(f.charId, id).frameCount - 1 - f.animFrame : 0;
  f.state = down ? 'CROUCH_DOWN' : 'CROUCH_UP';
  f.stateFrame = 0;
  setAnim(f, id);
  f.animFrame = frame;
}

function stepGroundedNeutral(
  state: MatchState,
  f: FighterRuntime,
  opp: FighterRuntime,
  cfg: CharacterConfig,
  input: InputState
): void {
  // Auto-face opponent when neutral/walking/crouching
  const desiredFacing: 1 | -1 = opp.x >= f.x ? 1 : -1;
  // Frame zero is a return from a locked action (e.g. the throw already
  // includes its own turn). Only insert a turn from an existing stance.
  const turned = (f.charId === 'soy' || f.charId === 'lorena') &&
    f.stateFrame > 0 && f.facing !== desiredFacing;
  f.facing = desiredFacing;

  // Check attack start
  const move = tryStartAttack(f, input, false, opp);
  if (move) {
    beginMove(state, f, move);
    return;
  }

  // Jump start (live hold or buffered tap)
  const bufferedHoriz = !input.up ? consumeBufferedJump(f) : null;
  if (input.up || bufferedHoriz !== null) {
    const horiz = input.up ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : bufferedHoriz!;
    f.inputBuffer.jump = null;
    f.vx = horiz * cfg.jumpVelocityX;
    f.vy = cfg.jumpVelocityY;
    f.y -= 1;
    f.wallJumpUsed = false;
    f.state = 'JUMP';
    f.stateFrame = 0;
    if (f.charId === 'lorena') {
      setAnim(f, horiz === f.facing ? 'forwardJump' : horiz === 0 ? 'neutralJump' : 'backwardJump');
    } else if ((f.charId === 'soy' || f.charId === 'dylan') && horiz === f.facing) {
      setAnim(f, 'forwardJump');
    } else {
      setAnim(f, f.charId === 'soy' || (f.charId === 'dylan' && horiz === 0) ? 'neutralJump' : 'jumpAscent');
    }
    footContact(state, f, 'jump');
    return;
  }

  // Crouch / Crouch return
  if (input.down) {
    f.vx = 0;
    if (f.state !== 'CROUCH' && f.state !== 'CROUCH_DOWN') {
      startCrouchTransition(f, true);
    } else if (f.state === 'CROUCH_DOWN' && f.stateFrame >= 6) {
      f.state = 'CROUCH';
      f.stateFrame = 0;
      setAnim(f, 'crouchIdle', true);
    }
    return;
  } else if (f.state === 'CROUCH' || f.state === 'CROUCH_DOWN') {
    f.vx = 0;
    startCrouchTransition(f, false);
    return;
  } else if (f.state === 'CROUCH_UP') {
    f.vx = 0;
    if (f.stateFrame < 6) return;
  }

  // Turning changes only the drawing. Facing, movement and command checks
  // take effect immediately. The one-cell clip finishes when animTick wraps.
  const turning = turned || (f.animId === 'turnaround' && f.animTick !== 0);
  const horiz = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (horiz !== 0) {
    const movingFwd = horiz === f.facing;
    f.vx = horiz * (movingFwd ? cfg.walkForwardSpeed : cfg.walkBackwardSpeed);
    f.x += f.vx;
    const targetState = movingFwd ? 'WALK_FWD' : 'WALK_BACK';
    if (f.state !== targetState) {
      f.state = targetState;
      f.stateFrame = 0;
    }
    setAnim(f, turning ? 'turnaround' : movingFwd ? 'walkForward' : 'walkBackward', turned);
    return;
  }

  // Idle
  f.vx = 0;
  // The kick and the low throws end in a full crouch. Show the rise without delaying movement or guard.
  if (f.charId === 'damian' && f.state === 'IDLE' && f.animId === 'crouchUp' && f.stateFrame < 3) return;
  // Rise from a crouching hit or wakeup without delaying movement or guard.
  if ((f.charId === 'lorena' || f.charId === 'dylan') && f.state === 'IDLE' && f.animId === 'crouchUp' &&
      f.stateFrame < 6 && !turning) return;
  if (f.state !== 'IDLE') {
    f.state = 'IDLE';
    f.stateFrame = 0;
  }
  setAnim(f, turning ? 'turnaround' : 'idle', turned);
}

export function playKnockdownImpact(state: MatchState, f: FighterRuntime): void {
  if (f.charId === 'damian' && f.animId === 'knockdown') {
    f.animFrame = 3;
    f.animTick = 0;
  }
  if (f.charId === 'dylan') {
    // Advance into back impact on this tick, even after a short drop or a long throw.
    f.animFrame = 2;
    f.animTick = frameTicks(animationFor('dylan', 'knockdown'), 2) - 1;
  }
  spawnEffect(state, 'dust', f.x, GROUND_Y, '#CBD5E1', f.facing);
  if (f.charId === 'lorena' && f.health <= 0) {
    // The heavier landing kicks up a second plume at her shoulders.
    spawnEffect(state, 'dust', f.x - 42 * f.facing, GROUND_Y, '#E2E8F0', f.facing);
  }
  cueAt(state, 'land', f.x);
  groundContact(state, f, f.pendingFall ?? 'bodyFall');
  f.pendingFall = undefined;
  const thrower = state.fighters[1 - f.slot];
  if (thrower.state === 'ATTACK' && thrower.currentMove?.isSpecial &&
      thrower.currentMove.isCommandGrab && thrower.moveHasHit) {
    cueAt(state, 'ringCrash', f.x);
  }
}

export function stepFighterControl(
  state: MatchState,
  f: FighterRuntime,
  opp: FighterRuntime,
  input: InputState
): void {
  const cfg = CHARACTERS[f.charId];
  const airborne = f.y < GROUND_Y;
  f.opponentDistance = Math.abs(opp.x - f.x);
  f.opponentGrounded = opp.y >= GROUND_Y;
  f.opponentInAirGrabRange = !f.opponentGrounded && (opp.x - f.x) * f.facing >= 0 && Math.abs(opp.y - f.y) < 110;

  if (f.invulnFrames > 0) f.invulnFrames -= 1;
  if (f.comboTimer > 0) {
    f.comboTimer -= 1;
    if (f.comboTimer === 0) {
      f.comboCount = 0;
      f.comboFeedback = undefined;
    }
  }

  // Update trailing health smoothly
  if (f.trailingHealth > f.health) {
    f.trailingHealth = Math.max(f.health, f.trailingHealth - 4.5);
  } else {
    f.trailingHealth = f.health;
  }

  f.stateFrame += 1;

  // Handle locked states
  if (f.state === 'INTRO' || f.state === 'VICTORY' || f.state === 'DEFEAT') {
    f.vx = 0;
    return;
  }

  if (f.state === 'THROW_BREAK') {
    if (--f.stunFrames > 0) return;
    recoverToStance(f, input.down);
  }

  if (f.state === 'BLOCK_STAND' || f.state === 'BLOCK_CROUCH') {
    f.vx *= 0.8;
    f.stunFrames -= 1;
    if (f.stunFrames > 0) {
      // Match the hurtbox to the held guard before the next strike is tested.
      if (input.down !== (f.state === 'BLOCK_CROUCH') && isBlockingMove(f, 'mid', input)) {
        f.state = input.down ? 'BLOCK_CROUCH' : 'BLOCK_STAND';
        setAnim(f, input.down ? 'blockCrouch' : 'blockStand', true);
      }
      return;
    }
    f.state = input.down ? 'CROUCH' : 'IDLE';
    f.stateFrame = 0;
    setAnim(f, input.down ? 'crouchIdle' : 'idle', true);
  }

  if (f.state === 'HITSTUN') {
    f.vx *= 0.84;
    f.stunFrames -= 1;
    if (f.stunFrames > 0) {
      return;
    }
    recoverToStance(f, input.down);
  }

  if (f.state === 'KNOCKDOWN') {
    // The pair is positioned together after both fighters have stepped.
    if (f.bodyToss && f.stateFrame <= f.bodyToss.releaseTick) {
      if (f.bodyToss.slamImpactTick !== undefined) {
        // The hold counts towards the original knockdown, including the seated impact.
        f.stunFrames -= 1;
        if (f.stateFrame === f.bodyToss.slamImpactTick) playKnockdownImpact(state, f);
      }
      return;
    }
    if (f.bodyToss?.slamImpactTick !== undefined && !airborne) {
      f.bodyToss = undefined;
      if (f.animId !== 'knockout') f.animFrame = f.charId === 'damian' ? 3 : f.charId === 'soy' ? 2 : 1;
      f.animTick = 0;
      f.x += f.vx;
      f.vx *= 0.45;
    }
    if (f.y < GROUND_Y) {
      f.vy += cfg.gravity;
      f.x += f.vx;
      f.y += f.vy;
      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y;
        f.vy = 0;
        f.vx *= 0.45;
        if (f.bodyToss) {
          f.bodyToss = undefined;
          if (f.charId === 'soy') {
            f.animFrame = 2;
            f.animTick = 0;
          }
        }
        playKnockdownImpact(state, f);
      }
    } else {
      f.vx *= 0.8;
      f.stunFrames -= 1;
      if (f.stunFrames <= 0) {
        f.state = 'WAKEUP';
        f.stateFrame = 0;
        f.invulnFrames = WAKEUP_FRAMES - 1;
        startRise(state, f, opp);
        setAnim(f, 'wakeup', true);
        cueMovement(state, f, 'getUp');
      }
    }
    return;
  }

  const waking = f.state === 'WAKEUP';
  if (waking) {
    f.vx = 0;
    if (f.stateFrame < WAKEUP_FRAMES) {
      stepRetreat(f);
      return;
    }
    f.recovery = undefined;
    recoverToStance(f, input.down);
  }

  if (f.state === 'LAND') {
    f.vx = 0;
    if (f.stateFrame < Math.max(5, f.stunFrames)) {
      return;
    }
    f.stunFrames = 0;
    f.state = input.down ? 'CROUCH' : 'IDLE';
    f.stateFrame = 0;
    setAnim(f, input.down ? 'crouchIdle' : 'idle', true);
  }

  if (f.state === 'ATTACK' && f.currentMove) {
    const stillAttacking = stepAttackState(state, f, opp, cfg, input, airborne);
    if (stillAttacking) {
      return;
    }
  }

  const nowAirborne = f.y < GROUND_Y;
  if (nowAirborne || f.state === 'JUMP' || f.state === 'WALL_JUMP') {
    stepAirborneState(state, f, opp, cfg, input);
    return;
  }

  stepGroundedNeutral(state, f, opp, cfg, input);
  if (waking && f.currentMove?.isSpecial) {
    f.defenseFeedback = { kind: 'reversal', hitFrame: state.frameCount };
  }
}
