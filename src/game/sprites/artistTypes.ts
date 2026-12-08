import { AnimationId, CharacterId } from '../types';

export interface Pt {
  x: number;
  y: number;
}

export type Expression = 'calm' | 'fierce' | 'shout' | 'hurt' | 'happy';

export interface CharacterPose {
  pelvis: Pt;
  torsoLean: number;
  headTilt: number;
  chestTurn: number;
  frontHand: Pt;
  backHand: Pt;
  frontElbowBend: number;
  backElbowBend: number;
  frontFoot: Pt;
  backFoot: Pt;
  frontKneeBias: number;
  backKneeBias: number;
  groundFeet: boolean;
  /** Foot-pivot-relative joints for hand-keyed, foreshortened poses. */
  projectedJoints?: {
    chest: Pt; head: Pt;
    nearShoulder: Pt; farShoulder: Pt;
    nearElbow: Pt; farElbow: Pt;
    nearKnee: Pt; farKnee: Pt;
  };
  bodySpin?: number;
  expression: Expression;
  handOpenFront?: boolean;
  handOpenBack?: boolean;
  openHandWorldAligned?: boolean;
  frontWristTilt?: number;
  backWristTilt?: number;
  frontFootTilt?: number;
  backFootTilt?: number;
  leadHandOverHead?: boolean;
  lightFarSleeve?: boolean;
  blendFarKnee?: boolean;
  tuckNearShin?: boolean;
  frontShoeScaleX?: number;
  backShoeScaleX?: number;
  smear?: {
    kind: 'punch' | 'kick' | 'upper' | 'aura' | 'flurry' | 'slam' | 'wave';
    x: number;
    y: number;
    radius: number;
    angle: number;
    intensity: number;
  };
}

export interface CharacterPalette {
  outline: string;
  outerOutline?: string;
  skin: string;
  skinShadow: string;
  skinDeepShadow?: string;
  skinHighlight: string;
  hair: string;
  hairShadow: string;
  hairHighlight: string;
  hairUndercut?: string;
  shirt: string;
  shirtShadow: string;
  shirtDeepShadow?: string;
  shirtHighlight: string;
  chestHighlightAlpha?: number;
  leadLimbHighlight?: boolean;
  pants: string;
  pantsShadow: string;
  pantsDeepShadow?: string;
  pantsHighlight?: string;
  warmBounce?: string;
  belt: string;
  buckle: string;
  shoe: string;
  shoeAccent: string;
  accent: string;
  eyeColor: string;
  torsoW: number;
  shoulderW: number;
  bellyBulge: number;
  torsoH: number;
  armThick: number;
  legThick: number;
  headR: number;
  scaleY: number;
}

export interface LimbCurvatureConfig {
  thighOutBulge?: number;
  calfOutBulge?: number;
  sleeveMidBulge?: number;
  forearmBulge?: number;
}

export interface HipBridgeConfig {
  crotchDrop: number;
  fullness: number;
  foldIntensity?: number;
}

export interface BodyRigConfig {
  headScale: number;
  legSeg: number;
  armSeg: number;
  neckLengthMul?: number;
  headOffsetX?: number;
  shoulderDrop?: number;
  hairTopExtent?: number;
  hipBridge?: HipBridgeConfig;
  torsoCurveMode?: 'athletic' | 'hoodieBell' | 'hourglass';
  limbCurvature?: LimbCurvatureConfig;
}

export interface CombatPostureConfig {
  crouchPelvisY?: number;
  crouchStanceHalfW?: number;
  crouchFrontHand?: Pt;
  crouchBackHand?: Pt;
  crouchWristTiltFront?: number;
  crouchWristTiltBack?: number;
  blockFrontHand?: Pt;
  blockBackHand?: Pt;
  blockCrouchFrontHand?: Pt;
  blockCrouchBackHand?: Pt;
  blockFrontHandOpen?: boolean;
  blockBackHandOpen?: boolean;
  jumpFrontHand?: Pt;
  jumpBackHand?: Pt;
  strikeYOffset?: number;
  walkStrideScale?: number;
  walkArmSwingMul?: number;
  idleBobAmp?: number;
  idleSwayAmp?: number;
  idleShoulderRoll?: number;
  idleHeadStabilize?: number;
  idleRearHandLock?: number;
  idleKneeSpring?: number;
  idleWeightShiftX?: number;
  idleWristRelax?: number;
  walkLiftY?: number;
  walkBobAmp?: number;
  walkLeanFwd?: number;
  walkLeanBack?: number;
  walkHipShift?: number;
  walkHeadStabilize?: number;
  walkRearHandLock?: number;
  walkKneeDrive?: number;
  walkCenterOffset?: number;
  walkGaitWeight?: number;
  walkArmPhaseLag?: number;
  strike1LOpenFront?: boolean;
  strike1MOpenBack?: boolean;
  strike1HOpenFront?: boolean;
  crouch1OpenFront?: boolean;
  air1OpenFront?: boolean;
  guardHandFollow?: boolean;
  punchLeanMul?: number;
  kickLeanMul?: number;
  kickHeightOffset?: number;
  attackFrontElbowBend?: number;
  jumpPelvisOffset?: number;
  jumpSpreadX?: number;
}

export interface CharacterArmConfig {
  mode: 'longSleeve' | 'shortSleeve' | 'capSleeve';
  sleeveCut?: number;
  backBareBicepMul?: number;
  backSleeveStartMul?: number;
  backSleeveEndMul?: number;
  frontBareBicepMul?: number;
  frontSleeveStartMul?: number;
  frontSleeveEndMul?: number;
  backSleeveFill?: string;
  frontSleeveFill?: string;
  frontSleeveShadow?: string;
  sleeveCuffMul?: number;
  /** Bare-forearm radius as a fraction of armThick. Elbow, then wrist. */
  forearmStartMul?: number;
  forearmEndMul?: number;
}

export interface CharacterFaceConfig {
  eyeNearW: number;
  eyeFarW: number;
  eyeH: number;
  eyeFarH?: number;
  eyeNearX?: number;
  eyeFarX?: number;
  eyeYOffset?: number;
  eyeTilt?: number;
  eyeAlmond?: boolean;
  irisRingColor?: string;
  irisBounceColor?: string;
  largeEyeOutline: boolean;
  browColorFromHairShadow?: boolean;
  browWidth: number;
  browTaper?: number;
  fierceBrowNearOuterY?: number;
  fierceBrowNearInnerY?: number;
  fierceBrowFarInnerY?: number;
  fierceBrowFarOuterY?: number;
  happyBrowSlanted?: boolean;
  eyeSquint?: number;
  eyeUpperLidWeight?: number;
  eyeLowerLidWeight?: number;
  eyeCatchlightScale?: number;
  earX?: number;
  earY?: number;
  earScale?: number;
  mouthXOffset?: number;
  mouthYOffset?: number;
  mouthScale?: number;
}

export interface MotionPhaseContext {
  animId: AnimationId;
  frameIdx: number;
  frameCount: number;
  /** 0..2π periodic phase for seamless looping secondary motion */
  phase: number;
  t: number;
  loop: boolean;
  torsoLean: number;
  chestTurn: number;
}

export interface PoseBuildContext {
  base: CharacterPose;
  f: number;
  count: number;
  t: number;
  phase: number;
}

export interface LegRenderContext {
  bHip: Pt;
  fHip: Pt;
  backLeg: { mid: Pt; end: Pt };
  frontLeg: { mid: Pt; end: Pt };
  pal: CharacterPalette;
}

export interface FrontSleeveRenderContext {
  fShoulder: Pt;
  elbow: Pt;
  sleeveEnd: Pt;
  sleeveMidR: number;
  pal: CharacterPalette;
}

export interface CharacterSpriteProfile {
  id: CharacterId;
  palette: CharacterPalette;
  rig: BodyRigConfig;
  posture?: CombatPostureConfig;
  neckWidth: number;
  handRadius: number;
  arms: CharacterArmConfig;
  face: CharacterFaceConfig;
  openHandWorldAligned?: boolean;
  openHandAngleOffset?: number;

  getStancePose: () => CharacterPose;
  poseOverrides?: PoseOverrideMap;
  buildSpecial1Pose?: (ctx: PoseBuildContext) => CharacterPose;
  buildSpecial2Pose?: (ctx: PoseBuildContext) => CharacterPose;
  buildIntroPose?: (ctx: PoseBuildContext) => CharacterPose;
  buildVictoryIntroPose?: (ctx: PoseBuildContext) => CharacterPose;
  buildVictoryActionPose?: (ctx: PoseBuildContext) => CharacterPose;
  buildVictoryHoldPose?: (ctx: PoseBuildContext, breath: number) => CharacterPose;
  buildVictoryPose?: (ctx: PoseBuildContext, lift: number) => CharacterPose;

  drawFootShoe: (
    ctx: CanvasRenderingContext2D,
    pal: CharacterPalette,
    isOutlinePass: boolean,
    pad: number,
    isNearSide?: boolean
  ) => void;
  drawShoeAnkleCuff?: (
    ctx: CanvasRenderingContext2D,
    pal: CharacterPalette,
    isOutlinePass: boolean,
    pad: number,
    isNearSide?: boolean
  ) => void;

  drawHandCuff?: (
    ctx: CanvasRenderingContext2D,
    pal: CharacterPalette,
    isOutlinePass: boolean,
    pad: number
  ) => void;
  drawOpenHandPath?: (ctx: CanvasRenderingContext2D, r: number, pad: number) => void;
  drawOpenHandDetails?: (ctx: CanvasRenderingContext2D, pal: CharacterPalette) => void;

  drawTorsoBeforeBody?: (
    ctx: CanvasRenderingContext2D,
    len: number,
    pal: CharacterPalette,
    isOutlinePass: boolean,
    pad: number
  ) => void;
  drawTorsoDetails: (
    ctx: CanvasRenderingContext2D,
    len: number,
    wBot: number,
    wTop: number,
    pal: CharacterPalette,
    motion?: MotionPhaseContext
  ) => void;

  drawHeadBeforeBase?: (
    ctx: CanvasRenderingContext2D,
    pal: CharacterPalette,
    isOutlinePass: boolean,
    pad: number,
    animTick: number,
    motion?: MotionPhaseContext
  ) => void;
  drawHeadAfterBase?: (
    ctx: CanvasRenderingContext2D,
    pal: CharacterPalette,
    isOutlinePass: boolean,
    pad: number,
    animTick: number,
    motion?: MotionPhaseContext
  ) => void;
  traceHeadBase: (ctx: CanvasRenderingContext2D, r: number, pad: number) => void;
  drawHeadOutline: (ctx: CanvasRenderingContext2D, pad: number) => void;
  drawJawAndFaceShading?: (
    ctx: CanvasRenderingContext2D,
    pal: CharacterPalette,
    expression: Expression
  ) => void;
  drawHairAndBeard: (ctx: CanvasRenderingContext2D, pal: CharacterPalette) => void;
  drawAfterEyes?: (
    ctx: CanvasRenderingContext2D,
    nearX: number,
    farX: number,
    eyeY: number,
    pal: CharacterPalette,
    hurt: boolean
  ) => void;
  drawAfterBrows?: (
    ctx: CanvasRenderingContext2D,
    nearX: number,
    farX: number,
    eyeY: number,
    pal: CharacterPalette,
    expression: Expression
  ) => void;
  drawNose?: (ctx: CanvasRenderingContext2D) => void;
  drawBeforeMouth?: (ctx: CanvasRenderingContext2D, pal: CharacterPalette) => void;
  drawHappyMouth?: (ctx: CanvasRenderingContext2D, pal?: CharacterPalette) => void;
  drawCalmOrFierceMouth?: (
    ctx: CanvasRenderingContext2D,
    pal?: CharacterPalette,
    expression?: Expression
  ) => void;

  drawBackLegDetails?: (ctx: CanvasRenderingContext2D, legCtx: LegRenderContext) => void;
  drawFrontLegDetails?: (ctx: CanvasRenderingContext2D, legCtx: LegRenderContext) => void;
  drawOverLegs?: (
    ctx: CanvasRenderingContext2D,
    pelvis: Pt,
    chest: Pt,
    pal: CharacterPalette,
    isOutlinePass: boolean,
    extraPad: number,
    motion?: MotionPhaseContext
  ) => void;
  drawFrontSleeveDetails?: (ctx: CanvasRenderingContext2D, sleeveCtx: FrontSleeveRenderContext) => void;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function solveTwoBone(
  root: Pt,
  target: Pt,
  len1: number,
  len2: number,
  bendSign: number
): { mid: Pt; end: Pt } {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const maxReach = len1 + len2 - 0.5;
  const minReach = Math.abs(len1 - len2) + 0.5;
  let dist = Math.hypot(dx, dy);
  if (dist < 0.001) dist = 0.001;
  const clamped = Math.max(minReach, Math.min(maxReach, dist));
  const ux = dx / dist;
  const uy = dy / dist;
  const cosAngle = (len1 * len1 + clamped * clamped - len2 * len2) / (2 * len1 * clamped);
  const clampedCos = Math.max(-1, Math.min(1, cosAngle));
  const angle = Math.acos(clampedCos);
  const baseAngle = Math.atan2(uy, ux);
  const jointAngle = baseAngle + bendSign * angle;
  return {
    mid: {
      x: root.x + Math.cos(jointAngle) * len1,
      y: root.y + Math.sin(jointAngle) * len1,
    },
    end: {
      x: root.x + ux * clamped,
      y: root.y + uy * clamped,
    },
  };
}

export type PoseOverrideMap = Partial<Record<AnimationId, (ctx: PoseBuildContext) => CharacterPose>>;
