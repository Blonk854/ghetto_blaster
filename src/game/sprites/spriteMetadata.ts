import { AnimationId, CharacterId, MoveButton } from '../types';
import { dylanThrowHolds } from '../dylanThrows';

export interface SpriteAnimationMeta {
  id: AnimationId;
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  /** Number of 60Hz ticks per frame */
  frameDuration: number;
  /** Optional per-drawing timing for animation with uneven holds. */
  frameDurations?: readonly number[];
  /** First source cell when several clips share a sheet. */
  sheetOffset?: number;
  loop: boolean;
  /** X coordinate inside frame cell representing character center */
  footPivotX: number;
  /** Y coordinate inside frame cell representing ground contact plane */
  footPivotY: number;
}

export const SPRITE_FRAME_W = 192;
export const SPRITE_FRAME_H = 200;
export const SPRITE_FOOT_X = 96;
export const SPRITE_FOOT_Y = 184;
export const SPRITE_BAKE_SCALE = 2;

export function frameTicks(meta: SpriteAnimationMeta, frame: number): number {
  return meta.frameDurations?.[frame] ?? meta.frameDuration;
}

function anim(
  id: AnimationId,
  frameCount: number,
  frameDuration: number,
  loop: boolean
): SpriteAnimationMeta {
  return {
    id,
    frameWidth: SPRITE_FRAME_W,
    frameHeight: SPRITE_FRAME_H,
    frameCount,
    frameDuration,
    loop,
    footPivotX: SPRITE_FOOT_X,
    footPivotY: SPRITE_FOOT_Y,
  };
}

const karateAnimations = Object.fromEntries(
  ['close', 'crouch', 'jump', 'neutral'].flatMap(context =>
    (['a1L', 'a1M', 'a1H', 'a2L', 'a2M', 'a2H'] as MoveButton[]).map(button => {
      const id = `ryu_${context}_${button}` as AnimationId;
      return [id, anim(id, 5, 4, false)];
    }))
) as Record<`ryu_${string}`, SpriteAnimationMeta>;
export const SPRITE_ANIMATIONS = {
  ...karateAnimations,
  special3: anim('special3', 6, 4, false),
  spinningLariat: anim('spinningLariat', 1, 4, false),
  spinningClothesline: anim('spinningClothesline', 1, 4, false),
  biteGrab: anim('biteGrab', 1, 4, false),
  suplex: anim('suplex', 1, 4, false),
  faceGrab: anim('faceGrab', 1, 4, false),
  chestGrab: anim('chestGrab', 1, 4, false),
  atomicDrop: anim('atomicDrop', 1, 4, false),
  grounder: anim('grounder', 1, 4, false),
  aerialShoulderToss: anim('aerialShoulderToss', 1, 4, false),
  doubleRussianSuplex: anim('doubleRussianSuplex', 1, 4, false),
  shoulderThrow: anim('shoulderThrow', 5, 5, false),
  airBodyToss: anim('airBodyToss', 4, 5, false),
  hipThrow: anim('hipThrow', 5, 5, false),
  idle: anim('idle', 6, 7, true),
  turnaround: anim('turnaround', 1, 3, false),
  walkForward: anim('walkForward', 6, 6, true),
  walkBackward: anim('walkBackward', 6, 6, true),
  crouchDown: anim('crouchDown', 2, 3, false),
  crouchIdle: anim('crouchIdle', 4, 9, true),
  crouchUp: anim('crouchUp', 2, 3, false),
  neutralJump: anim('neutralJump', 2, 10, false),
  forwardJump: anim('forwardJump', 6, 7, false),
  backwardJump: anim('backwardJump', 6, 7, false),
  jumpAscent: anim('jumpAscent', 2, 6, true),
  jumpApex: anim('jumpApex', 2, 6, true),
  jumpDescent: anim('jumpDescent', 2, 6, true),
  jumpLand: anim('jumpLand', 2, 3, false),
  backwardJumpLand: anim('backwardJumpLand', 4, 1, false),
  wallJump: anim('wallJump', 3, 4, false),
  attack1L: anim('attack1L', 4, 3, false),
  forwardAttack1L: anim('forwardAttack1L', 3, 3, false),
  attack1M: anim('attack1M', 5, 4, false),
  attack1H: anim('attack1H', 6, 4, false),
  forwardAttack1H: anim('forwardAttack1H', 3, 4, false),
  attack2L: anim('attack2L', 4, 3, false),
  forwardAttack2L: anim('forwardAttack2L', 1, 4, false),
  attack2M: anim('attack2M', 5, 4, false),
  forwardAttack2M: anim('forwardAttack2M', 5, 4, false),
  attack2H: anim('attack2H', 6, 5, false),
  forwardAttack2H: anim('forwardAttack2H', 6, 4, false),
  crouchAttack1: anim('crouchAttack1', 4, 3, false),
  crouchAttack1M: anim('crouchAttack1M', 3, 3, false),
  crouchAttack1H: anim('crouchAttack1H', 5, 3, false),
  crouchAttack2L: anim('crouchAttack2L', 3, 4, false),
  crouchAttack2M: anim('crouchAttack2M', 3, 4, false),
  crouchAttack2: anim('crouchAttack2', 5, 4, false),
  airAttack1: anim('airAttack1', 4, 4, false),
  airAttack1M: anim('airAttack1M', 4, 4, false),
  airAttack1H: anim('airAttack1H', 6, 4, false),
  forwardAirAttack1: anim('forwardAirAttack1', 3, 4, false),
  forwardAirAttack1M: anim('forwardAirAttack1M', 5, 4, false),
  forwardAirAttack1H: anim('forwardAirAttack1H', 6, 4, false),
  siberianSplash: anim('siberianSplash', 1, 4, false),
  jumpHeadbutt: anim('jumpHeadbutt', 1, 4, false),
  kneeDrop: anim('kneeDrop', 1, 4, false),
  airAttack2: anim('airAttack2', 4, 4, false),
  airAttack2M: anim('airAttack2M', 5, 4, false),
  airAttack2H: anim('airAttack2H', 6, 4, false),
  forwardAirAttack2: anim('forwardAirAttack2', 3, 4, false),
  forwardAirAttack2M: anim('forwardAirAttack2M', 5, 4, false),
  forwardAirAttack2H: anim('forwardAirAttack2H', 6, 4, false),
  stompKick: anim('stompKick', 3, 4, false),
  special1: anim('special1', 6, 4, false),
  special2: anim('special2', 6, 4, false),
  blockStand: anim('blockStand', 2, 6, false),
  blockCrouch: anim('blockCrouch', 2, 6, false),
  hitstun: anim('hitstun', 3, 5, false),
  closeAbdomenHit: anim('closeAbdomenHit', 4, 4, false),
  closeHeadHit: anim('closeHeadHit', 3, 4, false),
  crouchingHit: anim('crouchingHit', 2, 4, false),
  knockdown: anim('knockdown', 4, 6, false),
  knockout: anim('knockout', 5, 6, false),
  wakeup: anim('wakeup', 3, 5, false),
  intro: anim('intro', 6, 8, false),
  victory: anim('victory', 8, 6, false),
  victory2: anim('victory2', 2, 12, false),
  victoryIntro: anim('victoryIntro', 6, 6, false),
  victoryAction: anim('victoryAction', 6, 6, false),
  victoryHold: anim('victoryHold', 6, 9, true),
  defeat: anim('defeat', 2, 12, false),
} as Record<AnimationId, SpriteAnimationMeta>;

// Extra headroom for the rise and room at the front for the extended fist.
const straightCell = { frameCount: 5, frameWidth: 208, frameHeight: 208, footPivotY: 192 };
const standingKickCell = { frameCount: 5, frameHeight: 216, footPivotY: 200 };
// Pad behind the leaning shoulder without moving the guard in world space.
const lightMediumKickCell = { ...standingKickCell, frameWidth: 208, footPivotX: 112 };
export const SOY_JUMPING_PUNCH_IDS = [
  'ryu_jump_a1L', 'ryu_jump_a1M', 'ryu_jump_a1H',
  'ryu_neutral_a1L', 'ryu_neutral_a1M', 'ryu_neutral_a1H',
] as const;
// 330, 70, 80, 80 and 2000 ms in the supplied victory GIF, rounded to 60 Hz.
const soyVictoryTicks = [20, 4, 5, 5, 120];
function soyVictoryClip(id: AnimationId, start: number, end: number): SpriteAnimationMeta {
  const ticks = soyVictoryTicks.slice(start, end);
  return {
    ...anim(id, ticks.length, ticks[0], id === 'victoryHold'),
    frameHeight: 272, footPivotY: 256, sheetOffset: start, frameDurations: ticks,
  };
}

// The upright World Warrior drawing serves both the standing turn and time over.
const soyTurnCell = { frameCount: 1, frameHeight: 224, footPivotY: 208 };
const soyStances: Partial<Record<AnimationId, SpriteAnimationMeta>> = {
  // Plant the step on the FIGHT cue at tick 58. Finish on idle cell zero.
  intro: {
    ...anim('intro', 6, 14, false), frameHeight: 224, footPivotY: 208,
    frameDurations: [14, 8, 26, 10, 9, 29],
  },
  // A traveling air normal can finish near the apex. Hold the tuck there,
  // then open into the same guard that ends the forward flip.
  jumpAscent: anim('jumpAscent', 1, 4, false),
  jumpApex: anim('jumpApex', 1, 4, false),
  jumpDescent: anim('jumpDescent', 3, 4, false),
  turnaround: { ...SPRITE_ANIMATIONS.turnaround, ...soyTurnCell },
  defeat: { ...SPRITE_ANIMATIONS.defeat, ...soyTurnCell },
  victory: soyVictoryClip('victory', 0, 5),
  victoryIntro: soyVictoryClip('victoryIntro', 0, 2),
  victoryAction: soyVictoryClip('victoryAction', 2, 4),
  victoryHold: soyVictoryClip('victoryHold', 4, 5),
  shoulderThrow: { ...SPRITE_ANIMATIONS.shoulderThrow, frameCount: 9, frameDuration: 3,
    frameHeight: 216, footPivotY: 200 },
  hipThrow: { ...SPRITE_ANIMATIONS.hipThrow, frameCount: 9, frameDuration: 3,
    frameWidth: 304, footPivotX: 152, frameHeight: 216, footPivotY: 200 },
  special1: { ...SPRITE_ANIMATIONS.special1, frameCount: 3, frameDuration: 6, frameWidth: 224 },
  special3: { ...SPRITE_ANIMATIONS.special3, frameCount: 12, frameDuration: 5,
    frameHeight: 272, footPivotY: 256 },
  special2: { ...SPRITE_ANIMATIONS.special2, frameCount: 11, frameDuration: 2,
    frameWidth: 256, frameHeight: 224, footPivotX: 128, footPivotY: 208 },
  ryu_jump_a2L: { ...SPRITE_ANIMATIONS.ryu_jump_a2L, frameCount: 1 },
  ryu_jump_a2M: { ...SPRITE_ANIMATIONS.ryu_jump_a2M, frameCount: 3, frameWidth: 224 },
  ryu_jump_a2H: { ...SPRITE_ANIMATIONS.ryu_jump_a2H, frameCount: 3, frameWidth: 224 },
  ...Object.fromEntries(SOY_JUMPING_PUNCH_IDS.map(id => [id, { ...SPRITE_ANIMATIONS[id], frameCount: 3 }])),
  idle: { ...SPRITE_ANIMATIONS.idle, frameCount: 4 },
  hitstun: anim('hitstun', 2, 9, true),
  knockdown: { ...anim('knockdown', 6, 4, false), frameWidth: 240, footPivotX: 120 },
  wakeup: { ...anim('wakeup', 8, 2, false), frameHeight: 240, footPivotY: 224 },
  attack1L: { ...SPRITE_ANIMATIONS.attack1L, frameCount: 3 },
  ryu_close_a1L: { ...SPRITE_ANIMATIONS.ryu_close_a1L, frameCount: 3, frameHeight: 216, footPivotY: 200 },
  ryu_close_a1M: {
    ...SPRITE_ANIMATIONS.ryu_close_a1M, frameCount: 9, frameHeight: 240, footPivotY: 224,
    // Four wind-up drawings, the rising strike, then four drawings back to guard.
    frameDurations: [2, 1, 2, 1, 4, 5, 2, 3, 2],
  },
  attack1M: { ...SPRITE_ANIMATIONS.attack1M, ...straightCell },
  attack1H: { ...SPRITE_ANIMATIONS.attack1H, ...straightCell },
  ryu_close_a1H: { ...SPRITE_ANIMATIONS.ryu_close_a1H, frameHeight: 244, footPivotY: 228 },
  attack2L: { ...SPRITE_ANIMATIONS.attack2L, ...lightMediumKickCell },
  attack2M: { ...SPRITE_ANIMATIONS.attack2M, ...lightMediumKickCell },
  attack2H: { ...SPRITE_ANIMATIONS.attack2H, ...standingKickCell, frameWidth: 216 },
  ryu_close_a2L: { ...SPRITE_ANIMATIONS.ryu_close_a2L, frameWidth: 240, frameHeight: 216, footPivotY: 200 },
  ryu_close_a2M: {
    ...SPRITE_ANIMATIONS.ryu_close_a2M, frameCount: 9, frameWidth: 240, frameHeight: 232, footPivotY: 216,
    // Drive the knee on the fourth drawing, then lift the hand as the knee settles.
    frameDurations: [2, 2, 2, 4, 2, 2, 3, 3, 2],
  },
  ryu_close_a2H: { ...SPRITE_ANIMATIONS.ryu_close_a2H, frameCount: 8, frameWidth: 280, frameHeight: 256, footPivotY: 240 },
  crouchIdle: { ...SPRITE_ANIMATIONS.crouchIdle, frameCount: 1 },
  ryu_crouch_a1L: { ...SPRITE_ANIMATIONS.ryu_crouch_a1L, frameCount: 3, frameWidth: 232 },
  ryu_crouch_a1M: { ...SPRITE_ANIMATIONS.ryu_crouch_a1M, frameCount: 3, frameWidth: 232 },
  ryu_crouch_a1H: { ...SPRITE_ANIMATIONS.ryu_crouch_a1H, frameCount: 4, frameHeight: 244, footPivotY: 228 },
  ryu_crouch_a2L: { ...SPRITE_ANIMATIONS.ryu_crouch_a2L, frameCount: 3, frameWidth: 208 },
  ryu_crouch_a2M: { ...SPRITE_ANIMATIONS.ryu_crouch_a2M, frameCount: 3, frameWidth: 260 },
  ryu_crouch_a2H: { ...SPRITE_ANIMATIONS.ryu_crouch_a2H, frameWidth: 232 },
  blockStand: { ...SPRITE_ANIMATIONS.blockStand, frameCount: 1 },
  blockCrouch: { ...SPRITE_ANIMATIONS.blockCrouch, frameCount: 1 },
  walkForward: { ...SPRITE_ANIMATIONS.walkForward, frameCount: 5 },
  walkBackward: { ...SPRITE_ANIMATIONS.walkBackward, frameCount: 5 },
};

const lorenaKickCell = { frameCount: 5, frameWidth: 224, frameHeight: 216, footPivotY: 200 };
// Three ticks to push off, full inversion on ticks 22–24, then open into guard.
const lorenaFlipTicks = [1, 1, 1, 2, 3, 2, 2, 2, 2, 2, 3, 3, 3, 2, 2, 2, 2, 2, 2, 3, 3];
export const LORENA_FLIP_DIVE = 5;
export const LORENA_FLIP_GUARD = 18;
// Four poses at the wall, then four in flight before the shared dive.
const lorenaWallTicks = [2, 2, 1, 1, 2, 1, 2, 2];
// The results replay splits the same two jumps at the first landing (tick 36).
const lorenaFirstJump = [6, 6, 3, 4, 7, 4, 2, 4];
const lorenaSecondJump = [4, 2, 4, 7, 4, 2, 4, 4, 3, 2];
function lorenaVictoryClip(id: AnimationId, ticks: number[], sheetOffset = 0): SpriteAnimationMeta {
  return {
    ...anim(id, ticks.length, ticks[0], false),
    frameHeight: 272, footPivotY: 256, sheetOffset, frameDurations: ticks,
  };
}

const lorenaStances: Partial<Record<AnimationId, SpriteAnimationMeta>> = {
  // Five four-pose bounces. Only the last descent includes a blink.
  idle: { ...SPRITE_ANIMATIONS.idle, frameCount: 20 },
  // Eight keys with three in-betweens each keep the supporting shoe planted at 60 Hz.
  walkForward: { ...SPRITE_ANIMATIONS.walkForward, frameCount: 32, frameDuration: 1 },
  walkBackward: { ...SPRITE_ANIMATIONS.walkBackward, frameCount: 32, frameDuration: 1 },
  crouchDown: anim('crouchDown', 6, 1, false),
  crouchIdle: anim('crouchIdle', 12, 6, true),
  crouchUp: anim('crouchUp', 6, 1, false),
  neutralJump: {
    ...SPRITE_ANIMATIONS.neutralJump, frameCount: 12,
    // Dip and push off, lift the knees, tuck, then open for touchdown.
    frameDurations: [1, 1, 1, 2, 5, 3, 2, 3, 10, 5, 6, 6],
  },
  forwardJump: { ...anim('forwardJump', lorenaFlipTicks.length, 2, false), frameDurations: lorenaFlipTicks },
  backwardJump: { ...anim('backwardJump', lorenaFlipTicks.length, 2, false), frameDurations: lorenaFlipTicks },
  jumpLand: anim('jumpLand', 5, 1, false),
  backwardJumpLand: { ...SPRITE_ANIMATIONS.backwardJumpLand, frameDurations: [1, 2, 1, 1] },
  wallJump: { ...anim('wallJump', lorenaWallTicks.length, 2, false), frameDurations: lorenaWallTicks },
  attack1L: { ...SPRITE_ANIMATIONS.attack1L, frameCount: 5, frameDurations: [2, 2, 3, 4, 3] },
  forwardAttack1L: { ...anim('forwardAttack1L', 7, 2, false), frameDurations: [2, 2, 3, 2, 2, 2, 1] },
  attack1M: {
    ...anim('attack1M', 13, 2, false), frameWidth: 224,
    // Step into the lunge, hold the original palm for all four active ticks, then recover.
    frameDurations: [1, 2, 2, 1, 4, 1, 2, 1, 2, 2, 1, 1, 2],
  },
  attack1H: {
    ...anim('attack1H', 14, 2, false), frameWidth: 224,
    // Coil and turn for ten ticks, strike for five, then unwind into guard.
    frameDurations: [2, 2, 3, 1, 1, 1, 5, 2, 3, 2, 3, 3, 2, 3],
  },
  forwardAttack1H: {
    ...anim('forwardAttack1H', 14, 2, false),
    // Load the rear leg, drive both palms out on ticks 11–15, then step back into guard.
    frameDurations: [2, 2, 1, 3, 1, 1, 5, 2, 3, 2, 2, 3, 3, 3],
  },
  attack2L: {
    ...SPRITE_ANIMATIONS.attack2L, ...lorenaKickCell, frameCount: 11,
    // Transfer weight and lift, snap on ticks 5-8, then lower the knee into guard.
    frameDurations: [1, 1, 1, 1, 4, 2, 2, 1, 1, 1, 1],
  },
  attack2M: {
    ...SPRITE_ANIMATIONS.attack2M, ...lorenaKickCell, frameCount: 13,
    // Turn out through the chamber, extend on ticks 8-11, then unwind to guard.
    frameDurations: [1, 1, 2, 2, 1, 4, 2, 3, 2, 2, 2, 1, 1],
  },
  forwardAttack2M: {
    ...SPRITE_ANIMATIONS.forwardAttack2M, ...lorenaKickCell, frameCount: 19,
    // Step and chamber, strike on ticks 13-18, roll through the flip and land on tick 27.
    frameDurations: [2, 2, 2, 3, 3, 3, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  attack2H: {
    ...SPRITE_ANIMATIONS.attack2H, ...lorenaKickCell, frameCount: 16,
    // Turn and chamber, hold the heel on ticks 12–16, then fold the knee and step down.
    frameDurations: [1, 2, 2, 2, 2, 1, 1, 5, 2, 3, 2, 3, 2, 2, 3, 3],
  },
  forwardAttack2H: {
    ...SPRITE_ANIMATIONS.forwardAttack2H, ...lorenaKickCell, frameCount: 16,
    // Hold the dive on ticks 14-19, push off the hands, land on tick 25 and turn into guard.
    frameDurations: [4, 3, 3, 3, 6, 2, 1, 2, 1, 2, 1, 2, 1, 1, 1, 2],
  },
  crouchAttack1: {
    ...SPRITE_ANIMATIONS.crouchAttack1, frameCount: 11, frameWidth: 224,
    // Turn the shoulder, hold the original fist on ticks 5-8, fold back into guard.
    frameDurations: [1, 1, 1, 1, 4, 1, 1, 1, 2, 1, 2],
  },
  crouchAttack2L: {
    ...SPRITE_ANIMATIONS.crouchAttack2L, frameCount: 12, frameWidth: 224,
    // Plant both fists on tick 3, hit on 5-8, tuck the leg before pushing up to guard.
    frameDurations: [1, 1, 1, 1, 4, 1, 1, 1, 1, 1, 1, 2],
  },
  crouchAttack2M: {
    ...SPRITE_ANIMATIONS.crouchAttack2M, frameCount: 16, frameWidth: 224,
    // Turn into the palm plant, sweep on ticks 7-10, then fold and return to guard.
    frameDurations: [1, 1, 1, 1, 1, 1, 4, 1, 1, 1, 1, 1, 2, 1, 2, 2],
  },
  crouchAttack2: {
    ...SPRITE_ANIMATIONS.crouchAttack2, frameCount: 18, frameWidth: 224,
    // Plant on tick 3, strike on 8-12, land on 20 and release the palm on 24.
    frameDurations: [1, 1, 1, 1, 1, 1, 1, 5, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3],
  },
  airAttack1: {
    ...SPRITE_ANIMATIONS.airAttack1, frameCount: 13, frameWidth: 224,
    // Five ticks to extend, eight at full reach, nine to return to the tuck.
    frameDurations: [1, 1, 1, 1, 1, 2, 3, 3, 1, 1, 2, 2, 3],
  },
  forwardAirAttack1: {
    ...SPRITE_ANIMATIONS.forwardAirAttack1, frameCount: 15, frameWidth: 224,
    // Cells 5-7 hold the diagonal strike. Unfold into forward jump guard on ticks 21-22.
    frameDurations: [1, 1, 1, 1, 1, 2, 3, 3, 1, 1, 1, 2, 2, 1, 1],
  },
  airAttack2: {
    ...SPRITE_ANIMATIONS.airAttack2, ...lorenaKickCell, frameCount: 16,
    // Lift the knee, hold the vertical kick on ticks 7-14, then fold into the tuck.
    frameDurations: [1, 1, 1, 1, 1, 1, 2, 3, 3, 1, 1, 1, 1, 1, 2, 3],
  },
  airAttack2H: {
    ...SPRITE_ANIMATIONS.airAttack2H, ...lorenaKickCell, frameCount: 21,
    // Cells 6-9 sweep through the active diagonal. Close the legs and roll back into the tuck.
    frameDurations: [1, 1, 1, 1, 1, 1, 2, 3, 3, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
  },
  forwardAirAttack2: {
    ...SPRITE_ANIMATIONS.forwardAirAttack2, frameCount: 15, frameWidth: 224,
    // Extend on ticks 6-17, then fold back into the tuck and open for landing.
    frameDurations: [1, 1, 1, 1, 1, 3, 5, 4, 1, 1, 1, 2, 2, 2, 1],
  },
  forwardAirAttack2H: {
    ...SPRITE_ANIMATIONS.forwardAirAttack2H, ...lorenaKickCell, frameCount: 21,
    // One hit window across the high kick (6-9) and opposite-leg follow-through (10-13).
    frameDurations: [1, 1, 1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 2, 1, 1],
  },
  stompKick: {
    ...anim('stompKick', 17, 1, false),
    // Cells 5-7 cover the full hit window. Only contact plays 8-9.
    frameDurations: [1, 1, 1, 1, 1, 3, 5, 3, 1, 1, 1, 1, 1, 1, 2, 1, 1],
  },
  special1: {
    ...SPRITE_ANIMATIONS.special1, ...lorenaKickCell, frameCount: 19, footPivotX: 112, frameDuration: 1,
    // Gather for 12 ticks. Cell 11 launches the orb on tick 13, then the elbows fold and guard settles.
    frameDurations: [1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 3, 2, 3, 3, 3, 3, 3, 3],
  },
  special2: { ...SPRITE_ANIMATIONS.special2, ...lorenaKickCell, frameCount: 16, frameDuration: 2 },
  special3: {
    ...SPRITE_ANIMATIONS.special3,
    frameCount: 33,
    frameWidth: 224,
    frameHeight: 216,
    footPivotX: 112,
    footPivotY: 200,
    frameDuration: 2,
  },
  shoulderThrow: {
    ...SPRITE_ANIMATIONS.shoulderThrow,
    frameCount: 4,
    frameWidth: 224,
    frameHeight: 200,
    footPivotX: 112,
    footPivotY: 184,
    frameDuration: 5,
    frameDurations: [5, 6, 10, 7],
  },
  airBodyToss: {
    ...SPRITE_ANIMATIONS.airBodyToss,
    frameWidth: 224, footPivotX: 112,
    frameDurations: [5, 6, 6, 11],
  },
  // Contact advances the clock once before hitstop. Recoil, ease out, then hold the original guard.
  blockStand: { ...anim('blockStand', 3, 6, false), frameDurations: [3, 2, 6] },
  blockCrouch: { ...anim('blockCrouch', 3, 6, false), frameDurations: [3, 2, 6] },
  // Nominal preview timing. In combat the attacker's hitstun sets the duration.
  hitstun: anim('hitstun', 3, 4, false),
  closeHeadHit: anim('closeHeadHit', 3, 4, false),
  closeAbdomenHit: anim('closeAbdomenHit', 3, 4, false),
  crouchingHit: anim('crouchingHit', 3, 4, false),
  // Tuck and KO launch are alternative entries. Leave room below the pivot for the near hand.
  knockdown: {
    ...anim('knockdown', 7, 6, false), frameWidth: 224, frameHeight: 224, footPivotX: 112,
    frameDurations: [6, 6, 4, 3, 2, 3, 16],
  },
  // End on the same kneel that opens crouchIdle and crouchUp.
  wakeup: {
    ...anim('wakeup', 6, 3, false), frameWidth: 224, footPivotX: 112,
    frameDurations: [3, 2, 2, 3, 3, 2],
  },
  // Plant on the fight cue at tick 58, then leave one full idle bounce before play.
  intro: { ...anim('intro', 8, 5, false), frameDurations: [24, 5, 6, 10, 7, 6, 5, 5] },
  victory: lorenaVictoryClip('victory', [...lorenaFirstJump, ...lorenaSecondJump]),
  victoryIntro: lorenaVictoryClip('victoryIntro', lorenaFirstJump),
  victoryAction: lorenaVictoryClip('victoryAction', lorenaSecondJump, lorenaFirstJump.length),
  victoryHold: {
    ...anim('victoryHold', 9, 15, true),
    // Two-second breath with a five-tick blink on the exhale.
    frameDurations: [15, 15, 15, 15, 15, 15, 10, 5, 15],
  },
  defeat: {
    ...anim('defeat', 4, 5, false), frameWidth: 224, footPivotX: 112,
    frameDurations: [5, 8, 7, 12],
  },
};

function dylanThrowClip(id: keyof typeof dylanThrowHolds): SpriteAnimationMeta {
  const frameDurations = dylanThrowHolds[id];
  return {
    ...SPRITE_ANIMATIONS[id], frameWidth: 288, frameHeight: 216, footPivotX: 144, footPivotY: 200,
    frameCount: frameDurations.length, frameDurations,
  };
}

function dylanHitClip(id: AnimationId, frameDurations: number[]): SpriteAnimationMeta {
  return {
    ...SPRITE_ANIMATIONS[id], frameWidth: 224, footPivotX: 112,
    frameCount: frameDurations.length, frameDurations,
  };
}

function dylanBackflipClip(id: AnimationId, frameDurations: number[]): SpriteAnimationMeta {
  return {
    ...anim(id, frameDurations.length, frameDurations[0], false),
    frameHeight: 216, footPivotY: 200, frameDurations,
  };
}

function dylanTallClip(id: AnimationId, frameDurations: number[]): SpriteAnimationMeta {
  return {
    ...anim(id, frameDurations.length, frameDurations[0], id === 'victoryHold'),
    frameWidth: 256, frameHeight: 240, footPivotX: 128, footPivotY: 224, frameDurations,
  };
}

const dylanStances: Partial<Record<AnimationId, SpriteAnimationMeta>> = {
  intro: {
    ...anim('intro', 10, 16, false),
    // Plant on the fight cue at tick 58. One full idle cycle fits after tick 68.
    frameDurations: [16, 5, 5, 12, 5, 4, 6, 5, 6, 4],
  },
  knockdown: dylanTallClip('knockdown', [3, 3, 3, 3, 3, 3, 14]),
  wakeup: dylanTallClip('wakeup', [2, 2, 1, 2, 1, 2, 2, 3]),
  victory: dylanTallClip('victory', [5, 6, 6, 5, 4, 3, 19]),
  victoryIntro: dylanTallClip('victoryIntro', [5, 5, 5, 8, 4, 4, 5]),
  victoryAction: dylanTallClip('victoryAction', [6, 6, 5, 7, 6, 6]),
  victoryHold: dylanTallClip('victoryHold', [3, 3, 4, 3, 3, 38]),
  defeat: {
    ...anim('defeat', 9, 9, false), frameWidth: 224, footPivotX: 112,
    frameDurations: [9, 6, 4, 3, 3, 4, 9, 7, 12],
  },
  hitstun: dylanHitClip('hitstun', [3, 5, 6]),
  closeAbdomenHit: dylanHitClip('closeAbdomenHit', [2, 4, 6, 6, 6]),
  closeHeadHit: dylanHitClip('closeHeadHit', [3, 5, 7, 5, 6]),
  crouchingHit: dylanHitClip('crouchingHit', [3, 5, 6]),
  hipThrow: dylanThrowClip('hipThrow'),
  shoulderThrow: dylanThrowClip('shoulderThrow'),
  airBodyToss: dylanThrowClip('airBodyToss'),
  idle: { ...SPRITE_ANIMATIONS.idle, frameCount: 4 },
  walkForward: { ...SPRITE_ANIMATIONS.walkForward, frameCount: 8, frameDuration: 4 },
  walkBackward: { ...SPRITE_ANIMATIONS.walkBackward, frameCount: 8, frameDuration: 4 },
  crouchDown: { ...SPRITE_ANIMATIONS.crouchDown },
  crouchIdle: { ...SPRITE_ANIMATIONS.crouchIdle, frameCount: 1 },
  crouchUp: { ...SPRITE_ANIMATIONS.crouchUp },
  neutralJump: { ...SPRITE_ANIMATIONS.neutralJump, frameCount: 3, frameHeight: 216, footPivotY: 200 },
  forwardJump: { ...SPRITE_ANIMATIONS.forwardJump, frameCount: 7, frameHeight: 216, footPivotY: 200, frameDuration: 6 },
  jumpAscent: dylanBackflipClip('jumpAscent', [3, 3, 3, 3, 3, 2]),
  jumpApex: dylanBackflipClip('jumpApex', [6]),
  jumpDescent: dylanBackflipClip('jumpDescent', [3, 3, 3, 3, 4]),
  jumpLand: { ...SPRITE_ANIMATIONS.jumpLand, frameCount: 1 },
  attack1L: { ...SPRITE_ANIMATIONS.attack1L, frameCount: 3 },
  attack1M: { ...SPRITE_ANIMATIONS.attack1M, frameCount: 4, frameWidth: 208 },
  attack1H: { ...SPRITE_ANIMATIONS.attack1H, frameCount: 5, frameWidth: 224 },
  attack2L: { ...SPRITE_ANIMATIONS.attack2L, frameCount: 3, frameWidth: 208 },
  attack2M: { ...SPRITE_ANIMATIONS.attack2M, frameCount: 7, frameWidth: 224, frameHeight: 216, footPivotY: 200 },
  attack2H: { ...SPRITE_ANIMATIONS.attack2H, frameCount: 7, frameWidth: 224, frameHeight: 232, footPivotY: 216 },
  forwardAttack2H: { ...SPRITE_ANIMATIONS.forwardAttack2H, frameCount: 8, frameWidth: 224, frameHeight: 216, footPivotY: 200 },
  crouchAttack1: { ...SPRITE_ANIMATIONS.crouchAttack1, frameCount: 3, frameWidth: 208, frameDurations: [5, 4, 8] },
  crouchAttack1M: { ...SPRITE_ANIMATIONS.crouchAttack1M, frameWidth: 208, frameDurations: [5, 4, 8] },
  crouchAttack1H: { ...SPRITE_ANIMATIONS.crouchAttack1H, frameWidth: 208, frameDurations: [5, 4, 3, 3, 2] },
  crouchAttack2L: { ...SPRITE_ANIMATIONS.crouchAttack2L, frameWidth: 224, frameDurations: [4, 4, 8] },
  crouchAttack2M: { ...SPRITE_ANIMATIONS.crouchAttack2M, frameCount: 6, frameWidth: 224, frameDurations: [4, 5, 5, 5, 6, 7] },
  crouchAttack2: { ...SPRITE_ANIMATIONS.crouchAttack2, frameCount: 7, frameWidth: 224, frameDurations: [4, 5, 5, 4, 4, 5, 5] },
  airAttack1: { ...SPRITE_ANIMATIONS.airAttack1, frameCount: 3, frameDurations: [5, 8, 9] },
  airAttack1M: { ...SPRITE_ANIMATIONS.airAttack1M, frameDurations: [5, 8, 4, 5] },
  airAttack1H: { ...SPRITE_ANIMATIONS.airAttack1H, frameDurations: [3, 2, 8, 3, 3, 3] },
  forwardAirAttack1: { ...SPRITE_ANIMATIONS.forwardAirAttack1, frameCount: 4, frameWidth: 224, frameDurations: [5, 8, 4, 5] },
  forwardAirAttack1M: { ...SPRITE_ANIMATIONS.forwardAirAttack1M, frameWidth: 224, frameDurations: [2, 3, 8, 4, 5] },
  forwardAirAttack1H: { ...SPRITE_ANIMATIONS.forwardAirAttack1H, frameWidth: 224, frameDurations: [3, 2, 8, 3, 3, 3] },
  airAttack2: { ...SPRITE_ANIMATIONS.airAttack2, frameCount: 3, frameWidth: 224, frameDurations: [6, 10, 10] },
  airAttack2M: { ...SPRITE_ANIMATIONS.airAttack2M, frameWidth: 224, frameDurations: [3, 3, 10, 5, 5] },
  airAttack2H: { ...SPRITE_ANIMATIONS.airAttack2H, frameCount: 7, frameWidth: 224, frameDurations: [3, 3, 6, 4, 3, 3, 4] },
  forwardAirAttack2: { ...SPRITE_ANIMATIONS.forwardAirAttack2, frameCount: 4, frameWidth: 224, frameDurations: [6, 10, 4, 6] },
  forwardAirAttack2M: { ...SPRITE_ANIMATIONS.forwardAirAttack2M, frameWidth: 224, frameDurations: [3, 3, 10, 5, 5] },
  forwardAirAttack2H: { ...SPRITE_ANIMATIONS.forwardAirAttack2H, frameWidth: 224, frameDurations: [3, 3, 10, 3, 3, 4] },
  special1: { ...SPRITE_ANIMATIONS.special1, frameCount: 9, frameDurations: [3, 4, 2, 1, 4, 3, 5, 5, 6] },
  special2: {
    ...SPRITE_ANIMATIONS.special2, frameCount: 10, frameWidth: 256, frameHeight: 232,
    footPivotX: 128, footPivotY: 216,
    // The kick becomes active on tick 5 and touches down on tick 34.
    frameDurations: [2, 3, 2, 3, 3, 3, 3, 4, 4, 7],
  },
  blockStand: { ...SPRITE_ANIMATIONS.blockStand, frameCount: 1 },
  blockCrouch: { ...SPRITE_ANIMATIONS.blockCrouch, frameCount: 1 },
};

const damianStanceCell = { frameWidth: 208, frameHeight: 216, footPivotY: 200 };
const damianTallCell = { ...damianStanceCell, frameHeight: 240, footPivotY: 224 };
const damianDiveCell = { ...damianStanceCell, frameWidth: 288, footPivotX: 128 };
const damianResultCell = { ...damianStanceCell, frameHeight: 256, footPivotY: 240 };
const damianFallCell = { ...damianStanceCell, frameWidth: 224, footPivotX: 112 };
const damianLightKick = { ...anim('attack2L', 3, 8, false), ...damianStanceCell, frameDurations: [8, 4, 8] };
const damianLariat = {
  ...anim('spinningLariat', 8, 3, false), frameWidth: 256, frameHeight: 224, footPivotX: 128, footPivotY: 208,
  frameDurations: [6, 3, 3, 3, 3, 3, 3, 3],
};
// The four poses after the sheet divider repeat the final Lariat turn.
export const DAMIAN_CLOTHESLINE_CELLS = [0, 1, 2, 3, 4, 5, 6, 7, 4, 5, 6, 7] as const;
export const DOCKSIDE_SLAM = { scoop: 11, lift: 17, impact: 23, release: 29, end: 37 };
const { scoop, lift, impact, release, end } = DOCKSIDE_SLAM;
const damianAnimations: Partial<Record<AnimationId, SpriteAnimationMeta>> = {
  // Tug the collar, step out, then plant in the first idle drawing on the Fight cue.
  intro: {
    ...anim('intro', 7, 16, false), ...damianTallCell,
    frameDurations: [16, 6, 9, 13, 7, 7, 38],
  },
  // Low guard, rise, reach, rise in reverse. Keep the original 42-tick cycle.
  idle: {
    ...anim('idle', 4, 7, true), ...damianStanceCell, frameDurations: [14, 7, 14, 7],
  },
  // Keep the distance per drawing similar at both speeds (9 × 2.65 and 11 × 2.15).
  walkForward: { ...anim('walkForward', 4, 9, true), ...damianStanceCell },
  walkBackward: { ...anim('walkBackward', 4, 11, true), ...damianStanceCell },
  // The inspector plays the entire jump. In matches, vertical speed selects one cell per phase.
  neutralJump: { ...anim('neutralJump', 3, 15, false), ...damianStanceCell, frameDurations: [15, 6, 14] },
  jumpAscent: { ...anim('jumpAscent', 1, 15, false), ...damianStanceCell, sheetOffset: 0 },
  jumpApex: { ...anim('jumpApex', 1, 6, false), ...damianStanceCell, sheetOffset: 1 },
  jumpDescent: { ...anim('jumpDescent', 1, 14, false), ...damianStanceCell, sheetOffset: 2 },
  jumpLand: { ...anim('jumpLand', 3, 2, false), ...damianStanceCell, frameDurations: [1, 2, 2] },
  // Combat scales the preview holds to the incoming attack's hitstun.
  hitstun: {
    ...anim('hitstun', 4, 5, false), ...damianStanceCell, frameDurations: [5, 5, 5, 5],
  },
  closeAbdomenHit: {
    ...anim('closeAbdomenHit', 4, 3, false), ...damianStanceCell, frameDurations: [3, 3, 6, 6],
  },
  closeHeadHit: {
    ...anim('closeHeadHit', 4, 3, false), ...damianStanceCell, frameHeight: 224, footPivotY: 208,
    frameDurations: [3, 3, 6, 6],
  },
  // Preview the entire sheet. Only WAKEUP plays the final three cells in a match.
  knockdown: {
    ...anim('knockdown', 7, 5, false), ...damianFallCell, frameDurations: [4, 6, 6, 16, 5, 5, 5],
  },
  wakeup: { ...anim('wakeup', 3, 5, false), ...damianFallCell, sheetOffset: 4 },
  knockout: {
    ...anim('knockout', 5, 6, false), ...damianFallCell, frameDurations: [15, 5, 6, 8, 24],
  },
  // Three raises. Hold the last one until the next round or the results screen.
  victory: {
    ...anim('victory', 6, 12, false), ...damianResultCell,
    frameDurations: [12, 12, 8, 12, 8, 24],
  },
  victory2: {
    ...SPRITE_ANIMATIONS.victory2, ...damianResultCell,
    frameDurations: [12, 36],
  },
  // The Time Over drawing is the opening stance of Victory 2, held without the flex.
  defeat: { ...anim('defeat', 1, 12, false), ...damianResultCell },
  // The shoulder flick and foot plant line up with the existing sounds at ticks 16 and 18.
  victoryIntro: {
    ...anim('victoryIntro', 6, 6, false), ...damianTallCell, frameDurations: [6, 5, 5, 5, 7, 8],
  },
  victoryAction: {
    ...anim('victoryAction', 6, 5, false), ...damianTallCell, frameDurations: [5, 6, 7, 7, 6, 5],
  },
  victoryHold: {
    ...anim('victoryHold', 6, 8, true), ...damianTallCell, frameDurations: [8, 8, 42, 5, 12, 45],
  },
  crouchDown: { ...SPRITE_ANIMATIONS.crouchDown, ...damianStanceCell },
  crouchIdle: { ...SPRITE_ANIMATIONS.crouchIdle, ...damianStanceCell, frameCount: 1, sheetOffset: 1 },
  crouchUp: { ...SPRITE_ANIMATIONS.crouchUp, ...damianStanceCell },
  blockStand: { ...SPRITE_ANIMATIONS.blockStand, ...damianStanceCell, frameCount: 1 },
  blockCrouch: { ...SPRITE_ANIMATIONS.blockCrouch, ...damianStanceCell, frameCount: 1 },
  attack1L: { ...anim('attack1L', 3, 7, false), ...damianStanceCell, frameDurations: [7, 3, 7] },
  // Split the jab's seven startup ticks between raising the hand and swinging forward.
  forwardAttack1L: {
    ...anim('forwardAttack1L', 4, 3, false), ...damianTallCell, frameWidth: 224,
    frameDurations: [4, 3, 3, 7],
  },
  attack1M: { ...anim('attack1M', 3, 10, false), ...damianStanceCell, frameDurations: [10, 4, 12] },
  // Only the first extension connects. The last three drawings retrace the swing.
  attack1H: {
    ...anim('attack1H', 7, 5, false), frameWidth: 240, frameHeight: 216, footPivotX: 100, footPivotY: 200,
    frameDurations: [6, 7, 5, 5, 3, 6, 6],
  },
  attack2L: damianLightKick,
  // The forward kick uses the three jump drawings at the standing light kick's pace.
  forwardAttack2L: { ...damianLightKick, id: 'forwardAttack2L' },
  attack2M: {
    ...anim('attack2M', 5, 6, false), ...damianStanceCell, frameWidth: 232,
    frameDurations: [5, 6, 4, 6, 7],
  },
  attack2H: {
    ...anim('attack2H', 3, 5, false), frameWidth: 240, frameHeight: 224, footPivotX: 100, footPivotY: 208,
    frameDurations: [15, 5, 20],
  },
  // Step, pivot and chamber lead into the high kick, tuck and crouching landing.
  forwardAttack2H: {
    ...anim('forwardAttack2H', 6, 5, false), frameWidth: 256, frameHeight: 256, footPivotX: 128, footPivotY: 240,
    frameDurations: [5, 5, 5, 5, 6, 14],
  },
  crouchAttack1: { ...anim('crouchAttack1', 3, 7, false), ...damianStanceCell, frameDurations: [7, 4, 8] },
  crouchAttack1M: {
    ...anim('crouchAttack1M', 3, 7, false), ...damianStanceCell, frameWidth: 224, frameDurations: [7, 4, 8],
  },
  crouchAttack1H: {
    ...anim('crouchAttack1H', 3, 7, false), ...damianStanceCell, frameWidth: 232, frameDurations: [7, 4, 8],
  },
  crouchAttack2L: {
    ...anim('crouchAttack2L', 3, 5, false), ...damianStanceCell, frameWidth: 216, frameDurations: [11, 5, 18],
  },
  crouchAttack2M: {
    ...anim('crouchAttack2M', 3, 5, false), ...damianStanceCell, frameWidth: 224, frameDurations: [11, 5, 18],
  },
  crouchAttack2: {
    ...anim('crouchAttack2', 3, 5, false), ...damianStanceCell, frameWidth: 240, frameDurations: [11, 5, 18],
  },
  airAttack1: {
    ...anim('airAttack1', 3, 5, false), ...damianStanceCell, frameDurations: [5, 8, 9],
  },
  airAttack1M: {
    ...anim('airAttack1M', 3, 5, false), ...damianStanceCell, frameDurations: [5, 8, 9],
  },
  airAttack1H: {
    ...anim('airAttack1H', 3, 5, false), ...damianStanceCell, frameDurations: [5, 8, 9],
  },
  // Extra room on both sides for the trailing slides and outstretched fist.
  forwardAirAttack1H: {
    ...anim('forwardAirAttack1H', 3, 5, false), ...damianDiveCell,
    frameDurations: [5, 8, 9],
  },
  // The splash shares the forward punch windup, then holds the chest-first pose.
  siberianSplash: {
    ...anim('siberianSplash', 2, 5, false), ...damianDiveCell, frameDurations: [5, 17],
  },
  jumpHeadbutt: { ...anim('jumpHeadbutt', 1, 12, false), ...damianStanceCell },
  kneeDrop: { ...anim('kneeDrop', 1, 14, false), ...damianStanceCell },
  // The double kick occupies the entire active window. The flip is recovery.
  airAttack2: {
    ...anim('airAttack2', 5, 6, false), frameWidth: 240, frameHeight: 256, footPivotX: 128, footPivotY: 240,
    frameDurations: [6, 10, 3, 3, 4],
  },
  airAttack2M: {
    ...anim('airAttack2M', 5, 6, false), frameWidth: 240, frameHeight: 256, footPivotX: 128, footPivotY: 240,
    frameDurations: [6, 10, 3, 3, 4],
  },
  airAttack2H: {
    ...anim('airAttack2H', 5, 6, false), frameWidth: 240, frameHeight: 256, footPivotX: 128, footPivotY: 240,
    frameDurations: [6, 10, 3, 3, 4],
  },
  // The two shoulder poses cover the full active window, ticks 13–25.
  special1: {
    ...anim('special1', 6, 7, false), frameWidth: 248, frameHeight: 224, footPivotX: 136, footPivotY: 208,
    frameDurations: [5, 8, 6, 7, 8, 11],
  },
  special2: {
    ...anim('special2', 5, 6, false), frameWidth: 224, frameHeight: 224, footPivotY: 208,
    frameDurations: [scoop, lift - scoop, impact - lift, release - impact, end - release],
  },
  // Spinning Piledriver. The inspector shows one complete turn in sheet order.
  special3: {
    ...anim('special3', 10, 6, false), frameWidth: 256, frameHeight: 256, footPivotX: 128, footPivotY: 240,
    frameDurations: [6, 5, 4, 6, 3, 3, 3, 3, 6, 8],
  },
  spinningLariat: damianLariat,
  biteGrab: {
    ...anim('biteGrab', 3, 8, false), frameWidth: 224, frameHeight: 224, footPivotY: 208,
    frameDurations: [10, 8, 10],
  },
  suplex: {
    ...anim('suplex', 7, 5, false), frameWidth: 256, frameHeight: 256, footPivotX: 128, footPivotY: 240,
    frameDurations: [6, 6, 5, 4, 6, 7, 6],
  },
  faceGrab: {
    ...anim('faceGrab', 2, 8, false), frameWidth: 224, frameHeight: 224, footPivotY: 208,
    frameDurations: [8, 12],
  },
  chestGrab: {
    ...anim('chestGrab', 2, 8, false), frameWidth: 224, frameHeight: 224, footPivotY: 208,
    frameDurations: [8, 12],
  },
  atomicDrop: {
    ...anim('atomicDrop', 12, 5, false), frameWidth: 256, frameHeight: 256, footPivotX: 128, footPivotY: 240,
    frameDurations: [6, 5, 4, 6, 5, 5, 4, 4, 4, 6, 4, 5],
  },
  grounder: {
    ...anim('grounder', 2, 8, false), frameWidth: 256, frameHeight: 256, footPivotX: 128, footPivotY: 240,
    frameDurations: [8, 12],
  },
  aerialShoulderToss: {
    ...anim('aerialShoulderToss', 3, 5, false), frameWidth: 256, frameHeight: 256, footPivotX: 128, footPivotY: 240,
    frameDurations: [5, 5, 7],
  },
  doubleRussianSuplex: {
    ...anim('doubleRussianSuplex', 17, 4, false), frameWidth: 240, frameHeight: 272, footPivotX: 120, footPivotY: 256,
    frameDurations: [5, 4, 4, 5, 5, 4, 6, 3, 3, 4, 6, 5, 4, 5, 3, 4, 5],
  },
  spinningClothesline: {
    ...damianLariat, id: 'spinningClothesline', frameCount: DAMIAN_CLOTHESLINE_CELLS.length,
    frameDurations: DAMIAN_CLOTHESLINE_CELLS.map(cell => damianLariat.frameDurations[cell]),
  },
};

export function animationFor(character: CharacterId, id: AnimationId): SpriteAnimationMeta {
  if (character === 'damian' && damianAnimations[id]) return damianAnimations[id]!;
  if (character === 'soy' && soyStances[id]) return soyStances[id]!;
  if (character === 'dylan' && dylanStances[id]) return dylanStances[id]!;
  if (character === 'lorena' && lorenaStances[id]) return lorenaStances[id]!;
  return SPRITE_ANIMATIONS[id];
}

export const ALL_ANIMATION_IDS = Object.keys(SPRITE_ANIMATIONS) as AnimationId[];
