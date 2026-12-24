import { SOY_CLOSE_RANGE, soyNormal, soySpecial, soyThrow } from '../soyMoves';
import { CHARACTERS } from '../characters';
import { isDamianSpin } from '../damianSpins';
import { aerialShoulderToss, biteGrab, canAirCatch, canCloseGrab, chestGrab, faceGrab, grounder, suplex } from '../damianThrows';
import { dylanThrow } from '../dylanThrows';
import {
  BufferedMoveIntent,
  CharacterConfig,
  FighterInputBuffer,
  FighterRuntime,
  InputState,
  MoveButton,
  MoveData,
  MoveId,
  SpecialMoveId,
} from '../types';
import {
  JUMP_BUFFER_FRAMES,
  MOTION_WINDOW_FRAMES,
  NORMAL_BUFFER_FRAMES,
  SPECIAL_BUFFER_FRAMES,
} from './constants';
import { hasDirectionalSequence, toRelativeNumpad } from './inputs';

export function createEmptyInputBuffer(): FighterInputBuffer {
  return {
    special: null,
    normal: null,
    jump: null,
  };
}

export function clearInputBuffer(f: FighterRuntime): void {
  f.inputBuffer.special = null;
  f.inputBuffer.normal = null;
  f.inputBuffer.jump = null;
}

export function decayInputBuffer(f: FighterRuntime): void {
  const buf = f.inputBuffer;
  if (buf.special) {
    buf.special.ttl -= 1;
    if (buf.special.ttl <= 0) {
      buf.special = null;
    }
  }
  if (buf.normal) {
    buf.normal.ttl -= 1;
    if (buf.normal.ttl <= 0) {
      buf.normal = null;
    }
  }
  if (buf.jump) {
    buf.jump.ttl -= 1;
    if (buf.jump.ttl <= 0) {
      buf.jump = null;
    }
  }
}

export function resolveNormalMove(
  cfg: CharacterConfig,
  button: MoveButton,
  crouching: boolean,
  airborne: boolean,
  direction = 5
): MoveData {
  if (cfg.id === 'soy' && (airborne || crouching)) return soyNormal(cfg, button, airborne ? 'jump' : 'crouch');
  if (airborne) {
    if ((cfg.id === 'dylan' || cfg.id === 'damian') && (button === 'a1M' || button === 'a1H')) {
      return { ...cfg.moves.airA1, anim: button === 'a1M' ? 'airAttack1M' : 'airAttack1H' };
    }
    if ((cfg.id === 'dylan' || cfg.id === 'damian') && (button === 'a2M' || button === 'a2H')) {
      return { ...cfg.moves.airA2, anim: button === 'a2M' ? 'airAttack2M' : 'airAttack2H' };
    }
    return button.startsWith('a1') ? cfg.moves.airA1 : cfg.moves.airA2;
  }
  if (cfg.id === 'lorena' && crouching && button === 'a2L') {
    return {
      ...cfg.moves.a2L,
      name: 'Crouch Light Kick',
      anim: 'crouchAttack2L',
      startup: 4,
      active: 4,
      recovery: 8,
      damage: 42,
      hitstun: 14,
      blockstun: 11,
      hitstop: 4,
      knockbackX: 4.5,
      knockbackY: 0,
      knockdown: false,
      hitLevel: 'low',
      cancelable: true,
      hitbox: { x: 24, y: -32, w: 50, h: 32 },
    };
  }
  if (cfg.id === 'lorena' && crouching && button === 'a2M') {
    return {
      ...cfg.moves.a2M,
      name: 'Crouch Medium Kick',
      anim: 'crouchAttack2M',
      startup: 6,
      active: 4,
      recovery: 12,
      damage: 68,
      hitstun: 18,
      blockstun: 13,
      hitstop: 6,
      knockbackX: 7.5,
      knockbackY: 0,
      knockdown: false,
      hitLevel: 'low',
      cancelable: true,
      hitbox: { x: 24, y: -34, w: 60, h: 35 },
    };
  }
  // Alternate drawings retain Crouch Poke's collision, damage and cancel tier.
  if ((cfg.id === 'dylan' || cfg.id === 'damian') && crouching && (button === 'a1M' || button === 'a1H')) {
    return { ...cfg.moves.crouchA1, anim: button === 'a1M' ? 'crouchAttack1M' : 'crouchAttack1H' };
  }
  if (cfg.id === 'damian' && crouching && button === 'a2L') {
    return { ...cfg.moves.crouchA2, anim: 'crouchAttack2L' };
  }
  if (cfg.id === 'dylan' && crouching && button === 'a2L') {
    return {
      ...cfg.moves.a2L,
      name: 'Crouch Light Kick',
      anim: 'crouchAttack2L',
      startup: 4,
      active: 4,
      recovery: 8,
      damage: 44,
      hitstun: 14,
      blockstun: 11,
      hitstop: 4,
      knockbackX: 4.5,
      knockbackY: 0,
      knockdown: false,
      hitLevel: 'low',
      cancelable: true,
      hitbox: { x: 22, y: -68, w: 78, h: 36 },
    };
  }
  // Medium and heavy share the same sweep mechanics.
  if ((cfg.id === 'dylan' || cfg.id === 'damian') && crouching && button === 'a2M') {
    return { ...cfg.moves.crouchA2, anim: 'crouchAttack2M' };
  }
  if (crouching) {
    return button.startsWith('a1') ? cfg.moves.crouchA1 : cfg.moves.crouchA2;
  }
  if (cfg.id === 'damian' && direction === 6 && button === 'a1L') {
    // The descending hand reaches waist height on the jab's three active ticks.
    return {
      ...cfg.moves.a1L,
      name: 'Forward Light Punch',
      anim: 'forwardAttack1L',
      hitLevel: 'mid',
      cancelable: false,
      hitbox: { x: 28, y: -119, w: 76, h: 39 },
    };
  }
  if (cfg.id === 'damian' && direction === 6 && button === 'a2L') {
    // The tucked knee catches standing opponents but passes over a crouch.
    return {
      ...cfg.moves.a2L,
      name: 'Forward Light Kick',
      anim: 'forwardAttack2L',
      hitLevel: 'mid',
      cancelable: false,
      hitbox: { x: 6, y: -130, w: 43, h: 50 },
    };
  }
  if (cfg.id === 'damian' && direction === 6 && button === 'a2H') {
    return {
      ...cfg.moves.a2H,
      name: 'Forward Heavy Kick',
      anim: 'forwardAttack2H',
      hitLevel: 'overhead',
      hitbox: { x: 8, y: -208, w: 44, h: 132 },
    };
  }
  return cfg.moves[button];
}

function getMoveTier(id: MoveId): number {
  switch (id) {
    case 'a1L':
    case 'a2L':
    case 'crouchA1':
      return 1;
    case 'a1M':
    case 'a2M':
      return 2;
    case 'a1H':
    case 'a2H':
    case 'crouchA2':
      return 3;
    case 'special1':
    case 'special2':
    case 'special3':
      return 4;
    default:
      return 0;
  }
}

export function canChainCancel(fromMove: MoveData, toMove: MoveData): boolean {
  if (!fromMove.cancelable || fromMove.isSpecial) return false;
  const fromTier = getMoveTier(fromMove.id);
  const toTier = getMoveTier(toMove.id);
  if (fromTier === 0 || toTier === 0) return false;
  return toTier > fromTier;
}

function detectSpecialIdForButton(
  f: FighterRuntime,
  input: InputState,
  button: MoveButton,
  airborne: boolean
): SpecialMoveId | null {
  const cfg = CHARACTERS[f.charId];
  const dir = toRelativeNumpad(input, f.facing);
  const isA1 = button.startsWith('a1');
  const isA2 = button.startsWith('a2');

  if (airborne) {
    return null;
  }

  if (f.charId === 'soy' && isA1 && hasDirectionalSequence(f.inputHistory, [6, 2, 3], MOTION_WINDOW_FRAMES)) return 'special3';

  if (cfg.specialInputType === 'motion') {
    if (cfg.id === 'damian' && isA1 && (dir === 4 || dir === 5) &&
        hasDirectionalSequence(f.inputHistory, [6, 3, 2, 1, 4], 20)) {
      return 'special3';
    }
    if (isA1 && hasDirectionalSequence(f.inputHistory, [2, 3, 6], MOTION_WINDOW_FRAMES)) {
      return 'special1';
    }
    if (cfg.id === 'damian' && isA2 && (dir === 6 || dir === 5) &&
        hasDirectionalSequence(f.inputHistory, [4, 1, 2, 3, 6], 20)) {
      // The half-circle ends in the roll for his spins. Both back directions make it a throw.
      return button === 'a2H' ? 'doubleRussianSuplex' : 'atomicDrop';
    }
    if (cfg.id === 'damian' && isA2) {
      // Don't reuse an old forward roll after a newer Dockside Slam motion.
      const recent = f.inputHistory.slice(-MOTION_WINDOW_FRAMES);
      const lastBack = recent.map(sample => sample.dir).lastIndexOf(4);
      if (hasDirectionalSequence(recent.slice(lastBack + 1), [2, 3, 6], MOTION_WINDOW_FRAMES)) {
        return button === 'a2H' ? 'spinningClothesline' : 'spinningLariat';
      }
    }
    if (
      f.charId === 'lorena' &&
      isA2 &&
      ((f.chargeDownWindow > 0 && (dir === 8 || dir === 7 || dir === 9 || input.up)) ||
        hasDirectionalSequence(f.inputHistory, [2, 3, 6], MOTION_WINDOW_FRAMES))
    ) {
      return 'special3';
    }
    if (
      isA2 &&
      (hasDirectionalSequence(f.inputHistory, [2, 1, 4], MOTION_WINDOW_FRAMES) ||
        (f.charId === 'lorena' && f.kickMashCount >= 4))
    ) {
      return 'special2';
    }
    return null;
  }

  // Charge character (Rude Dylan)
  if (isA1 && f.chargeBackWindow > 0 && (dir === 6 || dir === 3 || dir === 9)) {
    return 'special1';
  }
  if (isA2 && f.chargeDownWindow > 0 && (dir === 8 || dir === 7 || dir === 9 || input.up)) {
    return 'special2';
  }
  return null;
}

function pickHighestPriorityButton(buttons: MoveButton[]): MoveButton {
  const rank = (b: MoveButton): number => {
    if (b.endsWith('H')) return 3;
    if (b.endsWith('M')) return 2;
    return 1;
  };
  let best = buttons[buttons.length - 1];
  for (const btn of buttons) {
    if (rank(btn) > rank(best)) {
      best = btn;
    }
  }
  return best;
}

/**
 * Records fresh button/jump presses and motion completions into the fighter's
 * input buffer. Decays existing buffer lifetimes unless frozen by hitstop.
 */
export function captureInputToBuffer(
  f: FighterRuntime,
  input: InputState,
  pressedButtons: MoveButton[],
  airborne: boolean,
  freezeDecay: boolean
): void {
  if (!freezeDecay) {
    decayInputBuffer(f);
  }

  const buf = f.inputBuffer;

  // Capture jump tap (rising edge of up)
  if (input.up && !f.prevInput.up) {
    const horiz = ((input.right ? 1 : 0) - (input.left ? 1 : 0)) as -1 | 0 | 1;
    buf.jump = {
      horiz,
      ttl: JUMP_BUFFER_FRAMES,
    };
  }

  if (pressedButtons.length > 0) {
    // Check if any newly pressed button completes a special motion/charge
    let matchedSpecial: { id: SpecialMoveId; button: MoveButton } | null = null;
    for (const btn of pressedButtons) {
      const spId = detectSpecialIdForButton(f, input, btn, airborne);
      if (spId) {
        matchedSpecial = { id: spId, button: btn };
        break;
      }
    }

    if (matchedSpecial) {
      let ttl = SPECIAL_BUFFER_FRAMES;
      if (
        f.charId === 'lorena' &&
        matchedSpecial.id === 'special2' &&
        f.kickMashCount >= 4 &&
        !airborne &&
        f.state === 'ATTACK' &&
        f.currentMove &&
        !f.currentMove.isSpecial &&
        (f.currentMove.id.startsWith('a2') || f.currentMove.id === 'crouchA2')
      ) {
        const remaining =
          f.currentMove.startup + f.currentMove.active + f.currentMove.recovery - f.stateFrame + 2;
        ttl = Math.max(ttl, remaining);
      }
      buf.special = {
        kind: 'special',
        moveId: matchedSpecial.id,
        button: matchedSpecial.button,
        crouching: input.down,
        ttl,
      };
    }

    const chosenBtn = pickHighestPriorityButton(pressedButtons);
    const direction = toRelativeNumpad(input, f.facing);
    buf.normal = {
      kind: 'normal',
      moveId: resolveNormalMove(CHARACTERS[f.charId], chosenBtn, input.down, airborne, direction).id,
      direction,
      button: chosenBtn,
      crouching: input.down,
      ttl: NORMAL_BUFFER_FRAMES,
    };
  } else if (buf.normal && !buf.special && buf.normal.ttl >= NORMAL_BUFFER_FRAMES - 2) {
    // Allow 1-2 frame early button presses (e.g. 2 -> 3 + P -> 6) to upgrade to a motion special
    const upgraded = detectSpecialIdForButton(f, input, buf.normal.button, airborne);
    if (upgraded) {
      buf.special = {
        kind: 'special',
        moveId: upgraded,
        button: buf.normal.button,
        crouching: buf.normal.crouching,
        ttl: SPECIAL_BUFFER_FRAMES,
      };
    }
  }
}

function isIntentSpecialLegal(
  _f: FighterRuntime,
  _intent: BufferedMoveIntent,
  airborne: boolean
): boolean {
  return !airborne;
}

export function consumeBufferedSpecial(f: FighterRuntime, airborne: boolean): MoveData | null {
  const sp = f.inputBuffer.special;
  if (!sp || sp.ttl <= 0) return null;
  if (!isIntentSpecialLegal(f, sp, airborne)) return null;

  const cfg = CHARACTERS[f.charId];
  if (cfg.specialInputType === 'charge') {
    if (sp.moveId === 'special1') f.chargeBackWindow = 0;
    if (sp.moveId === 'special2') f.chargeDownWindow = 0;
  }

  const move = cfg.moves[sp.moveId];
  if (!move) return null;
  if (f.charId === 'soy') return soySpecial(move, sp.button);
  if (f.charId === 'lorena' && sp.moveId === 'special1') {
    const tier = sp.button === 'a1L' ? 0 : sp.button === 'a1M' ? 1 : 2;
    return {
      ...move,
      projectile: {
        ...move.projectile!,
        speed: [5.4, 7.2, 9.2][tier],
        lifetime: [58, 76, 96][tier],
      },
    };
  }
  if (f.charId === 'lorena' && sp.moveId === 'special2') {
    if (sp.button === 'a2L') {
      return {
        ...move,
        startup: 5,
        active: 28,
        recovery: 14,
        damage: 26,
        chipDamage: 4,
        maxHits: 4,
        hitInterval: 7,
        animTicksPerFrame: 3,
      };
    }
    if (sp.button === 'a2H') {
      return {
        ...move,
        startup: 6,
        active: 30,
        recovery: 16,
        damage: 22,
        chipDamage: 4,
        maxHits: 6,
        hitInterval: 5,
        animTicksPerFrame: 1.5,
      };
    }
  }
  if (f.charId === 'lorena' && sp.moveId === 'special3') {
    f.chargeDownWindow = 0;
    if (sp.button === 'a2L') {
      return {
        ...move,
        startup: 12,
        active: 24,
        recovery: 13,
        damage: 30,
        maxHits: 3,
        hitInterval: 8,
        velocityX: 3.8,
      };
    }
    if (sp.button === 'a2H') {
      return {
        ...move,
        startup: 16,
        active: 40,
        recovery: 17,
        damage: 26,
        maxHits: 5,
        hitInterval: 7,
        velocityX: 5.2,
      };
    }
  }
  return move;
}

function resolveLorenaCommandNormal(
  f: FighterRuntime,
  button: MoveButton,
  input: InputState,
  crouching: boolean,
  airborne: boolean
): MoveData | null {
  if (f.charId !== 'lorena') {
    return null;
  }
  const cfg = CHARACTERS.lorena;
  if (airborne) {
    const movingForward = f.vx * f.facing > 0.1;
    if (button.startsWith('a1') && movingForward) {
      return {
        ...cfg.moves.airA1,
        name: 'Forward Jump Punch',
        anim: 'forwardAirAttack1',
        hitLevel: 'overhead',
        hitbox: { x: 22, y: -108, w: 64, h: 52 },
      };
    }
    if (button === 'a2M' && crouching) {
      return {
        ...cfg.moves.airA2,
        name: 'Stomp Kick',
        anim: 'stompKick',
        startup: 5,
        active: 11,
        recovery: 8,
        damage: 56,
        hitstun: 16,
        blockstun: 12,
        hitstop: 6,
        knockbackX: 4.5,
        hitLevel: 'overhead',
        bounceVy: -10.8,
        hitbox: { x: -26, y: -76, w: 54, h: 82 },
      };
    }
    if (button.startsWith('a2')) {
      if (movingForward) {
        if (button === 'a2H') {
          return {
            ...cfg.moves.airA2,
            name: 'Forward Jump Heavy Kick',
            anim: 'forwardAirAttack2H',
            startup: 6,
            active: 12,
            recovery: 8,
            damage: 96,
            hitstun: 22,
            blockstun: 15,
            hitstop: 8,
            knockbackX: 8.5,
            hitLevel: 'overhead',
            hitbox: { x: 10, y: -188, w: 68, h: 112 },
          };
        }
        return {
          ...cfg.moves.airA2,
          name: 'Forward Jump Kick',
          anim: 'forwardAirAttack2',
          startup: 5,
          active: 12,
          recovery: 10,
          damage: 78,
          hitstun: 19,
          blockstun: 14,
          hitstop: 7,
          knockbackX: 7.5,
          hitLevel: 'overhead',
          hitbox: { x: 14, y: -96, w: 84, h: 68 },
        };
      }
      if (button === 'a2H') {
        return {
          ...cfg.moves.airA2,
          name: 'Jump Heavy Kick',
          anim: 'airAttack2H',
          startup: 6,
          active: 10,
          recovery: 12,
          damage: 98,
          hitstun: 22,
          blockstun: 15,
          hitstop: 8,
          knockbackX: 9,
          hitLevel: 'overhead',
          hitbox: { x: 14, y: -184, w: 78, h: 112 },
        };
      }
    }
    return null;
  }
  if (crouching || toRelativeNumpad(input, f.facing) !== 6) {
    return null;
  }
  if (button === 'a1L') {
    return {
      ...cfg.moves.a1L,
      name: 'Forward Elbow',
      anim: 'forwardAttack1L',
      hitLevel: 'mid',
      hitbox: { x: 14, y: -138, w: 42, h: 36 },
    };
  }
  if (button === 'a1H') {
    return {
      ...cfg.moves.a1H,
      name: 'Double Palm',
      anim: 'forwardAttack1H',
      hitLevel: 'mid',
      hitbox: { x: 22, y: -138, w: 54, h: 38 },
    };
  }
  if (button === 'a2M') {
    return {
      ...cfg.moves.a2M,
      name: 'Flip Kick',
      anim: 'forwardAttack2M',
      startup: 12,
      active: 6,
      recovery: 12,
      damage: 80,
      hitstun: 20,
      blockstun: 14,
      hitLevel: 'overhead',
      velocityX: 3.2,
      // Both contact drawings put the extended ankle and heel in the same band.
      hitbox: { x: 53, y: -86, w: 31, h: 13 },
    };
  }
  if (button === 'a2H') {
    return {
      ...cfg.moves.a2H,
      name: 'Neck Breaker Kick',
      anim: 'forwardAttack2H',
      startup: 13,
      active: 6,
      recovery: 16,
      damage: 112,
      hitstun: 26,
      blockstun: 17,
      hitstop: 9,
      knockbackX: 10,
      knockbackY: -6,
      knockdown: true,
      hitLevel: 'mid',
      cancelable: false,
      velocityX: 4.0,
      hitbox: { x: 10, y: -192, w: 96, h: 108 },
    };
  }
  return null;
}

const dylanForwardJumpAnimations = {
  a1L: 'forwardAirAttack1',
  a1M: 'forwardAirAttack1M',
  a1H: 'forwardAirAttack1H',
  a2L: 'forwardAirAttack2',
  a2M: 'forwardAirAttack2M',
  a2H: 'forwardAirAttack2H',
} as const;

function resolveDylanCommandNormal(
  f: FighterRuntime,
  button: MoveButton,
  input: InputState,
  crouching: boolean,
  airborne: boolean
): MoveData | null {
  if (f.charId !== 'dylan') return null;
  if (airborne) {
    // Use the jump's actual travel even after the player releases forward.
    if (f.vx * f.facing <= 0.1) return null;
    const moves = CHARACTERS.dylan.moves;
    return { ...(button.startsWith('a1') ? moves.airA1 : moves.airA2), anim: dylanForwardJumpAnimations[button] };
  }
  if (crouching || toRelativeNumpad(input, f.facing) !== 6) {
    return null;
  }
  if (button === 'a2H') {
    const cfg = CHARACTERS.dylan;
    return {
      ...cfg.moves.a2H,
      name: 'Reverse Spin Kick',
      anim: 'forwardAttack2H',
      startup: 14,
      active: 5,
      recovery: 18,
      damage: 112,
      chipDamage: 0,
      hitstun: 24,
      blockstun: 16,
      hitstop: 9,
      knockbackX: 9.5,
      knockbackY: 0,
      knockdown: false,
      hitLevel: 'mid',
      cancelable: false,
      velocityX: 2.8,
      hitbox: { x: 20, y: -150, w: 102, h: 74 },
    };
  }
  return null;
}

export function consumeBufferedNormal(
  f: FighterRuntime,
  input: InputState,
  airborne: boolean,
  opponent?: FighterRuntime
): MoveData | null {
  const norm = f.inputBuffer.normal;
  if (!norm || norm.ttl <= 0) return null;

  const cfg = CHARACTERS[f.charId];
  const crouching = norm.crouching || input.down;
  if (f.charId === 'damian' && !airborne && !crouching &&
      (f.state === 'IDLE' || f.state === 'WALK_FWD' || f.state === 'WALK_BACK') &&
      opponent && canCloseGrab(f, opponent)) {
    if (norm.button === 'a1H' && norm.direction === 6) return biteGrab;
    if (norm.button === 'a1H' && norm.direction === 4) return suplex;
    if (norm.button === 'a1M' && norm.direction === 6) return faceGrab;
    if (norm.button === 'a1M' && norm.direction === 4) return chestGrab;
    if (norm.button === 'a2M' && norm.direction === 6) return grounder;
  }
  if (f.charId === 'damian' && airborne && f.vy > 0 && norm.button === 'a2H' && norm.crouching) {
    return {
      ...cfg.moves.airA2,
      name: 'Knee Drop',
      anim: 'kneeDrop',
      startup: 3,
      active: 11,
      recovery: 0,
      hitbox: { x: 16, y: -53, w: 37, h: 42 },
    };
  }
  if (f.charId === 'damian' && airborne && norm.button === 'a1M' && norm.crouching) {
    return {
      ...cfg.moves.airA1,
      name: 'Jump Headbutt',
      anim: 'jumpHeadbutt',
      startup: 3,
      active: 5,
      recovery: 4,
      hitbox: { x: 38, y: -190, w: 29, h: 36 },
    };
  }
  if (f.charId === 'damian' && airborne && norm.button === 'a1H' && norm.crouching) {
    // The chest and trailing legs share one hit, even when the jump changes sides.
    return {
      ...cfg.moves.airA1,
      name: 'Siberian Splash',
      anim: 'siberianSplash',
      active: 17,
      recovery: 0,
      hitbox: { x: -78, y: -126, w: 182, h: 64 },
    };
  }
  if (f.charId === 'damian' && airborne && !crouching && norm.button === 'a1M' && norm.direction === 6 &&
      opponent && canAirCatch(f, opponent)) return aerialShoulderToss;
  // Damian's velocity and facing are fixed at takeoff, even after releasing forward.
  if (f.charId === 'damian' && airborne && f.vx * f.facing > 0 && norm.button === 'a1H') {
    return {
      ...cfg.moves.airA1,
      name: 'Forward Jumping Heavy Punch',
      anim: 'forwardAirAttack1H',
      hitbox: { x: 36, y: -128, w: 112, h: 46 },
    };
  }
  if (f.charId === 'soy') {
    if (airborne) return soyNormal(cfg, norm.button, Math.abs(f.vx) < 0.1 ? 'neutral' : 'jump');
    if (!crouching && (f.opponentDistance ?? Infinity) < SOY_CLOSE_RANGE && f.opponentGrounded) {
      if ((input.left || input.right) && ['a1M', 'a1H'].includes(norm.button)) return soyThrow(cfg, norm.button, toRelativeNumpad(input, f.facing) === 4);
      return soyNormal(cfg, norm.button, 'close');
    }
  }
  if (f.charId === 'dylan' && (f.opponentDistance ?? Infinity) < 85 && input.left !== input.right &&
      (norm.button === 'a1M' || norm.button === 'a1H')) {
    if (airborne ? f.opponentInAirGrabRange : !crouching && f.opponentGrounded) {
      return dylanThrow(norm.button, airborne);
    }
  }
  if (f.charId === 'lorena' && (f.opponentDistance ?? Infinity) < 85 && (input.left || input.right)) {
    const backward = toRelativeNumpad(input, f.facing) === 4;
    if (
      !airborne &&
      !crouching &&
      f.opponentGrounded &&
      (norm.button === 'a1M' || (norm.button === 'a1H' && backward))
    ) {
      return {
        ...cfg.moves[norm.button],
        name: 'Body Toss',
        anim: 'shoulderThrow',
        startup: 2,
        active: 2,
        recovery: 24,
        damage: 115,
        chipDamage: 0,
        hitstun: 26,
        blockstun: 0,
        hitstop: 8,
        knockbackX: backward ? -10 : 10,
        knockbackY: -9.5,
        knockdown: true,
        hitLevel: 'mid',
        isCommandGrab: true,
        cancelable: false,
        hitbox: { x: 0, y: -135, w: 56, h: 120 },
      };
    }
    if (airborne && !f.opponentGrounded && (norm.button === 'a1M' || norm.button === 'a1H')) {
      return {
        ...cfg.moves.airA1,
        name: 'Air Body Toss',
        anim: 'airBodyToss',
        startup: 2,
        active: 4,
        recovery: 22,
        damage: 120,
        chipDamage: 0,
        hitstun: 26,
        blockstun: 0,
        hitstop: 8,
        knockbackX: backward ? -10.5 : 10.5,
        knockbackY: -6.5,
        knockdown: true,
        hitLevel: 'mid',
        isCommandGrab: true,
        isAirGrab: true,
        cancelable: false,
        hitbox: { x: -16, y: -145, w: 92, h: 140 },
      };
    }
  }
  const lorenaCmd = resolveLorenaCommandNormal(f, norm.button, input, crouching, airborne);
  if (lorenaCmd) return lorenaCmd;
  const dylanCmd = resolveDylanCommandNormal(f, norm.button, input, crouching, airborne);
  if (dylanCmd) return dylanCmd;
  return resolveNormalMove(cfg, norm.button, crouching, airborne, norm.direction);
}

export function consumeBufferedCancelMove(
  f: FighterRuntime,
  currentMove: MoveData,
  input: InputState,
  airborne: boolean
): MoveData | null {
  if (!currentMove.cancelable || !f.moveHasHit || f.stateFrame < currentMove.startup) {
    return null;
  }

  // The half-circle throws and spins require a return to neutral. Keep Barge and Dockside cancels.
  const buffered = f.inputBuffer.special?.moveId;
  if (f.charId === 'damian' && (buffered === 'special3' || buffered === 'atomicDrop' ||
      buffered === 'doubleRussianSuplex' || isDamianSpin(buffered))) return null;
  const sp = consumeBufferedSpecial(f, airborne);
  if (sp) return sp;

  if (!airborne && f.inputBuffer.normal && f.inputBuffer.normal.ttl > 0) {
    const cfg = CHARACTERS[f.charId];
    const crouching = f.inputBuffer.normal.crouching || input.down;
    const closeSoy =
      f.charId === 'soy' &&
      !crouching &&
      (f.opponentDistance ?? Infinity) < SOY_CLOSE_RANGE &&
      f.opponentGrounded;
    const candidate = closeSoy
      ? soyNormal(cfg, f.inputBuffer.normal.button, 'close')
      : resolveLorenaCommandNormal(f, f.inputBuffer.normal.button, input, crouching, false) ??
        resolveDylanCommandNormal(f, f.inputBuffer.normal.button, input, crouching, false) ??
        resolveNormalMove(cfg, f.inputBuffer.normal.button, crouching, false, f.inputBuffer.normal.direction);
    // The advancing overhead must start from neutral. The low sweep still chains.
    if (cfg.id === 'damian' && candidate.anim === 'forwardAttack2H') return null;
    if (canChainCancel(currentMove, candidate)) {
      return candidate;
    }
  }

  return null;
}

export function consumeBufferedJump(f: FighterRuntime): -1 | 0 | 1 | null {
  const jmp = f.inputBuffer.jump;
  if (!jmp || jmp.ttl <= 0) return null;
  f.inputBuffer.jump = null;
  return jmp.horiz;
}
