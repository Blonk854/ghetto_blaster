import { CHARACTERS } from '../characters';
import { damianContact } from '../damianNormals';
import { strikeTip } from './attackTrails';
import { normalStrike } from '../normalStrike';
import { STRIKE_STYLES } from '../strikeStyles';
import { registerComboHit } from '../matchFeedback';
import {
  BITE, biteSheetTick, canAirCatch, canCloseGrab, carryAirToss, carryBiteGrab, carryFaceGrab, carryGroundedThrow, carryPiledriver, CHEST_GRAB,
  DOUBLE_SUPLEX, isDoubleSuplex, AIR_TOSS, GROUNDER, SUPLEX, isSuplex, isGrounder,
  FACE_GRAB, faceHold, groundedThrow, isChestGrab, isFaceGrab, isGroundedThrow, isPiledriver, isStandingThrow, PILEDRIVER,
  isAirToss, startAirToss,
} from '../damianThrows';
import { CLOTHESLINE_END, CLOTHESLINE_TURN, isDamianSpin, lariatArms } from '../damianSpins';
import { carryDylanThrow, startDylanThrow } from '../dylanThrows';
import { animationFor, DAMIAN_CLOTHESLINE_CELLS, DOCKSIDE_SLAM, frameTicks, SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import { forwardJumpHeavyKickContact } from '../sprites/lorenaForwardJumpHeavyKick';
import { hurricaneHitbox, shoryukenHitbox, SOY_CLOSE_RANGE } from '../soyMoves';
import { FighterRuntime, HitsparkTier, InputState, MatchState, MoveData, Projectile, ShotVisual } from '../types';
import {
  boxesOverlap,
  cueAt,
  cueMovement,
  frameAtTick,
  getFighterHurtbox,
  getWorldBox,
  hasCrouchingHurtbox,
  setAnim,
  spawnEffect,
  spinningBirdKickFrame,
  triggerCombatDamageShake,
  triggerCombatShake,
} from './combatHelpers';
import { groundContact } from './groundEffects';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, STAGE_WIDTH } from './constants';
import { counterKind, COUNTERS } from './counters';
import { canStrike, comboStrike } from './combos';
import { spawnHitsparkBurst } from './hitsparks';
import { clearInputBuffer } from './inputBuffer';
import { consumePerfectBlock, isBlockingMove, PERFECT_BLOCK, splashFacing } from './guard';
import { resolveThrowContact } from './throwBreak';
import type { DamageShakeCategory } from './screenShake';

type StrikeReaction = 'hitstun' | 'closeAbdomenHit' | 'closeHeadHit' | 'crouchingHit';

function overlapCenterY(a: { top: number; bottom: number }, b: { top: number; bottom: number }): number {
  return (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) * 0.5;
}

function shotVisual(state: MatchState, p: Projectile): ShotVisual {
  const owner = state.fighters[p.ownerSlot].charId;
  return {
    kind: owner === 'dylan' ? 'disc' : owner === 'lorena' ? 'ki' : 'wave',
    color: p.color, coreColor: p.coreColor, secondaryColor: p.secondaryColor,
  };
}

function applyStrikeHit(
  state: MatchState,
  attacker: FighterRuntime,
  defender: FighterRuntime,
  defenderInput: InputState,
  move: MoveData,
  impactX: number,
  impactY: number,
  contactY: number,
  reaction: StrikeReaction = 'hitstun',
  projectile?: Projectile
): void {
  // A rear sweep or splash pushes away from the contact side without turning Damian.
  const splash = move.anim === 'siberianSplash';
  const strikeFacing = (isDamianSpin(move.id) || splash) && defender.x !== attacker.x
    ? (defender.x > attacker.x ? 1 : -1) : attacker.facing;
  const heavyContact = move.hitstop >= 8 || move.knockdown || (!!move.isSpecial && move.hitstop > 4);
  // A shot keeps its travel direction even if its owner has turned around.
  const facing = projectile ? (projectile.vx < 0 ? -1 : 1) : strikeFacing;
  const shot = projectile && shotVisual(state, projectile);
  const normal = !projectile && !move.isSpecial && !move.isCommandGrab ? normalStrike[move.id] : undefined;
  // Check armor on defender
  if (
    defender.state === 'ATTACK' &&
    defender.currentMove?.armorFrames &&
    defender.stateFrame < defender.currentMove.armorFrames &&
    !move.isCommandGrab
  ) {
    const armorDamage = Math.round(move.damage * 0.45);
    defender.health = Math.max(0, defender.health - armorDamage);
    defender.hitFlashFrames = 6;
    defender.hitFlashColor = '#FBBF24';
    defender.hitShakeFrames = 4;
    state.hitstopFrames = Math.max(state.hitstopFrames, 5);
    triggerCombatDamageShake(state, {
      damage: move.damage,
      category: 'armor',
      directionX: facing,
    });
    spawnHitsparkBurst(state, 'armor', impactX, impactY, facing, '#FBBF24', false, '#F97316',
      { kind: 'armor', facing, heavy: heavyContact, shot });
    state.strikeSources[state.audioEvents.length] = {
      collision: projectile ? 'armorProjectile' : heavyContact ? 'armorHeavy' : 'armorLight',
      x: impactX,
    };
    state.audioEvents.push('armor');
    if (heavyContact && defender.health > 0) {
      state.fighterVoices.push({ slot: defender.slot, charId: defender.charId, call: 'brace' });
    }
    return;
  }

  // Both fighters have moved now. A defender who stepped first may still face the old side.
  const guardFacing = splash ? splashFacing(defender, attacker) : defender.facing;
  const blocked = !move.isCommandGrab && isBlockingMove(defender, move.hitLevel, defenderInput, guardFacing);
  if (splash) defender.facing = guardFacing;

  if (blocked) {
    const perfect = consumePerfectBlock(defender, state.phaseFrame);
    if (!perfect && normal && move.cancelable) {
      attacker.cancelWindow = { contact: attacker.stateFrame, kind: 'block' };
    }
    if (perfect) defender.defenseFeedback = { kind: 'perfectBlock', hitFrame: state.frameCount };
    else defender.health = Math.max(0, defender.health - move.chipDamage);
    defender.stunFrames = perfect ? Math.max(1, move.blockstun - PERFECT_BLOCK.stunReduction) : move.blockstun;
    defender.vx = move.knockbackX * 0.65 * strikeFacing;
    defender.state = defenderInput.down ? 'BLOCK_CROUCH' : 'BLOCK_STAND';
    defender.stateFrame = 0;
    defender.currentMove = null;
    defender.hitShakeFrames = 4;
    setAnim(defender, defenderInput.down ? 'blockCrouch' : 'blockStand', true);
    state.hitstopFrames = Math.max(state.hitstopFrames, Math.max(3, move.hitstop - 2));
    if (move.hitstop >= 8 || move.knockdown || !!move.isSpecial) {
      triggerCombatDamageShake(state, {
        damage: move.damage,
        category: 'block',
        directionX: facing,
      });
    }
    if (defender.charId === 'damian' && defender.state === 'BLOCK_STAND' && attacker.charId === 'soy' &&
        (move.anim === 'attack1L' || move.anim === 'attack1M' || move.anim === 'attack1H')) {
      // Soy's standing punches meet the raised sleeve above the hurtbox overlap.
      // The sleeve center is x=274 at 2×, relative to Damian's x=192 pivot.
      impactX = defender.x + defender.facing * 41 * CHARACTERS.damian.spriteScale;
      impactY = attacker.y - (move.anim === 'attack1L' ? 139.5 : 143.5) * CHARACTERS.soy.spriteScale;
    }
    const guardScale = normal ? { light: 0.78, medium: 1, heavy: 1.2 }[normal.strength] : heavyContact ? 1.2 : 0.9;
    const color = perfect ? '#36FFD2' : '#60A5FA';
    const shield = spawnEffect(state, 'block', impactX, impactY, color, facing, guardScale);
    if (perfect) shield.perfectBlock = true;
    spawnHitsparkBurst(state, 'block', impactX, impactY, facing, color, false, perfect ? '#CCFFF7' : '#BFDBFE',
      shot && { kind: 'projectile', shot, facing });
    state.strikeSources[state.audioEvents.length] = projectile ? 'projectile' : { attacker: attacker.charId, move };
    cueAt(state, 'block', impactX);
    if (perfect) cueAt(state, 'perfectBlock', impactX);
    if (heavyContact && defender.health > 0) {
      state.fighterVoices.push({ slot: defender.slot, charId: defender.charId, call: 'brace' });
    }
    return;
  }

  // Clean Hit!
  const clotheslineFinish = move.id === 'spinningClothesline' && move.knockdown;
  if (clotheslineFinish && attacker.currentMove) {
    // Only a clean finishing sweep avoids the extra recovery. Never modify the shared move.
    attacker.currentMove = { ...attacker.currentMove, recovery: CLOTHESLINE_END - move.startup - move.active };
  }
  // Read the stance before clearing an interrupted crouching move.
  const isLightFlurryHit = !!move.maxHits && move.maxHits > 1 && move.hitstop <= 4;
  const isHeavy = !isLightFlurryHit && (move.hitstop >= 8 || move.knockdown || !!move.isSpecial || !!move.isCommandGrab);
  if ((defender.charId === 'soy' || defender.charId === 'lorena' || defender.charId === 'dylan') &&
      hasCrouchingHurtbox(defender)) {
    reaction = 'crouchingHit';
  } else if (defender.charId === 'damian' && !hasCrouchingHurtbox(defender)) {
    // Classify the actual overlap before any cosmetic spark offsets.
    const height = (defender.y - contactY) / CHARACTERS.damian.pushHeight;
    if (move.hitLevel === 'high' || (move.hitLevel !== 'low' && height >= 0.85)) {
      reaction = 'closeHeadHit';
    } else if (move.hitLevel !== 'low' && height >= 0.35) {
      reaction = 'closeAbdomenHit';
    }
  } else if (defender.charId === 'dylan') {
    const head = move.hitLevel === 'high' || defender.y - contactY >= CHARACTERS.dylan.pushHeight * 0.85;
    reaction = head ? 'closeHeadHit' : isHeavy ? 'closeAbdomenHit' : 'hitstun';
  } else if (defender.charId === 'lorena') {
    // Use the same top 15% head zone as Soy, at any range and regardless of guard level.
    reaction = defender.y - contactY >= CHARACTERS.lorena.pushHeight * 0.85
      ? 'closeHeadHit' : 'closeAbdomenHit';
  }
  // Soy's painted knuckles (372,89 or 400,97 at 2×) sit above the hitbox overlap.
  if ((defender.charId === 'lorena' || defender.charId === 'damian') &&
      reaction === 'closeHeadHit' && attacker.charId === 'soy' &&
      (move.anim === 'attack1L' || move.anim === 'attack1M' || move.anim === 'attack1H')) {
    const jab = move.anim === 'attack1L';
    const scale = CHARACTERS.soy.spriteScale;
    impactX = attacker.x + attacker.facing * (jab ? 90 : 104) * scale;
    impactY = attacker.y - (jab ? 139.5 : 143.5) * scale;
  }
  const counter = counterKind(defender, move);
  const bonus = counter && COUNTERS[counter];
  const combo = comboStrike(attacker, defender, move, projectile);
  const damage = Math.round(move.damage * (combo.scale + (bonus?.damagePercent ?? 0)) / 100);
  const healthBeforeHit = defender.health;
  const pending = move.isCommandGrab && state.throwWindow?.attacker === attacker.slot;
  if (!pending) defender.health = Math.max(0, defender.health - damage);
  const isKO = healthBeforeHit <= damage;
  if (!projectile) attacker.moveConnected = true;
  if (!isKO && normal && (combo.launcher || (move.cancelable && (!combo.juggle || combo.airHitsLeft)))) {
    attacker.cancelWindow = { contact: attacker.stateFrame, kind: combo.launcher ? 'launch' : 'hit' };
  }
  // A projectile already in flight can break the grip after the catch.
  if (attacker.bodyToss?.standing) {
    attacker.bodyToss = undefined;
    attacker.stunFrames = Math.min(4, attacker.stunFrames);
  } else if (isPiledriver(defender) && attacker.bodyToss) {
    attacker.bodyToss = undefined;
    attacker.stunFrames = Math.min(32, attacker.stunFrames);
    attacker.vy = 0;
  }
  defender.currentMove = null;
  clearInputBuffer(defender);
  if (!pending) registerComboHit(attacker, healthBeforeHit - defender.health, state.frameCount, counter, combo);

  defender.hitFlashFrames = isHeavy ? 10 : isLightFlurryHit ? 4 : 7;
  defender.hitFlashColor = isHeavy ? (normal ? STRIKE_STYLES[attacker.charId].flash : '#FCA5A5') : '#FFFFFF';
  defender.hitShakeFrames = isHeavy ? 10 : isLightFlurryHit ? 4 : 6;

  const airborneKnockdown = combo.launcher || move.knockdown || defender.y < GROUND_Y;
  defender.vx = move.knockbackX * strikeFacing;

  if (airborneKnockdown) {
    defender.vy = move.knockbackY < 0 ? move.knockbackY : -6.2;
    const grounded = isGroundedThrow(attacker);
    const slam = attacker.charId === 'damian' && move.isCommandGrab && !grounded && !move.isAirGrab;
    const bodyToss = attacker.charId === 'lorena' && move.isCommandGrab;
    // Start the lift off the floor so grounded knockdown friction doesn't cancel it.
    if ((clotheslineFinish && defender.y >= GROUND_Y) ||
        (defender.charId === 'lorena' && defender.y >= GROUND_Y && !bodyToss && !slam && !grounded) ||
        (attacker.charId === 'soy' && (move.anim === 'shoulderThrow' || move.anim === 'hipThrow'))) {
      defender.y = GROUND_Y - 1;
    }
    defender.state = 'KNOCKDOWN';
    defender.recovery = !move.isCommandGrab && !isKO ? { airHitsLeft: combo.airHitsLeft } : undefined;
    if (!isKO && (combo.launcher || combo.juggle)) {
      // A steep first launch keeps the body in striking range. The second
      // lift is smaller, then a finisher sends the defender away to land.
      defender.y = Math.min(defender.y, GROUND_Y - 1);
      const height = GROUND_Y - defender.y;
      defender.vx = (combo.airHitsLeft ? 0.55 : 6) * facing;
      defender.vy = combo.launcher ? -Math.sqrt(2 * CHARACTERS[defender.charId].gravity * Math.max(0, 76 - height))
        : combo.airHitsLeft ? -3.5 : -2;
    }
    defender.pendingFall = move.isCommandGrab ? 'slam' : 'bodyFall';
    defender.stateFrame = 0;
    defender.stunFrames = 32;
    setAnim(defender, 'knockdown', true);
    if (slam) {
      const timing = isPiledriver(attacker) ? PILEDRIVER : DOCKSIDE_SLAM;
      const slamImpactTick = timing.impact - attacker.stateFrame;
      // The longer flight must not consume the grounded knockdown before landing.
      if (timing === PILEDRIVER) defender.stunFrames += slamImpactTick;
      defender.vy = 0;
      defender.bodyToss = {
        dx: defender.x - attacker.x, dy: 0,
        slamImpactTick,
        releaseTick: timing.release - 1 - attacker.stateFrame,
      };
    } else if (isAirToss(attacker)) {
      startAirToss(attacker, defender, CHARACTERS.damian.gravity);
    } else if (grounded) {
      defender.stunFrames = move.hitstun;
      defender.vy = 0;
      defender.bodyToss = {
        dx: defender.x - attacker.x, dy: 0, releaseTick: groundedThrow(attacker).impact - 1 - attacker.stateFrame,
      };
    } else if (attacker.charId === 'dylan' && move.isCommandGrab &&
        (move.anim === 'hipThrow' || move.anim === 'shoulderThrow' || move.anim === 'airBodyToss')) {
      startDylanThrow(attacker, defender, move.anim);
    } else if (bodyToss) {
      const meta = animationFor('lorena', move.anim);
      // The third drawing releases. A late air catch has fewer ticks left to lift.
      defender.bodyToss = {
        dx: defender.x - attacker.x,
        dy: defender.y - attacker.y,
        releaseTick: frameTicks(meta, 0) + frameTicks(meta, 1) - attacker.stateFrame,
      };
    }
  } else {
    defender.state = 'HITSTUN';
    defender.stateFrame = 0;
    defender.stunFrames = move.hitstun + (bonus?.hitstun ?? 0);
    if (move.anim === 'biteGrab') {
      // One damage award on catch. Keep both clocks aligned even on a late catch.
      defender.bodyToss = {
        standing: true, dx: defender.x - attacker.x, dy: 0,
        releaseTick: BITE.release - attacker.stateFrame,
      };
      defender.stunFrames = BITE.defenderFree - attacker.stateFrame;
      defender.vy = 0;
      reaction = 'hitstun';
    } else if (move.anim === 'faceGrab') {
      // A finishing grab drops the opponent as the shove begins.
      defender.bodyToss = {
        standing: true, dx: defender.x - attacker.x, dy: 0,
        releaseTick: (isKO ? FACE_GRAB.shove : FACE_GRAB.release) - attacker.stateFrame,
      };
      defender.stunFrames = FACE_GRAB.defenderFree - attacker.stateFrame;
      defender.vy = 0;
      reaction = 'hitstun';
    }
    setAnim(defender, reaction, true);
    if (move.anim === 'faceGrab') defender.animFrame = faceHold[defender.charId].frame;
    // Use a planted, upright reaction so the jaw meets the head on each snap.
    if (move.anim === 'biteGrab' && (defender.charId === 'lorena' || defender.charId === 'damian')) {
      defender.animFrame = 2;
    }
    // Light hits start on the smaller recoil, including on a re-hit during recovery.
    if (defender.charId === 'lorena' && !isHeavy) defender.animFrame = 1;
  }

  const tier: HitsparkTier =
    normal?.strength ?? (move.isSpecial || move.isCommandGrab ? 'special' : isHeavy ? 'heavy' : 'light');
  const attackerCfg = CHARACTERS[attacker.charId];
  const accentColor = attackerCfg.accentColor;
  const fxSecondary = attackerCfg.fxSecondaryColor ?? '#FACC15';

  state.hitstopFrames = Math.max(state.hitstopFrames, move.hitstop);
  if (move.isCommandGrab) {
    // Save the large vertical impulse for the actual slam.
    triggerCombatShake(state, 'grab', facing);
  } else if (isHeavy) {
    const category: DamageShakeCategory = move.isSpecial ? 'special' : 'heavy';
    triggerCombatDamageShake(state, {
      damage,
      category,
      directionX: facing,
      knockdown: move.knockdown,
      isCommandGrab: move.isCommandGrab,
      isKO,
    });
  } else {
    triggerCombatShake(state, normal?.strength === 'medium' ? 'light' : 'tap', facing);
  }
  const strike = normal && { kind: normal.kind, attacker: attacker.charId };
  spawnHitsparkBurst(state, tier, impactX, impactY, facing, accentColor, isKO, fxSecondary,
    shot ? { kind: 'projectile', shot, facing } : strike);
  if (move.isCommandGrab) {
    cueMovement(state, attacker, 'grab');
  } else {
    if (projectile) {
      state.strikeSources[state.audioEvents.length] = {
        collision: attacker.charId === 'dylan' ? 'discHit' : attacker.charId === 'lorena' ? 'kiHit' : 'waveHit',
        x: impactX,
      };
    } else if (!move.isSpecial) {
      state.strikeSources[state.audioEvents.length] = { attacker: attacker.charId, move };
    }
    cueAt(state, isHeavy ? 'hitHeavy' : 'hitLight', impactX);
  }
  if (!pending && defender.charId === 'dylan' && move.damage > 0) cueAt(state, 'dylanHit', defender.x);
  if (!isKO && move.damage > 0) {
    const speaker = move.isCommandGrab ? attacker : defender;
    state.fighterVoices.push({
      slot: speaker.slot, charId: speaker.charId, call: move.isCommandGrab ? 'grab' : isHeavy ? 'hurtHeavy' : 'hurt',
    });
  }
}

// From the last active tick through the open-hand release, relative to Soy's floor pivot.
// The grip follows the incoming side until the overhead pivot on the third drawing.
const shoulderCarry = [
  [68, 12], [60, 38], [45, 72], [24, 106],
  [0, 134], [8, 150], [20, 160],
  [36, 162], [55, 158], [73, 146],
  [90, 125], [104, 102], [116, 78],
  [126, 58],
] as const;

// Throw 2 rolls onto the back, then releases as the leg reaches its peak on drawing five.
const hipCarry = [
  [72, 18], [63, 51], [49, 82], [29, 104],
  [0, 112], [39, 112], [80, 114],
  [124, 117], [148, 124], [166, 139], [181, 150],
] as const;

function carrySoyThrow(state: MatchState, soy: FighterRuntime, target: FighterRuntime): boolean {
  const move = soy.currentMove;
  if (soy.charId !== 'soy' || soy.state !== 'ATTACK' ||
      (move?.anim !== 'shoulderThrow' && move?.anim !== 'hipThrow') ||
      !soy.moveHasHit || target.state !== 'KNOCKDOWN') return false;
  const tick = soy.stateFrame - (move.startup + move.active - 1);
  const shoulder = move.anim === 'shoulderThrow';
  const carry = shoulder ? shoulderCarry : hipCarry;
  const offset = carry[tick];
  if (!offset) return false;
  if (tick === 1) cueMovement(state, soy, 'throwLift');
  if (tick === carry.length - 5) cueMovement(state, soy, 'throwTurn');

  const direction = move.knockbackX > 0 ? soy.facing : -soy.facing;
  const dx = offset[0] * (tick < 4 ? soy.facing : direction);
  // Keep the pair together at a wall, including when throwing out of the corner.
  target.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, soy.x + dx));
  soy.x = target.x - dx;
  target.y = GROUND_Y - offset[1];
  const releaseVelocity = shoulder ? 14 : 5.5;
  target.vy = tick === carry.length - 1 ? releaseVelocity : 0;
  return true;
}

// Vertical distance from the floor, starting with the scoop and ending just before impact.
const docksideLift = [0, 4, 12, 22, 38, 58, 78, 86, 86, 78, 60, 32] as const;

function carryBodyToss(state: MatchState, thrower: FighterRuntime, target: FighterRuntime): boolean {
  const toss = target.bodyToss;
  if (!toss || target.stateFrame > toss.releaseTick) return false;
  if (toss.standing) {
    if (target.stateFrame === toss.releaseTick || !isStandingThrow(thrower)) {
      target.bodyToss = undefined;
      return false;
    }
    if (isFaceGrab(thrower)) {
      carryFaceGrab(thrower, target, toss.dx);
      if (thrower.stateFrame === FACE_GRAB.shove) {
        setAnim(target, 'closeHeadHit', true);
        target.animFrame = faceHold[target.charId].shoved;
        triggerCombatShake(state, 'light', thrower.facing);
        cueAt(state, 'hitLight', target.x);
      }
      return true;
    }
    carryBiteGrab(thrower, target, toss.dx);
    if (biteSheetTick(thrower.stateFrame) === BITE.first) {
      // The jaw is at (274, 142) in the painted contact cell.
      const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
      spawnHitsparkBurst(state, 'light', thrower.x + 82 * scale * thrower.facing,
        thrower.y - 274 * scale, thrower.facing, '#FFCE62');
      target.hitShakeFrames = 3;
      target.hitFlashFrames = 2;
      triggerCombatShake(state, 'light', thrower.facing);
      cueAt(state, 'bite', target.x);
    }
    return true;
  }
  if (thrower.state !== 'ATTACK' || !thrower.currentMove?.isCommandGrab) {
    // A projectile interrupted the grip. Let gravity take over immediately.
    toss.releaseTick = target.stateFrame;
    toss.dylanRotation = undefined;
    if (toss.slamImpactTick === undefined) target.y = Math.min(target.y, GROUND_Y - 1);
    target.vy = 0;
    return false;
  }
  if (isAirToss(thrower)) {
    if (thrower.stateFrame === AIR_TOSS.lift) cueMovement(state, thrower, 'throwLift');
    if (thrower.stateFrame === AIR_TOSS.release) cueMovement(state, thrower, 'airRelease');
    carryAirToss(thrower, target, CHARACTERS[target.charId].gravity);
    return true;
  }
  if (isGroundedThrow(thrower)) {
    carryGroundedThrow(thrower, target, toss.dx);
    // The special throws already have dedicated scoops, spins and dives.
    const tick = thrower.stateFrame;
    if ((isSuplex(thrower) && tick === SUPLEX.lift) || (isGrounder(thrower) && tick === GROUNDER.lift)) {
      cueMovement(state, thrower, 'throwLift');
    }
    if ((isSuplex(thrower) && tick === SUPLEX.fall) || (isGrounder(thrower) && tick === GROUNDER.slam) ||
        (isChestGrab(thrower) && tick === CHEST_GRAB.topple)) {
      cueMovement(state, thrower, 'throwTurn');
    }
    if (isDoubleSuplex(thrower) && thrower.stateFrame === DOUBLE_SUPLEX.slam) {
      // The first back slam. All of the damage was dealt on the catch.
      spawnEffect(state, 'dust', target.x, GROUND_Y, '#CBD5E1', thrower.facing);
      cueAt(state, 'land', target.x);
      groundContact(state, target, 'slam');
      cueAt(state, 'ringCrash', target.x);
    }
    if (isChestGrab(thrower) && thrower.stateFrame === CHEST_GRAB.press) {
      // The palm is at (345, 180) in the second painted cell.
      const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
      spawnHitsparkBurst(state, 'light', thrower.x + 153 * scale * thrower.facing,
        thrower.y - 236 * scale, thrower.facing, '#FFCE62');
      triggerCombatShake(state, 'light', thrower.facing);
      cueAt(state, 'hitLight', target.x);
    }
    return true;
  }
  if (toss.slamImpactTick !== undefined) {
    if (isPiledriver(thrower)) {
      carryPiledriver(thrower, target, toss.dx);
      return true;
    }
    // Track the painted hands. Pull from the real catch distance, even on the last active tick.
    const tick = thrower.stateFrame;
    const { scoop, lift } = DOCKSIDE_SLAM;
    const dx = tick < scoop ? toss.dx : thrower.facing * (tick < lift ? 98 : 88);
    // Leave clearance for the head as the opponent passes through horizontal.
    const margin = tick < lift ? Math.min(70, Math.max(0, tick - scoop + 4) * 14) : 30;
    target.x = Math.max(ARENA_LEFT + margin, Math.min(ARENA_RIGHT - margin, thrower.x + dx));
    thrower.x = target.x - dx;
    target.facing = thrower.facing === 1 ? -1 : 1;
    target.y = GROUND_Y - (docksideLift[tick - scoop] ?? 0);
    return true;
  }
  if (thrower.charId === 'dylan') {
    const anim = thrower.currentMove.anim;
    if (anim === 'hipThrow' || anim === 'shoulderThrow' || anim === 'airBodyToss') {
      if (thrower.stateFrame === 7) cueMovement(state, thrower, 'throwLift');
      if (target.stateFrame === toss.releaseTick - 4) {
        cueMovement(state, thrower, anim === 'airBodyToss' ? 'airRelease' : 'throwTurn');
      }
      carryDylanThrow(thrower, target, anim);
      return true;
    }
  }
  const direction = Math.sign(target.vx);
  const air = thrower.animId === 'airBodyToss';
  // Lorena's quick toss goes directly from grip to rotation.
  if (target.stateFrame === Math.ceil(toss.releaseTick / 2)) {
    cueMovement(state, thrower, air ? 'airRelease' : 'throwTurn');
  }
  // Move from the actual catch point to the shoulder, then down past the
  // outstretched hands. Use the moving thrower's pivot even during a jump.
  const t = target.stateFrame / toss.releaseTick;
  const pull = Math.max(0, 1 - 2 * t);
  const swing = Math.max(0, 2 * t - 1);
  const dx = toss.dx * pull + direction * swing * (air ? 90 : 112);
  const lift = (air ? 80 : 110) * 4 * t * (1 - t) + (air ? 22 : 14) * t;
  // Move the pair together if the intended exit side is against the wall.
  target.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, thrower.x + dx));
  if (target.x !== thrower.x + dx) thrower.x = target.x - dx;
  target.y = Math.min(GROUND_Y - 1, thrower.y + toss.dy * pull - lift);
  if (t >= 0.5) {
    thrower.facing = direction > 0 ? 1 : -1;
    target.facing = direction > 0 ? -1 : 1;
  }
  target.vy = t === 1 ? (air ? 12 : 10) : 0;
  return true;
}

export function resolvePushboxesAndBounds(state: MatchState): void {
  const [f1, f2] = state.fighters;
  const cfg1 = CHARACTERS[f1.charId];
  const cfg2 = CHARACTERS[f2.charId];

  // Clamp to stage walls
  f1.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f1.x));
  f2.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f2.x));

  if (carryBodyToss(state, f1, f2) || carryBodyToss(state, f2, f1)) return;
  if (carrySoyThrow(state, f1, f2) || carrySoyThrow(state, f2, f1)) return;

  // Only separate if vertical ranges overlap
  const vOverlap = Math.abs(f1.y - f2.y) < 128;
  if (!vOverlap) return;

  let minSep = (cfg1.pushWidth + cfg2.pushWidth) * 0.5;
  // Expand the existing pushboxes so a wall transfers the recoil to the free fighter.
  if (f1.state === 'THROW_BREAK' && f2.state === 'THROW_BREAK') {
    const t = Math.min(1, f1.stateFrame / 7);
    minSep += (152 - minSep) * (1 - (1 - t) ** 2);
  }
  // Allow the horizontal dive to clear a grounded fighter. Restore space as the feet come down.
  const splash = f1.currentMove?.anim === 'siberianSplash' ? f1 : f2.currentMove?.anim === 'siberianSplash' ? f2 : null;
  const target = splash === f1 ? f2 : f1;
  if (splash && target.y === GROUND_Y) {
    // Never swap sides by pinning both pivots against the same wall.
    const room = Math.min(target.x - ARENA_LEFT, ARENA_RIGHT - target.x);
    const height = GROUND_Y - splash.y;
    minSep -= Math.min(room, minSep * Math.min(1, height / 76));
    if (height < 76) minSep = Math.max(6, minSep);
  }
  const dx = f2.x - f1.x;
  const absDx = Math.abs(dx);

  if (absDx < minSep) {
    const push = (minSep - absDx) * 0.5;
    const dir = dx === 0 ? (f1.slot === 0 ? 1 : -1) : Math.sign(dx);
    f1.x -= dir * push;
    f2.x += dir * push;

    // Re-clamp and push the other fighter out if pinned in a corner
    if (f1.x < ARENA_LEFT) {
      f1.x = ARENA_LEFT;
      f2.x = Math.min(ARENA_RIGHT, ARENA_LEFT + minSep);
    } else if (f1.x > ARENA_RIGHT) {
      f1.x = ARENA_RIGHT;
      f2.x = Math.max(ARENA_LEFT, ARENA_RIGHT - minSep);
    }
    if (f2.x < ARENA_LEFT) {
      f2.x = ARENA_LEFT;
      f1.x = Math.min(ARENA_RIGHT, ARENA_LEFT + minSep);
    } else if (f2.x > ARENA_RIGHT) {
      f2.x = ARENA_RIGHT;
      f1.x = Math.max(ARENA_LEFT, ARENA_RIGHT - minSep);
    }
  }
}

export function resolveCombatCollisions(state: MatchState, inputs: [InputState, InputState]): void {
  const [f1, f2] = state.fighters;

  // 1. Melee attack hitboxes
  const pairs: Array<[FighterRuntime, FighterRuntime, InputState]> = [
    [f1, f2, inputs[1]],
    [f2, f1, inputs[0]],
  ];

  for (const [attacker, defender, defInput] of pairs) {
    if (attacker.state !== 'ATTACK' || !attacker.currentMove) continue;
    const m = attacker.currentMove;
    const maxHits = m.maxHits ?? 1;
    if (maxHits === 1 && attacker.moveHasHit) continue;
    if (maxHits > 1 && (attacker.moveHitCount >= maxHits || attacker.stateFrame < attacker.nextHitFrame)) continue;
    // Projectile moves spawn a projectile instead of hitting via melee unless close? Let's keep projectile clean!
    if (m.projectile) continue;
    if (m.isCommandGrab) {
      if (defender.state === 'THROW_BREAK') continue;
      if ((isStandingThrow(attacker) || isGroundedThrow(attacker)) && !canCloseGrab(attacker, defender)) continue;
      if (isPiledriver(attacker) && (defender.bodyToss || defender.state === 'HITSTUN' ||
          defender.state === 'BLOCK_STAND' || defender.state === 'BLOCK_CROUCH' ||
          defender.state === 'WAKEUP' || (defender.x - attacker.x) * attacker.facing <= 0)) continue;
      if (isAirToss(attacker) && !canAirCatch(attacker, defender)) continue;
      if (m.isAirGrab) {
        if (defender.y >= GROUND_Y) continue;
      } else if (defender.y < GROUND_Y || defender.state === 'LAND') {
        continue;
      }
    }

    if (attacker.stateFrame >= m.startup && attacker.stateFrame < m.startup + m.active) {
      if (!canStrike(defender, m)) continue;
      if (m.anim === 'jumpHeadbutt' && defender.y >= GROUND_Y) continue;

      let box = m.hitbox;
      let sweepCell: number | undefined;
      if (isDamianSpin(m.id)) {
        // Collision runs before animation advancement. Read the same tick as the renderer.
        const frame = frameAtTick(animationFor('damian', m.anim), attacker.stateFrame);
        sweepCell = m.id === 'spinningClothesline' ? DAMIAN_CLOTHESLINE_CELLS[frame] : frame;
        const arm = lariatArms(sweepCell)[(defender.x - attacker.x) * attacker.facing < 0 ? 1 : 0];
        if (!arm) continue;
        box = arm;
      } else if (attacker.charId === 'lorena' && m.id === 'special3') {
        const frame = spinningBirdKickFrame(attacker, m);
        if (frame !== 12 && frame !== 16) continue;
      } else if (attacker.charId === 'soy' && m.id === 'special2') {
        const kick = hurricaneHitbox(attacker.stateFrame, m);
        if (!kick) continue;
        box = kick;
      } else if (attacker.charId === 'soy' && m.id === 'special3') {
        box = shoryukenHitbox(attacker.stateFrame, m, CHARACTERS.soy.gravity);
      }
      const hb = getWorldBox(attacker, box);
      const hurt = getFighterHurtbox(defender, m.anim);
      if (boxesOverlap(hb, hurt)) {
        if (m.isCommandGrab && resolveThrowContact(state, attacker, defender, defInput)) continue;
        const hitIdx = attacker.moveHitCount;
        attacker.moveHitCount += 1;
        attacker.moveHasHit = true;
        // Gate by turn, not by the interval since the first overlap. Even if the
        // opening missed, a hit or block on the extra turn spends its only contact.
        const clothesline = m.id === 'spinningClothesline';
        const extraTurn = attacker.stateFrame >= CLOTHESLINE_TURN;
        if (clothesline) {
          attacker.nextHitFrame = extraTurn ? CLOTHESLINE_END : CLOTHESLINE_TURN;
        } else if (maxHits > 1) {
          attacker.nextHitFrame = attacker.stateFrame + (m.hitInterval ?? 6);
        }
        const isFinalFlurryHit = clothesline ? extraTurn : maxHits > 1 && attacker.moveHitCount >= maxHits;
        const strikeMove: MoveData = isFinalFlurryHit
          ? {
              ...m,
              knockbackX: m.finalKnockbackX ?? m.knockbackX,
              knockbackY: m.finalKnockbackY ?? m.knockbackY,
              knockdown: m.finalKnockdown ?? m.knockdown,
              hitstop: m.finalHitstop ?? m.hitstop,
              hitstun: m.finalHitstun ?? m.hitstun,
              blockstun: m.finalBlockstun ?? m.blockstun,
            }
          : m;
        const sparkJitterY = maxHits > 1 ? [-28, 6, 26, -14, 18, -4][hitIdx % 6] : 0;
        let impactX = (Math.max(hb.left, hurt.left) + Math.min(hb.right, hurt.right)) * 0.5;
        // Classify the actual overlap before adding cosmetic spark jitter.
        const contactY = overlapCenterY(hb, hurt);
        let reaction: StrikeReaction = 'hitstun';
        if (defender.charId === 'soy' && hurt.bottom - hurt.top === CHARACTERS.soy.pushHeight &&
            Math.abs(attacker.x - defender.x) < SOY_CLOSE_RANGE) {
          const contactHeight = (hurt.bottom - contactY) / CHARACTERS.soy.pushHeight;
          // High jabs can center below the head. Other strikes use the actual contact height.
          if (strikeMove.hitLevel === 'high' || (strikeMove.hitLevel !== 'low' && contactHeight > 0.85)) {
            reaction = 'closeHeadHit';
          } else if (strikeMove.hitLevel === 'mid' && contactHeight >= 0.45) {
            reaction = 'closeAbdomenHit';
          }
        }
        let impactY = Math.max(
          hurt.top + 8,
          Math.min(hurt.bottom - 8, contactY + sparkJitterY)
        );
        const contact = attacker.charId === 'damian' && damianContact[attacker.animId];
        if (contact) {
          const [reach, height] = contact;
          const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
          impactX = attacker.x + attacker.facing * reach * scale;
          impactY = attacker.y - height * scale;
        } else if (m.anim === 'siberianSplash') {
          // The underside slopes from the trailing knee to the chest on the painted cell.
          const reach = (impactX - attacker.x) * attacker.facing;
          impactY = attacker.y - Math.max(73, 83 + 0.22 * reach);
        } else if (attacker.charId === 'damian' && m.anim === 'forwardAirAttack1H') {
          // Follow the sleeve at close range and cap the spark at the painted knuckles.
          const scale = CHARACTERS.damian.spriteScale / SPRITE_BAKE_SCALE;
          const reach = Math.min(263, Math.abs(impactX - attacker.x) / scale);
          impactX = attacker.x + attacker.facing * reach * scale;
          impactY = attacker.y - (189 + (263 - reach) * 0.14) * scale;
        } else if (attacker.charId === 'damian' && m.anim === 'forwardAttack2H') {
          // Follow the raised leg from the thigh against a crouch to the shin in the air.
          const height = Math.min(240, attacker.y - hurt.top + 26);
          impactX = attacker.x + attacker.facing * (height - 65) * 0.45;
          impactY = attacker.y - height;
        } else if (sweepCell !== undefined) {
          // The painted sleeves sit above standing hurtboxes. Put the flash on the arm.
          impactY = attacker.y - (sweepCell === 4 ? 187 : 181);
        } else if (attacker.charId === 'damian' && attacker.animId === 'special1') {
          // Both driving strides put the outside of the sleeve at the top front of the hitbox.
          impactX = attacker.x + attacker.facing * 93;
          impactY = attacker.y - 144;
        } else if (attacker.charId === 'damian' && m.isCommandGrab) {
          // The command grab checks the torso. Put the catch spark on the reaching hands.
          impactX = attacker.x + attacker.facing * 105;
          impactY = attacker.y - 168;
        } else if (attacker.charId === 'lorena' && attacker.animId === 'special3') {
          // Follow the slope from the thigh to either sneaker without flurry jitter.
          impactY = attacker.y - 90 * CHARACTERS.lorena.spriteScale - 0.15 * Math.abs(impactX - attacker.x);
        } else if (attacker.charId === 'lorena' && attacker.animId === 'attack2H' && defender.y === GROUND_Y) {
          // The painted shin slopes up to the heel. Place only the effect along
          // that line, from (242, 170) to (366, 119) in the 2× contact cell.
          const scale = CHARACTERS.lorena.spriteScale;
          const reach = Math.min(87, Math.abs(impactX - attacker.x) / scale);
          impactX = attacker.x + attacker.facing * reach * scale;
          impactY = attacker.y - (105 + 0.41 * reach) * scale;
        } else if (attacker.charId === 'lorena' && attacker.animId === 'forwardAttack1L') {
          // Keep the flare on the bent elbow (x = 270–298, y = 124 in the 2× cell).
          const scale = CHARACTERS.lorena.spriteScale;
          const reach = Math.abs(impactX - attacker.x) / scale;
          impactX = attacker.x + attacker.facing * Math.max(39, Math.min(53, reach)) * scale;
          impactY = attacker.y - 122 * scale;
        } else if (attacker.charId === 'lorena' && attacker.animId === 'attack1H' && defender.y === GROUND_Y) {
          // Follow the rising forearm from (300, 153) to the knuckles at (374, 142) at 2×.
          const scale = CHARACTERS.lorena.spriteScale;
          const reach = Math.min(91, Math.abs(impactX - attacker.x) / scale);
          impactX = attacker.x + attacker.facing * reach * scale;
          impactY = attacker.y - (99.4 + 0.15 * reach) * scale;
        } else if (attacker.charId === 'lorena' && attacker.animId === 'forwardAttack1H' && defender.y === GROUND_Y) {
          // Both palms meet at y = 150 in the 2× cell, including the outermost fingertip at x = 337.
          impactY = attacker.y - 109 * CHARACTERS.lorena.spriteScale;
        } else if (attacker.charId === 'lorena' && attacker.animId === 'stompKick') {
          // The compressed contact cell holds the sneaker at (203,357) at 2x.
          const offset = 5.5 * CHARACTERS.lorena.spriteScale;
          impactX = attacker.x + attacker.facing * offset;
          impactY = attacker.y - offset;
        } else if (attacker.charId === 'lorena' && attacker.animId === 'forwardAirAttack2H') {
          // Read the attack clock here because the displayed frame advances after collision.
          const meta = animationFor('lorena', attacker.animId);
          const shoe = forwardJumpHeavyKickContact(frameAtTick(meta, attacker.stateFrame));
          const scale = CHARACTERS.lorena.spriteScale;
          impactX = attacker.x + attacker.facing * (shoe.x / SPRITE_BAKE_SCALE - meta.footPivotX) * scale;
          impactY = attacker.y + (shoe.y / SPRITE_BAKE_SCALE - meta.footPivotY) * scale;
        } else if (attacker.charId === 'lorena' && attacker.animId === 'forwardAirAttack2') {
          // Track the laces as the kick settles across the three active drawings.
          const frame = frameAtTick(animationFor('lorena', 'forwardAirAttack2'), attacker.stateFrame, m.animFrameDurations);
          const scale = CHARACTERS.lorena.spriteScale;
          impactX = attacker.x + attacker.facing * 81.5 * scale;
          impactY = attacker.y + (-50 + (frame - 5) * 2.5) * scale;
        } else if (attacker.charId === 'lorena' && attacker.animId === 'airAttack2H') {
          // Collision runs before animation advances. Sample this tick's sneaker center.
          const frame = frameAtTick(animationFor('lorena', 'airAttack2H'), attacker.stateFrame);
          const [x, y] = [[75, -145], [72, -153], [70.5, -155], [65.5, -158.5]][frame - 6];
          const scale = CHARACTERS.lorena.spriteScale;
          impactX = attacker.x + attacker.facing * x * scale;
          impactY = attacker.y + y * scale;
        } else if (attacker.charId === 'lorena' && attacker.animId === 'airAttack2') {
          // The vertical kick's box spans the whole leg. Keep the flare on
          // the raised sneaker, from the laces to the heel at 2x (312-330, 78).
          const scale = CHARACTERS.lorena.spriteScale;
          const reach = Math.abs(impactX - attacker.x) / scale;
          impactX = attacker.x + attacker.facing * Math.max(60, Math.min(69, reach)) * scale;
          impactY = attacker.y - 161 * scale;
        } else if (attacker.charId === 'lorena' && attacker.animId === 'airAttack1') {
          // Keep the spark on the horizontal arm (y = 134, pivot = 368 at 2×).
          impactY = attacker.y - 117 * CHARACTERS.lorena.spriteScale;
        } else if (attacker.charId === 'lorena' && attacker.animId === 'forwardAirAttack1') {
          // Keep the spark on the diagonal fist, centered at (343, 234) in the 2x cell.
          const scale = CHARACTERS.lorena.spriteScale;
          const reach = Math.max(71, Math.min(79, Math.abs(impactX - attacker.x) / scale));
          impactX = attacker.x + attacker.facing * reach * scale;
          impactY = attacker.y + (-67 + 0.8 * (reach - 75.5)) * scale;
        }
        applyStrikeHit(state, attacker, defender, defInput, strikeMove, impactX, impactY, contactY, reaction);
        if (m.bounceVy !== undefined && attacker.y < GROUND_Y) {
          attacker.vy = m.bounceVy;
        }
      }
    }
  }

  // Wait for the last active tick. A late contact must never also draw a miss.
  for (const f of state.fighters) {
    const m = f.currentMove;
    if (f.state !== 'ATTACK' || !m || m.isSpecial || m.isCommandGrab || f.moveHasHit ||
        f.stateFrame !== m.startup + m.active - 1) continue;
    const normal = normalStrike[m.id];
    if (!normal) continue;
    const { x, y } = strikeTip(f, m);
    const kind = normal.kind === 'punch' ? 'punchWake' : 'kickWake';
    const scale = { light: 0.65, medium: 0.9, heavy: 1.15 }[normal.strength];
    spawnEffect(state, kind, x, y, '#E7F8FF', f.facing, scale);
  }

  // 2. Projectiles: update movement, clash, and fighter hits
  for (const p of state.projectiles) {
    p.x += p.vx;
    p.framesLeft -= 1;
  }

  // Projectile vs Projectile clash
  const toRemove = new Set<number>();
  for (let i = 0; i < state.projectiles.length; i++) {
    for (let j = i + 1; j < state.projectiles.length; j++) {
      const a = state.projectiles[i];
      const b = state.projectiles[j];
      if (a.ownerSlot === b.ownerSlot) continue;
      // Two palm thrusts can cross before either projectile is drawn.
      const start = (a.launchX ?? a.x) - (b.launchX ?? b.x);
      const end = a.x - b.x;
      const dx = start * end <= 0 ? 0 : Math.min(Math.abs(start), Math.abs(end));
      if (Math.hypot(dx, a.y - b.y) <= a.radius + b.radius) {
        toRemove.add(a.id);
        toRemove.add(b.id);
        const x = (a.x + b.x) * 0.5;
        // Use travel direction, not array order or positions after a crossed release.
        const left = shotVisual(state, a.vx >= b.vx ? a : b);
        const right = shotVisual(state, a.vx >= b.vx ? b : a);
        spawnHitsparkBurst(state, 'special', x, (a.y + b.y) * 0.5, 1, left.color, false, right.color,
          { kind: 'clash', left, right });
        triggerCombatShake(state, 'clash');
        const disc = left.kind === 'disc' || right.kind === 'disc';
        state.strikeSources[state.audioEvents.length] = { collision: disc ? 'discClash' : 'energyClash', x };
        state.audioEvents.push('projectileClash');
      }
    }
  }

  // Projectile vs Opponent
  for (const p of state.projectiles) {
    if (toRemove.has(p.id)) continue;
    const left = Math.min(p.launchX ?? p.x, p.x);
    const right = Math.max(p.launchX ?? p.x, p.x);
    p.launchX = undefined;
    if (p.framesLeft <= 0 || right < -40 || left > STAGE_WIDTH + 40) {
      toRemove.add(p.id);
      continue;
    }
    const defSlot: 0 | 1 = p.ownerSlot === 0 ? 1 : 0;
    const defender = state.fighters[defSlot];
    const attacker = state.fighters[p.ownerSlot];
    const defInput = inputs[defSlot];

    if (!canStrike(defender)) continue;

    // A close defender may be between Soy's chest and his extended palms.
    const contactX = Math.max(left, Math.min(defender.x, right));
    const pBox = {
      left: contactX - p.radius,
      right: contactX + p.radius,
      top: p.y - p.radius,
      bottom: p.y + p.radius,
    };
    const hurt = getFighterHurtbox(defender);

    if (boxesOverlap(pBox, hurt)) {
      toRemove.add(p.id);
      const pseudoMove: MoveData = {
        id: 'special1',
        name: 'Projectile',
        anim: 'special1',
        startup: 0,
        active: 1,
        recovery: 0,
        damage: p.damage,
        chipDamage: p.chipDamage,
        hitstun: p.hitstun,
        blockstun: p.blockstun,
        hitstop: 6,
        knockbackX: 7.5,
        knockbackY: 0,
        knockdown: false,
        hitLevel: 'mid',
        cancelable: false,
        isSpecial: true,
        hitbox: { x: 0, y: 0, w: 0, h: 0 },
      };
      applyStrikeHit(state, attacker, defender, defInput, pseudoMove, contactX, p.y, overlapCenterY(pBox, hurt), 'hitstun', p);
    }
  }

  if (toRemove.size > 0) {
    state.projectiles = state.projectiles.filter((p) => !toRemove.has(p.id));
  }
}
