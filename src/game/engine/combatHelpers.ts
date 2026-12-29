import { CHARACTERS } from '../characters';
import { CLOTHESLINE_END } from '../damianSpins';
import {
  airTossSheetTick, biteSheetTick, chestGrabSheetTick, doubleSuplexSheetTick, faceGrabSheetTick, grounderSheetTick, isAirToss, isChestGrab, isDoubleSuplex, isFaceGrab, isGrounder, isPiledriver, piledriverSheetTick,
} from '../damianThrows';
import { hurricaneFrame, shoryukenFrame } from '../soyMoves';
import { animationFor, frameTicks, LORENA_FLIP_DIVE, type SpriteAnimationMeta } from '../sprites/spriteMetadata';
import { AnimationId, Box, FighterRuntime, MatchState, MoveData, MovementCue } from '../types';
import { GROUND_Y, VISUAL_HITBOX_SCALE } from './constants';
import {
  DamageShakeParams,
  screenShake,
  ShakePreset,
  triggerDamageScreenShake,
  triggerScreenShakePreset,
} from './screenShake';

export function cueMovement(state: MatchState, f: FighterRuntime, cue: MovementCue): void {
  state.movementSources[state.audioEvents.length] = f.slot;
  state.audioEvents.push(cue);
}

const LIGHTNING_KICKS = [5, 6, 7, 6, 5, 7] as const; // high, middle, low

// Collision runs before animation advancement. Sample the same half-turn on both paths.
export function spinningBirdKickFrame(f: FighterRuntime, move: MoveData): number {
  const active = f.stateFrame - move.startup;
  if (active < 0) return Math.floor(f.stateFrame * 12 / move.startup);
  if (active >= move.active) {
    return 20 + Math.min(12, Math.floor((active - move.active) * 13 / move.recovery));
  }
  // Ease out after the finisher. A late first hit can still use the last split.
  const interval = move.hitInterval ?? 8;
  const finished = f.moveHitCount === move.maxHits;
  const turnTick = finished ? f.nextHitFrame - interval - move.startup : active;
  const turn = Math.floor(turnTick / interval);
  const start = turn * interval;
  const duration = finished ? move.active - start : interval;
  return 12 + (turn % 2) * 4 + Math.floor((active - start) * 4 / duration);
}

export function triggerCombatShake(state: MatchState, preset: ShakePreset, dirX = 1): void {
  triggerScreenShakePreset(state.shake, preset, dirX);
  screenShake.triggerPreset(preset, dirX);
}

export function triggerCombatDamageShake(state: MatchState, params: DamageShakeParams): void {
  const options = triggerDamageScreenShake(state.shake, params);
  screenShake.trigger(options);
}

export function setAnim(f: FighterRuntime, animId: AnimationId, resetFrame = true): void {
  if (f.animId !== animId || resetFrame) {
    f.animId = animId;
    f.animFrame = 0;
    f.animTick = 0;
  }
}

function soyThrowFrame(tick: number, move: MoveData, frameDuration: number): number {
  // Keep the grip for both active ticks. The eight remaining poses divide recovery.
  const recoveryTick = tick - move.startup - move.active;
  return recoveryTick < 0 ? 0 : 1 + Math.floor(recoveryTick / frameDuration);
}

function crouchingHeavyPunchFrame(tick: number, move: MoveData): number {
  if (tick < move.startup / 2) return 0;
  if (tick < move.startup) return 1;
  return tick < move.startup + move.active ? 2 : 3;
}

export function frameAtTick(meta: SpriteAnimationMeta, tick: number, holds = meta.frameDurations): number {
  let frame = 0;
  while (frame < meta.frameCount - 1) {
    const duration = holds?.[frame] ?? meta.frameDuration;
    if (tick < duration) break;
    tick -= duration;
    frame++;
  }
  return frame;
}

// An air attack resets stateFrame. Signed velocity still tracks the jump arc.
function lorenaJumpFrame(vy: number): number {
  const { jumpVelocityY, gravity } = CHARACTERS.lorena;
  return frameAtTick(animationFor('lorena', 'neutralJump'), Math.round((vy - jumpVelocityY) / gravity));
}

// Number of airborne recovery ticks -> kick cells before the feet come down.
// Keep the inversion (12) and fold (18) when there is room for a roll.
// Closer to the floor, unwind the kick instead of landing upside down.
const lateHeavyKickFrames: Record<number, number[]> = {
  11: [10, 11, 12, 13, 14, 15, 16, 17, 18],
  10: [10, 11, 12, 13, 15, 16, 17, 18],
  9: [10, 12, 13, 15, 16, 17, 18],
  8: [10, 12, 14, 16, 17, 18],
  7: [7, 5, 4, 3, 2],
  6: [6, 5, 4, 3],
  5: [5, 4, 3],
  4: [5, 3],
  3: [5, 3],
  2: [4],
  1: [4],
};

function fitLorenaHeavyKickRecovery(f: FighterRuntime, elapsed: number, recovery: number): void {
  // Predict only as far as the end of recovery, using the attack's gravity step.
  // Hitstop freezes both the arc and the attack clock.
  let { y, vy } = f;
  let ticks = elapsed;
  while (ticks < recovery && y < GROUND_Y) {
    ticks++;
    vy += CHARACTERS.lorena.gravity;
    y += vy;
  }
  const frames = lateHeavyKickFrames[ticks];
  if (ticks === recovery || !frames) return;
  const frame = frames[elapsed];
  if (frame !== undefined) {
    f.animFrame = frame;
  } else {
    // One or two ticks remain. Open the legs, then reach for the floor.
    setAnim(f, 'neutralJump');
    f.animFrame = ticks - elapsed === 2 ? 10 : 11;
  }
}

function advanceLorenaKnockdown(f: FighterRuntime, meta: SpriteAnimationMeta): boolean {
  const previous = f.animFrame;
  const ko = f.health <= 0;
  if (f.y < GROUND_Y || f.bodyToss) {
    // Open the tuck only when the next four gravity steps will reach the floor.
    // A throw can hold her near ground level before releasing her.
    const ticks = frameTicks(meta, 2);
    const drop = ticks * f.vy + CHARACTERS.lorena.gravity * ticks * (ticks + 1) / 2;
    const approaching = f.vy > 0 && f.y + drop >= GROUND_Y;
    f.animFrame = approaching ? 2 : ko && !f.bodyToss ? 1 : 0;
    f.animTick = 0;
  } else if (previous < 3) {
    // Tick zero of back impact is the physics contact, regardless of time in flight.
    f.animFrame = 3;
    f.animTick = 0;
  } else if (previous < meta.frameCount - 1) {
    const duration = frameTicks(meta, previous) + (ko ? 2 : 0);
    if (++f.animTick >= duration) {
      f.animFrame++;
      f.animTick = 0;
    }
  }
  return previous !== f.animFrame;
}

export function advanceAnimation(f: FighterRuntime): boolean {
  const meta = animationFor(f.charId, f.animId);
  // The wall clip keeps running when launch resets stateFrame to zero.
  if (f.charId === 'lorena' && f.state === 'WALL_JUMP' && f.stateFrame === 0) return false;
  // Keep the entry pose for its full first tick, including air attack recoveries.
  if (f.charId === 'damian' && f.stateFrame === 0 && f.state !== 'VICTORY' && f.state !== 'DEFEAT' &&
      (f.animId === 'crouchDown' || f.animId === 'crouchUp' || f.animId === 'jumpLand')) return false;
  if (f.charId === 'lorena' && f.stateFrame === 0 &&
      (f.animId === 'wakeup' || f.animId === 'crouchDown' || f.animId === 'crouchUp' || f.animId === 'crouchIdle' ||
       f.animId === 'forwardJump' || f.animId === 'backwardJump' || f.animId === 'backwardJumpLand')) return false;
  if (f.charId === 'lorena' && f.animId === 'knockdown') return advanceLorenaKnockdown(f, meta);
  if (f.animId === 'knockout' && f.animFrame === 0) {
    // The first back impact coincides with landing, or release from a finishing slam.
    if (f.y < GROUND_Y || f.bodyToss) return false;
    f.animFrame = 1;
    return true;
  }
  if (f.charId === 'damian' && f.animId === 'knockdown') {
    // Grounded sweeps use the painted arc. A launch holds the horizontal fall
    // until physics reports contact. Only wakeup plays the last three cells.
    if (f.animFrame >= 3 || (f.stateFrame === 0 && f.health > 0)) return false;
    if (f.animFrame === 2 && (f.y < GROUND_Y || f.bodyToss)) return false;
    if (++f.animTick < frameTicks(meta, f.animFrame)) return false;
    f.animTick = 0;
    f.animFrame++;
    return true;
  }
  if (f.charId === 'damian' && f.animId === 'wakeup' && f.stateFrame === 0) return false;
  if (f.charId === 'dylan') {
    if (f.animId === 'jumpAscent' || f.animId === 'jumpDescent') {
      // The jump clock spans both phase changes. Descent starts after 17 rising ticks and 6 inverted.
      const tick = f.animId === 'jumpAscent' ? f.stateFrame : f.stateFrame - (17 + 6);
      const frame = frameAtTick(meta, tick);
      const changed = f.animFrame !== frame;
      f.animFrame = frame;
      return changed;
    }
    // Contact and wakeup already draw tick zero before the next control step.
    if (f.stateFrame === 0 && f.health > 0 && (f.animId === 'knockdown' || f.animId === 'wakeup')) return false;
    // The third drawing is the horizontal fall. Wait for the landing before the bounce.
    if (f.animId === 'knockdown' && f.animFrame === 2 && (f.y < GROUND_Y || f.bodyToss)) return false;
  }
  // A tossed fighter must stay in a falling drawing until the actual landing.
  if (f.bodyToss && f.charId !== 'dylan' && f.animId === 'knockdown') {
    const frame = f.charId === 'soy' && f.stateFrame >= 3 ? 1 : 0;
    const changed = frame !== f.animFrame;
    f.animFrame = frame;
    return changed;
  }
  // The third drawing is back impact. Keep the horizontal fall through long launches and KOs.
  if (f.charId === 'soy' && f.animId === 'knockdown' && f.animFrame === 1 &&
      f.y < GROUND_Y && f.animTick === meta.frameDuration - 1) return false;
  if (f.charId === 'soy' && f.animId === 'wakeup') {
    // Seven two-tick poses, then the idle guard on the last tick of wakeup.
    const frame = Math.min(meta.frameCount - 1, Math.floor(f.stateFrame / meta.frameDuration));
    const changed = frame !== f.animFrame;
    f.animFrame = frame;
    return changed;
  }
  if (f.bodyToss?.standing) return false;
  if (f.state === 'HITSTUN' && (
    ((f.charId === 'soy' || f.charId === 'dylan' || f.charId === 'damian') && f.animId === 'hitstun') ||
    f.animId === 'closeAbdomenHit' || f.animId === 'closeHeadHit' || f.animId === 'crouchingHit'
  )) {
    // Fit one complete reaction to the attacker's stun duration after hitstop.
    const progress = f.stateFrame / (f.stateFrame + f.stunFrames);
    let frame: number;
    if ((f.charId === 'dylan' || f.charId === 'damian') && meta.frameDurations) {
      const duration = meta.frameDurations.reduce((total, ticks) => total + ticks, 0);
      frame = frameAtTick(meta, Math.floor(f.stateFrame * duration / (f.stateFrame + f.stunFrames)));
    } else if (f.charId === 'lorena') {
      // Light hits enter at frame 1. Never rewind them into the heavy recoil.
      frame = Math.max(f.animFrame, progress < 0.25 ? 0 : progress < 0.6 ? 1 : 2);
    } else if (f.animId === 'hitstun') {
      frame = progress < 1 / 2 ? 0 : 1;
    } else if (f.animId === 'crouchingHit') {
      frame = progress < 1 / 3 ? 0 : 1;
    } else if (f.animId === 'closeHeadHit') {
      frame = progress < 1 / 6 ? 0 : progress < 1 / 2 ? 1 : 2;
    } else {
      frame = progress < 1 / 6 ? 0 : progress < 1 / 3 ? 1 : progress < 2 / 3 ? 2 : 3;
    }
    const changed = f.animFrame !== frame;
    f.animFrame = frame;
    return changed;
  }
  if (f.charId === 'soy' && f.animId === 'special3' && f.state === 'LAND') {
    f.animFrame = 9 + Math.floor(3 * f.stateFrame / f.stunFrames);
    return true;
  }
  if (f.charId === 'soy' && f.animId === 'jumpDescent') {
    // Count the tuck at the apex as part of recovery. Skip ahead for attacks
    // that end late in the fall so the foot is down before touchdown.
    const fall = f.vy / Math.abs(CHARACTERS.soy.jumpVelocityY);
    const earliest = fall >= 0.75 ? 2 : fall >= 0.55 ? 1 : 0;
    const frame = Math.min(meta.frameCount - 1, Math.max(earliest, Math.floor(f.stateFrame / meta.frameDuration)));
    const changed = frame !== f.animFrame;
    f.animFrame = frame;
    return changed;
  }
  // Fighter control stops at round end. Finish landing before the grounded pose.
  if (f.animId === 'jumpLand' && f.charId !== 'soy' &&
      (f.state === 'DEFEAT' || f.state === 'VICTORY')) {
    const ticks = meta.frameDurations?.reduce((sum, hold) => sum + hold, 0) ?? meta.frameCount * meta.frameDuration;
    if (f.stateFrame >= ticks) {
      setAnim(f, f.state === 'VICTORY' ? f.victoryAnim ?? 'victory' : 'defeat');
      return true;
    }
    f.animFrame = frameAtTick(meta, f.stateFrame++);
    return true;
  }
  if (f.charId === 'lorena' && (f.animId === 'neutralJump' || f.animId === 'jumpLand')) {
    let frame = f.animId === 'jumpLand' ? frameAtTick(meta, f.stateFrame) : lorenaJumpFrame(f.vy);
    if (f.state === 'ATTACK' && (f.currentMove?.anim === 'airAttack1' ||
          f.currentMove?.anim === 'airAttack2' || f.currentMove?.anim === 'airAttack2H' ||
          f.currentMove?.anim === 'stompKick')) {
      frame = Math.min(frame, f.animFrame + 1);
    }
    const changed = f.animFrame !== frame;
    f.animFrame = frame;
    return changed;
  }
  if (f.animId === 'neutralJump') {
    const ratio = Math.abs(f.vy) / Math.abs(CHARACTERS[f.charId].jumpVelocityY);
    const frame =
      meta.frameCount >= 3
        ? ratio >= 0.65
          ? 0
          : ratio >= 0.3
            ? 1
            : 2
        : ratio < 0.5
          ? 1
          : 0;
    const changed = frame !== f.animFrame;
    f.animFrame = frame;
    return changed;
  }
  if (f.charId === 'damian' && f.state === 'ATTACK' && meta.frameDurations && f.animId === f.currentMove?.anim) {
    // Settle into the opening pose after a blocked or missed Clothesline.
    const recovering = f.animId === 'spinningClothesline' && f.stateFrame >= CLOTHESLINE_END;
    const tick = isPiledriver(f) ? piledriverSheetTick(f.stateFrame)
      : f.animId === 'biteGrab' ? biteSheetTick(f.stateFrame)
      : isFaceGrab(f) && f.moveHasHit ? faceGrabSheetTick(f.stateFrame)
      : isDoubleSuplex(f) ? doubleSuplexSheetTick(f.stateFrame)
      : isAirToss(f) ? airTossSheetTick(f.stateFrame)
      : isChestGrab(f) && f.moveHasHit ? chestGrabSheetTick(f.stateFrame)
      : isGrounder(f) && f.moveHasHit ? grounderSheetTick(f.stateFrame) : f.stateFrame;
    const frame = recovering ? 0 : frameAtTick(meta, tick);
    // A missed grab returns to guard or the jump visually. The full recovery still locks controls.
    if (f.currentMove.isCommandGrab && !f.moveHasHit &&
        f.stateFrame >= f.currentMove.startup + f.currentMove.active) {
      setAnim(f, !f.currentMove.isAirGrab ? 'idle' : f.vy <= 2.2 ? 'jumpApex' : 'jumpDescent');
      return true;
    }
    const changed = frame !== f.animFrame;
    f.animFrame = frame;
    return changed;
  }
  if (f.charId === 'soy' && f.state === 'ATTACK' && f.currentMove) {
    // A one-drawing attack keeps its pose across startup, contact and recovery.
    if (meta.frameCount === 1) return false;
    const m = f.currentMove;
    const activeFrame = f.stateFrame - m.startup;
    if (meta.frameDurations) {
      // Sample the attack clock so hitstop holds the same drawing as the hitbox.
      f.animFrame = frameAtTick(meta, f.stateFrame);
      return true;
    }
    if (f.animId === 'shoulderThrow' || f.animId === 'hipThrow') {
      f.animFrame = soyThrowFrame(f.stateFrame, m, meta.frameDuration);
      return true;
    }
    if (f.animId === 'special1') {
      // Two equal wind-ups, then hold the extended palms as the fireball travels.
      f.animFrame = f.stateFrame < m.startup / 2 ? 0 : activeFrame < 0 ? 1 : 2;
      return true;
    }
    if (f.animId === 'special2') {
      f.animFrame = hurricaneFrame(f.stateFrame, m);
      return true;
    }
    if (f.animId === 'special3') {
      f.animFrame = shoryukenFrame(f.stateFrame, m, CHARACTERS.soy.gravity);
      return true;
    }
    if (f.animId === 'ryu_close_a2H' || f.animId === 'ryu_crouch_a2H') {
      // The axe kick winds up in four poses, the sweep in one. Both recover in three.
      const contact = f.animId === 'ryu_close_a2H' ? 4 : 1;
      if (activeFrame < 0) f.animFrame = Math.floor(f.stateFrame * contact / m.startup);
      else if (activeFrame < m.active) f.animFrame = contact;
      else f.animFrame = contact + 1 + Math.min(2, Math.floor((activeFrame - m.active) * 3 / m.recovery));
      return true;
    }
    if (f.animId === 'ryu_crouch_a1H') {
      f.animFrame = crouchingHeavyPunchFrame(f.stateFrame, m);
      return true;
    }
    if (f.animId === 'attack1M' || f.animId === 'attack1H' ||
        f.animId === 'attack2L' || f.animId === 'attack2M' || f.animId === 'attack2H' ||
        f.animId === 'ryu_close_a1H' || f.animId === 'ryu_close_a2L' ||
        f.animId.startsWith('ryu_neutral_a2')) {
      // Two startup poses, contact throughout the active window, then two recovery poses.
      if (activeFrame < 0) f.animFrame = f.stateFrame < m.startup / 2 ? 0 : 1;
      else if (activeFrame < m.active) f.animFrame = 2;
      else f.animFrame = activeFrame - m.active < m.recovery / 2 ? 3 : 4;
      return true;
    }
    f.animFrame = activeFrame < 0 ? 0 : activeFrame >= m.active ? meta.frameCount - 1
      : Math.min(meta.frameCount - 2, 1 + Math.floor(activeFrame / Math.max(1, m.active / (meta.frameCount - 2))));
    return true;
  }
  if (f.charId === 'lorena' && f.state === 'ATTACK' && f.currentMove) {
    const m = f.currentMove;
    const activeFrame = f.stateFrame - m.startup;
    if (f.animId === 'attack1L') {
      if (activeFrame < 0) f.animFrame = f.stateFrame < m.startup / 2 ? 0 : 1;
      else if (activeFrame < m.active) f.animFrame = 2;
      else f.animFrame = activeFrame - m.active < m.recovery / 2 ? 3 : 4;
      return true;
    }
    if (f.animId === 'special2') {
      if (activeFrame < 0) {
        f.animFrame = Math.floor(f.stateFrame * 5 / m.startup);
      } else if (activeFrame >= m.active) {
        // Unwind the chamber, lower the sneaker and finish on idle 0.
        f.animFrame = 9 + Math.min(6, Math.floor((activeFrame - m.active) * 7 / m.recovery));
      } else {
        // Follow the collision clock after a late first hit. On whiff use the same cadence.
        const interval = m.hitInterval ?? 6;
        const elapsed = f.moveHitCount ? f.stateFrame - f.nextHitFrame + interval : activeFrame;
        const beat = Math.floor(elapsed / interval) + Math.max(0, f.moveHitCount - 1);
        const phase = elapsed % interval;
        const strike = LIGHTNING_KICKS[beat];
        const next = beat + 1 < (m.maxHits ?? 5) ? LIGHTNING_KICKS[beat + 1] : undefined;
        const hold = Math.ceil(m.animTicksPerFrame ?? 2);
        if (phase < hold) f.animFrame = strike;
        else if (phase === hold) f.animFrame = strike === 5 ? 4 : 8;
        else if (next && phase === interval - 1) f.animFrame = next === 5 ? 4 : 8;
        else f.animFrame = next === 5 || (strike === 5 && phase === hold + 1) ? 3 : 9;
      }
      return true;
    }
    if (f.animId === 'special3') {
      f.animFrame = spinningBirdKickFrame(f, m);
      return true;
    }
    if (
      f.animId === 'special1' ||
      f.animId === 'forwardAttack1L' ||
      f.animId === 'attack1M' ||
      f.animId === 'attack1H' ||
      f.animId === 'forwardAttack1H' ||
      f.animId === 'attack2L' ||
      f.animId === 'attack2M' ||
      f.animId === 'attack2H' ||
      f.animId === 'forwardAttack2M' ||
      f.animId === 'forwardAttack2H' ||
      f.animId === 'crouchAttack1' ||
      f.animId === 'crouchAttack2L' ||
      f.animId === 'crouchAttack2M' ||
      f.animId === 'crouchAttack2' ||
      f.animId === 'airAttack1' ||
      f.animId === 'airAttack2' ||
      f.animId === 'airAttack2H' ||
      f.animId === 'forwardAirAttack1' ||
      f.animId === 'forwardAirAttack2' ||
      f.animId === 'forwardAirAttack2H' ||
      f.animId === 'shoulderThrow' ||
      f.animId === 'airBodyToss'
    ) {
      f.animFrame = frameAtTick(meta, f.stateFrame, m.animFrameDurations);
      if (f.animId === 'airAttack2H' && activeFrame >= m.active) {
        fitLorenaHeavyKickRecovery(f, activeFrame - m.active, m.recovery);
      }
      // The final drawing shares the apex tuck. If already falling, unfold
      // through the descent drawings while the attack still owns recovery.
      if ((f.animId === 'airAttack1' || f.animId === 'airAttack2' || f.animId === 'airAttack2H') &&
          f.animFrame === meta.frameCount - 1 && lorenaJumpFrame(f.vy) > 8) {
        setAnim(f, 'neutralJump');
        f.animFrame = 9;
      }
      return true;
    }
    if (f.animId === 'stompKick') {
      const recovery = activeFrame - m.active;
      if (f.moveHasHit) {
        // Contact can happen on any active tick. Hold the planted heel during
        // hitstop, then fold the knee as soon as the bounce starts.
        f.animFrame = Math.min(14, 8 + f.animTick++);
      } else if (recovery < 0) {
        f.animFrame = frameAtTick(meta, f.stateFrame);
      } else {
        // On a miss, retract without playing the two compression drawings.
        f.animFrame = Math.min(14, 10 + recovery);
      }
      // Open out of the shared tuck into forward guard or the falling pose.
      const remaining = m.recovery - recovery;
      if (remaining <= 2) {
        if (f.vx * f.facing > 0.1) {
          f.animFrame = meta.frameCount - remaining;
        } else if (lorenaJumpFrame(f.vy) > 8) {
          setAnim(f, 'neutralJump');
          f.animFrame = 9;
        }
      }
      return true;
    }
  }
  if (f.charId === 'dylan' && f.state === 'ATTACK' && f.currentMove) {
    const m = f.currentMove;
    const activeFrame = f.stateFrame - m.startup;
    if (meta.frameDurations) {
      f.animFrame = frameAtTick(meta, f.stateFrame);
      return true;
    }
    if (f.animId === 'attack1L' || f.animId === 'attack2L') {
      f.animFrame = activeFrame < 0 ? 0 : activeFrame < m.active ? 1 : 2;
      return true;
    }
    if (f.animId === 'attack1M') {
      f.animFrame =
        activeFrame < 0
          ? 0
          : activeFrame < m.active
            ? 1
            : activeFrame - m.active < m.recovery / 2
              ? 2
              : 3;
      return true;
    }
    if (f.animId === 'attack1H') {
      f.animFrame =
        activeFrame < 0
          ? f.stateFrame < m.startup / 2
            ? 0
            : 1
          : activeFrame < m.active
            ? 2
            : activeFrame - m.active < m.recovery / 2
              ? 3
              : 4;
      return true;
    }
    if (f.animId === 'attack2M') {
      if (activeFrame < 0) {
        f.animFrame = f.stateFrame < 4 ? 0 : 1;
      } else if (activeFrame < m.active) {
        f.animFrame = 2;
      } else {
        const recFrame = activeFrame - m.active;
        f.animFrame = recFrame < 4 ? 3 : recFrame < 7 ? 4 : recFrame < 10 ? 5 : 6;
      }
      return true;
    }
    if (f.animId === 'attack2H') {
      if (activeFrame < 0) {
        f.animFrame = f.stateFrame < 6 ? 0 : 1;
      } else if (activeFrame < m.active) {
        f.animFrame = 2;
      } else {
        const recFrame = activeFrame - m.active;
        f.animFrame = recFrame < 5 ? 3 : recFrame < 10 ? 4 : recFrame < 15 ? 5 : 6;
      }
      return true;
    }
    if (f.animId === 'forwardAttack2H') {
      if (activeFrame < 0) {
        f.animFrame =
          f.stateFrame < 4
            ? 0
            : f.stateFrame < 7
              ? 1
              : f.stateFrame < 10
                ? 2
                : 3;
      } else if (activeFrame < m.active) {
        f.animFrame = 4;
      } else {
        const recFrame = activeFrame - m.active;
        f.animFrame = recFrame < 5 ? 5 : recFrame < 10 ? 6 : 7;
      }
      return true;
    }
  }
  f.animTick += 1;
  if (f.animTick >= frameTicks(meta, f.animFrame)) {
    f.animTick = 0;
    if (f.animFrame < meta.frameCount - 1) {
      f.animFrame += 1;
      return true;
    } else if (f.charId === 'lorena' && f.animId === 'victory') {
      // A round win and a match win both finish in the breathing salute.
      setAnim(f, 'victoryHold');
      return true;
    } else if ((f.charId === 'lorena' || f.charId === 'dylan') && f.animId === 'intro' && f.state === 'INTRO') {
      // Start breathing in guard while the countdown still locks fighter control.
      setAnim(f, 'idle');
      return true;
    } else if (f.charId === 'lorena' && f.animId === 'wallJump' && f.state === 'JUMP') {
      setAnim(f, 'forwardJump');
      f.animFrame = LORENA_FLIP_DIVE;
      return true;
    } else if (meta.loop) {
      f.animFrame = 0;
      return true;
    }
  }
  return false;
}

export function spawnEffect(
  state: MatchState,
  kind: MatchState['effects'][number]['kind'],
  x: number,
  y: number,
  color: string,
  facing: 1 | -1 = 1
): void {
  state.effects.push({
    id: state.nextEntityId++,
    kind,
    x,
    y,
    frame: 0,
    maxFrames: kind === 'heavyHit' ? 14 : 10,
    color,
    facing,
  });
}

export function getWorldBox(
  f: FighterRuntime,
  rel: Box
): { left: number; right: number; top: number; bottom: number } {
  const sx = rel.x * VISUAL_HITBOX_SCALE;
  const sy = rel.y * VISUAL_HITBOX_SCALE;
  const sw = rel.w * VISUAL_HITBOX_SCALE;
  const sh = rel.h * VISUAL_HITBOX_SCALE;
  const x1 = f.x + sx * f.facing;
  const x2 = f.x + (sx + sw) * f.facing;
  return {
    left: Math.min(x1, x2),
    right: Math.max(x1, x2),
    top: f.y + sy,
    bottom: f.y + sy + sh,
  };
}

export const DAMIAN_KICK_LANDING = 26;

export function hasCrouchingHurtbox(f: FighterRuntime): boolean {
  if (f.charId === 'damian' && f.state === 'ATTACK' && f.animId === 'forwardAttack2H' && f.stateFrame >= DAMIAN_KICK_LANDING) {
    return true;
  }
  // Collisions run before animation advancement. Read the current tick for the stance.
  const uppercutFrame = f.animId === 'ryu_crouch_a1H' && f.currentMove
    ? crouchingHeavyPunchFrame(f.stateFrame, f.currentMove) : undefined;
  // From the seated tuck through the kneeling recovery, Soy stays below standing height.
  if (f.state === 'ATTACK' && f.animId === 'hipThrow' && f.charId === 'soy' && f.currentMove) {
    const frame = soyThrowFrame(f.stateFrame, f.currentMove, animationFor('soy', 'hipThrow').frameDuration);
    return frame >= 2 && frame <= 7;
  }
  return (
    f.state === 'CROUCH' ||
    f.state === 'CROUCH_DOWN' ||
    f.state === 'BLOCK_CROUCH' ||
    (f.state === 'HITSTUN' && f.animId === 'crouchingHit') ||
    (f.state === 'ATTACK' && (f.currentMove?.id === 'crouchA1' || f.currentMove?.id === 'crouchA2' ||
      f.animId.startsWith('crouchAttack') ||
      f.animId === 'ryu_crouch_a1L' || f.animId === 'ryu_crouch_a1M' ||
      f.animId === 'ryu_crouch_a2L' || f.animId === 'ryu_crouch_a2M' || f.animId === 'ryu_crouch_a2H' ||
        uppercutFrame === 0 || uppercutFrame === 3))
  );
}

export function getFighterHurtbox(
  f: FighterRuntime,
  incoming?: AnimationId
): { left: number; right: number; top: number; bottom: number } {
  const cfg = CHARACTERS[f.charId];
  const h = hasCrouchingHurtbox(f) ? Math.round(cfg.pushHeight * 0.68) : cfg.pushHeight;
  // The normal body box ends at the shoulders. Include the head for the air-to-air headbutt.
  const head = incoming === 'jumpHeadbutt' && f.y < GROUND_Y ? 44 : 0;
  const w = cfg.pushWidth + 8;
  return {
    left: f.x - w / 2,
    right: f.x + w / 2,
    top: f.y - h - head,
    bottom: f.y,
  };
}

export function boxesOverlap(
  a: { left: number; right: number; top: number; bottom: number },
  b: { left: number; right: number; top: number; bottom: number }
): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
