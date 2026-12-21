import { AnimationId, CharacterId } from '../types';
import { CharacterPose, PoseBuildContext, easeOutCubic, lerp, smoothstep } from './artistTypes';
import { CHARACTER_PROFILES } from './profiles';

function walkFootNormalizedX(theta: number): number {
  const twoPi = Math.PI * 2;
  const u = (((theta % twoPi) + twoPi) % twoPi) / twoPi;
  // Stance phase (cos(theta) <= 0, foot grounded): steady nearly linear rearward push to prevent skating
  if (u >= 0.25 && u <= 0.75) {
    const s = (u - 0.25) / 0.5;
    return lerp(1, -1, s * 0.88 + smoothstep(s) * 0.12);
  }
  // Swing phase (cos(theta) > 0, foot lifted): smooth eased arc from -stride to +stride
  const s = u > 0.75 ? (u - 0.75) / 0.5 : (u + 0.25) / 0.5;
  return lerp(-1, 1, smoothstep(s));
}

export function buildPose(charId: CharacterId, animId: AnimationId, f: number, count: number): CharacterPose {
  const profile = CHARACTER_PROFILES[charId];
  const base = profile.getStancePose();
  const posture = profile.posture;
  const crouchY = posture?.crouchPelvisY ?? -33;
  const crouchW = posture?.crouchStanceHalfW ?? 25;
  const strideScale = posture?.walkStrideScale ?? 1;
  const armSwingMul = posture?.walkArmSwingMul ?? 1;
  const jumpPelvisYOff = posture?.jumpPelvisOffset ?? 0;
  const jumpSpread = posture?.jumpSpreadX ?? 0;
  const strikeDY = posture?.strikeYOffset ?? 0;
  const crouchFrontHandX = posture?.crouchFrontHand?.x ?? Math.max(18, base.frontHand.x - 5);
  const crouchFrontHandY = posture?.crouchFrontHand?.y ?? Math.max(base.frontHand.y + 10, -60 + strikeDY * 0.5);
  const crouchBackHandY = posture?.crouchBackHand?.y ?? Math.max(base.backHand.y + 10, -56 + strikeDY * 0.5);
  const crouchBackHandX = posture?.crouchBackHand?.x ?? Math.min(2, base.backHand.x);

  const t = count > 1 ? f / (count - 1) : 0;
  const phase = (f / count) * Math.PI * 2;
  const easeOut = 1 - Math.pow(1 - t, 2.2);
  const ctx: PoseBuildContext = { base, f, count, t, phase };

  const customPose = profile.poseOverrides?.[animId];
  if (customPose) {
    return customPose(ctx);
  }

  switch (animId) {
    case 'idle': {
      const bobAmp = posture?.idleBobAmp ?? 2.05;
      const swayAmp = posture?.idleSwayAmp ?? 1.35;
      const shRoll = posture?.idleShoulderRoll ?? 0.022;
      const headStab = posture?.idleHeadStabilize ?? 0.72;
      const rearLock = posture?.idleRearHandLock ?? 1.0;
      const kneeSpring = posture?.idleKneeSpring ?? 0.85;
      const weightShift = posture?.idleWeightShiftX ?? 0.65;
      const wristRelax = posture?.idleWristRelax ?? 1.0;

      // Phase-0 anchored figure-8 breathing, subtle weight transfer & knee-spring compression so idle[0] === getStancePose()
      const bob = Math.sin(phase) * bobAmp + (1 - Math.cos(phase)) * 0.5 * kneeSpring;
      const sway = (Math.sin(phase) * 0.72 + Math.sin(phase * 2) * 0.28) * swayAmp;
      const microPulse = Math.sin(phase * 2) * 0.45;
      const leanDelta = Math.sin(phase) * 0.024;
      const wristLag = (Math.sin(phase - 0.55) - Math.sin(-0.55)) * wristRelax;

      return {
        ...base,
        pelvis: {
          x: base.pelvis.x + sway * 0.36 * weightShift,
          y: base.pelvis.y + bob,
        },
        torsoLean: base.torsoLean + leanDelta,
        headTilt: base.headTilt - leanDelta * headStab,
        chestTurn: base.chestTurn + Math.sin(phase) * shRoll,
        frontHand: {
          x: base.frontHand.x + sway,
          y: base.frontHand.y + bob * 1.08 + microPulse,
        },
        backHand: {
          x: base.backHand.x - sway * 0.62 * rearLock,
          y: base.backHand.y + bob * (0.45 + 0.56 * rearLock) - microPulse * 0.55 * rearLock,
        },
        frontWristTilt: (base.frontWristTilt ?? 0) + wristLag * 0.036,
        backWristTilt: (base.backWristTilt ?? 0) - wristLag * 0.026 * rearLock,
      };
    }

    case 'walkForward':
    case 'walkBackward': {
      const dir = animId === 'walkForward' ? 1 : -1;
      const p = phase * dir;
      const strideX = 21.5 * strideScale;
      const liftY = posture?.walkLiftY ?? 11.4;
      const walkBobAmp = posture?.walkBobAmp ?? 2.75;
      const leanDelta = dir > 0 ? (posture?.walkLeanFwd ?? 0.095) : (posture?.walkLeanBack ?? -0.055);
      const hipShift = posture?.walkHipShift ?? 2.5;
      const headStab = posture?.walkHeadStabilize ?? 0.65;
      const rearLock = posture?.walkRearHandLock ?? 1.0;
      const kneeDrive = posture?.walkKneeDrive ?? 1.0;
      const centerOff = posture?.walkCenterOffset ?? 3.5;
      const gaitWeight = posture?.walkGaitWeight ?? 1.0;
      const armLag = posture?.walkArmPhaseLag ?? 0.18;

      const ffX = walkFootNormalizedX(p) * strideX + (base.frontFoot.x > 30 ? 3.5 : 0);
      const bfX = walkFootNormalizedX(p + Math.PI) * strideX - (base.backFoot.x < -30 ? 3.5 : 0);
      // Asymmetric heel-to-toe passing lift curve so planted foot anchors cleanly and swing knee drives over
      const liftScale = dir > 0 ? 0.94 + 0.08 * kneeDrive : 0.96;
      const ffLiftPhase = Math.max(0, Math.cos(p));
      const bfLiftPhase = Math.max(0, Math.cos(p + Math.PI));
      const ffY = -Math.pow(ffLiftPhase, 0.72) * liftY * liftScale;
      const bfY = -Math.pow(bfLiftPhase, 0.72) * liftY * liftScale;
      // Subtle ankle pitch during swing/toe-off push while keeping planted feet strictly flat (0)
      const ffPitchSign = Math.sin(p) >= 0 ? -1 : 1;
      const bfPitchSign = Math.sin(p + Math.PI) >= 0 ? -1 : 1;
      const frontFootTilt = ffY < -0.5 ? ffPitchSign * Math.min(0.18, (-ffY / Math.max(1, liftY)) * 0.16) : 0;
      const backFootTilt = bfY < -0.5 ? bfPitchSign * Math.min(0.18, (-bfY / Math.max(1, liftY)) * 0.16) : 0;
      const bob = Math.pow(Math.abs(Math.sin(p)), 1.18) * walkBobAmp * gaitWeight;
      const stridePelvisRock = Math.sin(p * 2) * 0.65 * kneeDrive;
      const armSwing = Math.cos(p - armLag * dir) * 5.8 * armSwingMul;
      const counterTurn = -Math.sin(p) * 0.072;

      return {
        ...base,
        pelvis: {
          x: base.pelvis.x + (dir > 0 ? hipShift : -hipShift * 0.92) + stridePelvisRock,
          y: base.pelvis.y + bob - 0.85 * gaitWeight,
        },
        torsoLean: base.torsoLean + leanDelta,
        headTilt: base.headTilt - leanDelta * headStab,
        chestTurn: base.chestTurn + counterTurn,
        frontFoot: { x: ffX + centerOff, y: ffY },
        backFoot: { x: bfX - centerOff, y: bfY },
        frontFootTilt,
        backFootTilt,
        frontHand: {
          x: base.frontHand.x + armSwing,
          y: base.frontHand.y + bob * 0.88 + Math.sin(p - armLag * dir) * 1.45,
        },
        backHand: {
          x: Math.max(Math.min(-24, base.backHand.x - 6), base.backHand.x - armSwing * rearLock),
          y: base.backHand.y + bob * (0.45 + 0.45 * rearLock) - Math.sin(p - armLag * dir) * 1.1 * rearLock,
        },
        frontWristTilt: (base.frontWristTilt ?? 0) + Math.cos(p - armLag * dir) * 0.045,
        backWristTilt: (base.backWristTilt ?? 0) - Math.cos(p - armLag * dir) * 0.032 * rearLock,
      };
    }

    case 'crouchDown':
    case 'crouchUp': {
      const k = animId === 'crouchDown' ? lerp(0.45, 1, t) : lerp(0.85, 0.25, t);
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 2 * k, y: lerp(base.pelvis.y, crouchY, k) },
        torsoLean: base.torsoLean + 0.21 * k,
        headTilt: base.headTilt - 0.08 * k,
        chestTurn: base.chestTurn * lerp(1, 0.86, k),
        frontHand: { x: lerp(base.frontHand.x, crouchFrontHandX, k), y: lerp(base.frontHand.y, crouchFrontHandY, k) },
        backHand: { x: lerp(base.backHand.x, crouchBackHandX, k), y: lerp(base.backHand.y, crouchBackHandY, k) },
        frontWristTilt: lerp(base.frontWristTilt ?? 0, posture?.crouchWristTiltFront ?? (base.frontWristTilt ?? 0), k),
        backWristTilt: lerp(base.backWristTilt ?? 0, posture?.crouchWristTiltBack ?? (base.backWristTilt ?? 0), k),
        frontFoot: { x: lerp(base.frontFoot.x, crouchW, k), y: 0 },
        backFoot: { x: lerp(base.backFoot.x, -crouchW, k), y: 0 },
      };
    }

    case 'crouchIdle': {
      const bob = Math.sin(phase) * 1.45;
      const sway = Math.sin(phase) * 0.9;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 2 + sway * 0.35, y: crouchY + bob },
        torsoLean: base.torsoLean + 0.21 + Math.sin(phase) * 0.014,
        headTilt: base.headTilt - 0.07 - Math.sin(phase) * 0.01,
        chestTurn: base.chestTurn * 0.88 + Math.sin(phase) * 0.016,
        frontHand: { x: crouchFrontHandX + sway * 0.8, y: crouchFrontHandY + bob * 1.05 },
        backHand: { x: crouchBackHandX - sway * 0.45, y: crouchBackHandY + bob * 0.85 },
        frontWristTilt: (posture?.crouchWristTiltFront ?? base.frontWristTilt ?? 0) + Math.sin(phase) * 0.024,
        backWristTilt: (posture?.crouchWristTiltBack ?? base.backWristTilt ?? 0) - Math.sin(phase) * 0.018,
        frontFoot: { x: crouchW, y: 0 },
        backFoot: { x: -crouchW, y: 0 },
      };
    }

    case 'neutralJump': {
      const tucked = f === 1;
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: 0, y: -87 },
        torsoLean: tucked ? 0.22 : 0.08,
        frontHand: tucked ? { x: 40, y: -85 } : { x: 29, y: -161 },
        backHand: tucked ? { x: 5, y: -77 } : { x: 6, y: -143 },
        frontFoot: tucked ? { x: 2, y: -51 } : { x: 12, y: -55 },
        backFoot: tucked ? { x: -10, y: -48 } : { x: -13, y: -6 },
        frontFootTilt: 0.8,
        backFootTilt: 0.9,
      };
    }
    case 'forwardJump':
    case 'backwardJump':
    case 'jumpAscent': {
      const jFH = posture?.jumpFrontHand ?? { x: 32, y: -116 };
      const jBH = posture?.jumpBackHand ?? { x: -20, y: -104 };
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: 1, y: -74 + jumpPelvisYOff - f * 3 },
        torsoLean: 0.19,
        headTilt: -0.05,
        chestTurn: base.chestTurn * 0.85,
        frontHand: { x: jFH.x + 2, y: jFH.y - 6 + jumpPelvisYOff * 0.5 },
        backHand: { x: jBH.x, y: jBH.y - 2 + jumpPelvisYOff * 0.5 },
        frontWristTilt: -0.14,
        backWristTilt: 0.14,
        handOpenFront: base.handOpenFront ?? false,
        handOpenBack: posture?.guardHandFollow ? base.handOpenBack ?? false : base.handOpenBack ?? false,
        openHandWorldAligned: false,
        frontFoot: { x: 22 + jumpSpread, y: -27 },
        backFoot: { x: -20 - jumpSpread, y: -11 },
        frontFootTilt: 0.14,
        backFootTilt: 0.22,
        expression: 'fierce',
      };
    }

    case 'jumpApex': {
      const jFH = posture?.jumpFrontHand ?? { x: 30, y: -103 };
      const jBH = posture?.jumpBackHand ?? { x: -21, y: -96 };
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: 0, y: -74 + jumpPelvisYOff },
        torsoLean: 0.24,
        headTilt: -0.04,
        chestTurn: base.chestTurn * 0.72,
        frontHand: { x: jFH.x, y: jFH.y + 4 + jumpPelvisYOff * 0.5 },
        backHand: { x: jBH.x - 1, y: jBH.y + 4 + jumpPelvisYOff * 0.5 },
        frontWristTilt: -0.12,
        backWristTilt: 0.12,
        handOpenFront: base.handOpenFront ?? false,
        handOpenBack: posture?.guardHandFollow ? base.handOpenBack ?? false : base.handOpenBack ?? false,
        openHandWorldAligned: false,
        frontFoot: { x: 23 + jumpSpread, y: -37 },
        backFoot: { x: -19 - jumpSpread, y: -30 },
        frontFootTilt: 0.2,
        backFootTilt: 0.26,
        expression: 'fierce',
      };
    }

    case 'jumpDescent': {
      const jFH = posture?.jumpFrontHand ?? { x: 28, y: -99 };
      const jBH = posture?.jumpBackHand ?? { x: -21, y: -105 };
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: 0, y: -67 + jumpPelvisYOff + f * 3 },
        torsoLean: 0.10,
        headTilt: 0.04,
        frontHand: { x: jFH.x - 2, y: jFH.y + 7 + jumpPelvisYOff * 0.5 },
        backHand: { x: jBH.x - 1, y: jBH.y - 3 + jumpPelvisYOff * 0.5 },
        frontWristTilt: -0.08,
        backWristTilt: 0.12,
        handOpenFront: base.handOpenFront ?? false,
        handOpenBack: posture?.guardHandFollow ? base.handOpenBack ?? false : base.handOpenBack ?? false,
        openHandWorldAligned: false,
        frontFoot: { x: 20 + jumpSpread, y: -16 },
        backFoot: { x: -20 - jumpSpread, y: -12 },
        frontFootTilt: 0.08,
        backFootTilt: 0.12,
        expression: 'calm',
      };
    }

    case 'backwardJumpLand':
    case 'jumpLand': {
      const squish = f === 0 ? 1 : 0.36;
      return {
        ...base,
        pelvis: { x: base.pelvis.x, y: lerp(base.pelvis.y, -37, squish) },
        torsoLean: base.torsoLean + 0.24 * squish,
        headTilt: base.headTilt - 0.06 * squish,
        frontHand: { x: base.frontHand.x + 7 * squish, y: lerp(base.frontHand.y, -62 + strikeDY * 0.4, squish) },
        backHand: { x: base.backHand.x - 7 * squish, y: lerp(base.backHand.y, -62 + strikeDY * 0.4, squish) },
        frontWristTilt: lerp(base.frontWristTilt ?? 0, -0.12, squish),
        frontFoot: { x: Math.max(base.frontFoot.x, 32), y: 0 },
        backFoot: { x: Math.min(base.backFoot.x, -32), y: 0 },
        frontFootTilt: 0,
        backFootTilt: 0,
      };
    }

    case 'wallJump': {
      const spin = f === 1 ? 0.38 : f === 2 ? 0.16 : -0.18;
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: 2, y: -70 + jumpPelvisYOff * 0.4 },
        torsoLean: 0.32,
        headTilt: -0.08,
        bodySpin: spin,
        frontHand: { x: 38, y: -108 + jumpPelvisYOff * 0.3 },
        backHand: { x: -26, y: -92 + jumpPelvisYOff * 0.3 },
        frontWristTilt: -0.16,
        backWristTilt: 0.16,
        openHandWorldAligned: false,
        frontFoot: { x: 27 + jumpSpread * 0.5, y: -34 },
        backFoot: { x: -24 - jumpSpread * 0.5, y: -16 },
        frontFootTilt: 0.22,
        backFootTilt: 0.28,
        expression: 'shout',
        smear: { kind: 'aura', x: -11, y: -58, radius: 36, angle: 0, intensity: 0.82 },
      };
    }

    case 'forwardAttack1L':
    case 'attack1L': {
      const ext = f === 1 ? 1 : f === 2 ? 0.85 : f === 0 ? -0.22 : 0.2;
      const pLean = posture?.punchLeanMul ?? 1;
      const jabTargetX = Math.min(76, Math.max(68, base.frontHand.x + 12));
      const guardBack = posture?.guardHandFollow
        ? { x: Math.max(-16, base.backHand.x - 3), y: Math.min(base.backHand.y + 4, -77 + strikeDY) }
        : { x: Math.max(-16, base.backHand.x - 3), y: Math.min(base.backHand.y, -79 + strikeDY) };
      return {
        ...base,
        pelvis: { x: base.pelvis.x + ext * 6.5, y: base.pelvis.y + 1 },
        torsoLean: base.torsoLean + ext * 0.19 * pLean,
        chestTurn: Math.min(0.88, base.chestTurn + Math.max(0, ext) * 0.26),
        frontHand: {
          x: lerp(Math.max(18, base.frontHand.x - 5), jabTargetX, Math.max(0, ext)),
          y: lerp(Math.min(base.frontHand.y, -85 + strikeDY), -99 + strikeDY, Math.max(0, ext)),
        },
        backHand: guardBack,
        frontWristTilt: ext > 0.45 ? 0.06 : base.frontWristTilt,
        backWristTilt: ext > 0.45 ? 0.14 : base.backWristTilt,
        frontElbowBend: posture?.attackFrontElbowBend ?? 1,
        backElbowBend: 1,
        handOpenFront: posture?.strike1LOpenFront ?? false,
        handOpenBack: posture?.guardHandFollow ? base.handOpenBack ?? false : false,
        openHandWorldAligned: false,
        expression: f === 1 ? 'fierce' : base.expression,
        smear:
          f === 1
            ? { kind: 'punch', x: jabTargetX - 3, y: -99 + strikeDY, radius: 24, angle: -0.02, intensity: 0.82 }
            : undefined,
      };
    }

    case 'attack1M': {
      const ext = f === 0 ? -0.26 : f === 1 ? 0.54 : f === 2 ? 1 : f === 3 ? 0.7 : 0.15;
      const pLean = posture?.punchLeanMul ?? 1;
      const guardLead = posture?.guardHandFollow
        ? { x: Math.max(10, base.frontHand.x * 0.30), y: Math.min(base.frontHand.y + 6, -80 + strikeDY) }
        : { x: 8, y: -86 + strikeDY };
      return {
        ...base,
        pelvis: { x: base.pelvis.x + ext * 8.5, y: base.pelvis.y + 2 },
        torsoLean: base.torsoLean + ext * 0.25 * pLean,
        chestTurn: 0.90 * Math.max(0, ext),
        backHand: {
          x: lerp(base.backHand.x, 72, Math.max(0, ext)),
          y: lerp(Math.min(base.backHand.y, -80 + strikeDY), -96 + strikeDY, Math.max(0, ext)),
        },
        frontHand: guardLead,
        frontWristTilt: ext > 0.4 ? -0.14 : base.frontWristTilt,
        backWristTilt: ext > 0.4 ? 0.06 : base.backWristTilt,
        frontElbowBend: 1,
        backElbowBend: 1,
        handOpenFront: posture?.guardHandFollow ? base.handOpenFront ?? false : false,
        handOpenBack: posture?.strike1MOpenBack ?? false,
        openHandWorldAligned: false,
        frontFoot: { x: base.frontFoot.x + 6 * Math.max(0, ext), y: 0 },
        backFootTilt: Math.max(0, ext) * 0.12,
        expression: f >= 1 && f <= 3 ? 'shout' : base.expression,
        smear: f === 2 ? { kind: 'punch', x: 70, y: -96 + strikeDY, radius: 30, angle: 0, intensity: 0.94 } : undefined,
      };
    }

    case 'forwardAttack1H':
    case 'attack1H': {
      const ext = f <= 1 ? -0.35 : f === 2 ? 1.0 : f === 3 ? 1.0 : f === 4 ? 0.55 : 0.1;
      const pLean = posture?.punchLeanMul ?? 1;
      const guardBack = posture?.guardHandFollow
        ? { x: Math.min(-6, base.backHand.x - 16), y: Math.min(base.backHand.y + 4, -80 + strikeDY) }
        : { x: -18, y: -82 + strikeDY };
      return {
        ...base,
        pelvis: { x: base.pelvis.x + ext * 12, y: base.pelvis.y + (ext > 0 ? 4 : -1) },
        torsoLean: base.torsoLean + ext * 0.35 * pLean,
        headTilt: base.headTilt - Math.max(0, ext) * 0.06,
        chestTurn: 0.96 * Math.max(0, ext),
        frontHand: {
          x: lerp(base.frontHand.x - 14, 77, Math.max(0, ext)),
          y: lerp(Math.min(base.frontHand.y, -84 + strikeDY), -98 + strikeDY, Math.max(0, ext)),
        },
        backHand: guardBack,
        frontWristTilt: ext > 0.5 ? 0.08 : base.frontWristTilt,
        backWristTilt: ext > 0.5 ? 0.14 : base.backWristTilt,
        frontElbowBend: posture?.attackFrontElbowBend ?? 1,
        backElbowBend: 1,
        handOpenFront: posture?.strike1HOpenFront ?? false,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: base.frontFoot.x + 12 * Math.max(0, ext), y: 0 },
        backFoot: { x: base.backFoot.x - 4, y: 0 },
        backFootTilt: Math.max(0, ext) * 0.16,
        expression: f >= 2 && f <= 4 ? 'shout' : 'fierce',
        smear: f === 2 || f === 3 ? { kind: 'punch', x: 75, y: -98 + strikeDY, radius: 38, angle: 0, intensity: 1.0 } : undefined,
      };
    }

    case 'attack2L': {
      const ext = f === 1 ? 1 : f === 2 ? 0.76 : 0.14;
      const kLean = posture?.kickLeanMul ?? 1;
      const kY = posture?.kickHeightOffset ?? 0;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 2, y: base.pelvis.y + 1 },
        torsoLean: -0.11 * ext * kLean,
        headTilt: 0.04 * ext,
        frontFoot: { x: lerp(base.frontFoot.x, 64, ext), y: lerp(0, -49 + kY * 0.6, ext) },
        frontFootTilt: -0.06 * ext,
        backFoot: { x: -12, y: 0 },
        frontHand: posture?.guardHandFollow
          ? { x: Math.max(16, base.frontHand.x * 0.50), y: Math.min(base.frontHand.y + 6, -84 + strikeDY) }
          : { x: 18, y: -90 + strikeDY },
        backHand: posture?.guardHandFollow
          ? { x: Math.min(-8, base.backHand.x - 10), y: Math.min(base.backHand.y + 6, -82 + strikeDY) }
          : { x: -18, y: -88 + strikeDY },
        frontWristTilt: -0.10,
        backWristTilt: 0.12,
        frontElbowBend: 1,
        backElbowBend: 1,
        handOpenFront: posture?.guardHandFollow ? base.handOpenFront ?? false : false,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: 'fierce',
        smear: f === 1 ? { kind: 'kick', x: 60, y: -49 + kY * 0.6, radius: 25, angle: 0.08, intensity: 0.82 } : undefined,
      };
    }

    case 'forwardAttack2M':
    case 'attack2M': {
      const ext = f === 0 ? -0.14 : f === 1 ? 0.64 : f === 2 ? 1 : f === 3 ? 0.72 : 0.14;
      const kLean = posture?.kickLeanMul ?? 1;
      const kY = posture?.kickHeightOffset ?? 0;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 4 * Math.max(0, ext), y: base.pelvis.y + 1 },
        torsoLean: -0.28 * Math.max(0, ext) * kLean,
        headTilt: 0.06 * Math.max(0, ext),
        frontFoot: { x: lerp(base.frontFoot.x, 73, Math.max(0, ext)), y: lerp(0, -80 + kY, Math.max(0, ext)) },
        frontFootTilt: -0.14 * Math.max(0, ext),
        backFoot: { x: -13, y: 0 },
        frontHand: posture?.guardHandFollow
          ? { x: Math.max(12, base.frontHand.x * 0.45), y: Math.min(base.frontHand.y + 4, -84 + strikeDY) }
          : { x: 14, y: -94 + strikeDY },
        backHand: { x: -24, y: -88 + strikeDY },
        frontWristTilt: -0.12,
        backWristTilt: 0.14,
        frontElbowBend: 1,
        backElbowBend: 1,
        handOpenFront: posture?.guardHandFollow ? base.handOpenFront ?? false : false,
        handOpenBack: false,
        expression: f >= 1 && f <= 3 ? 'shout' : 'fierce',
        smear: f === 2 ? { kind: 'kick', x: 71, y: -80 + kY, radius: 33, angle: -0.16, intensity: 0.96 } : undefined,
      };
    }

    case 'forwardAttack2H':
    case 'attack2H': {
      const ext = f <= 1 ? -0.24 : f === 2 ? 0.96 : f === 3 ? 1.0 : f === 4 ? 0.56 : 0.1;
      const kLean = posture?.kickLeanMul ?? 1;
      const kY = (posture?.kickHeightOffset ?? 0) * 1.4;
      return {
        ...base,
        pelvis: { x: base.pelvis.x + 4 * Math.max(0, ext), y: lerp(base.pelvis.y, -38, Math.max(0, ext)) },
        torsoLean: -0.36 * Math.max(0, ext) * kLean,
        headTilt: 0.08 * Math.max(0, ext),
        frontFoot: { x: lerp(base.frontFoot.x, 73.5, Math.max(0, ext)), y: lerp(0, -15 + kY, Math.max(0, ext)) },
        frontFootTilt: 0.16 * Math.max(0, ext),
        backFoot: { x: -18, y: 0 },
        frontHand: { x: 10, y: -70 + strikeDY * 0.5 },
        backHand: { x: -26, y: -62 + strikeDY * 0.5 },
        frontWristTilt: -0.14,
        backWristTilt: 0.16,
        frontElbowBend: 1,
        backElbowBend: 1,
        handOpenFront: posture?.guardHandFollow ? base.handOpenFront ?? false : false,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: f >= 2 && f <= 4 ? 'shout' : 'fierce',
        smear: f === 2 || f === 3 ? { kind: 'kick', x: 70, y: -21 + kY, radius: 38, angle: 0.14, intensity: 1.0 } : undefined,
      };
    }

    case 'crouchAttack1M':
    case 'crouchAttack1H':
    case 'crouchAttack1': {
      const ext = f === 1 ? 1 : f === 2 ? 0.72 : 0.12;
      return {
        ...base,
        pelvis: { x: base.pelvis.x + 4 * ext, y: crouchY },
        torsoLean: lerp(0.22, 0.34, ext),
        chestTurn: Math.min(0.88, base.chestTurn + 0.26 * ext),
        frontHand: { x: lerp(24, 64, ext), y: -62 + strikeDY * 0.5 },
        backHand: { x: posture?.guardHandFollow ? crouchBackHandX - 8 : -12, y: crouchBackHandY },
        frontWristTilt: ext > 0.4 ? 0.08 : base.frontWristTilt,
        backWristTilt: 0.14,
        frontElbowBend: posture?.attackFrontElbowBend ?? 1,
        backElbowBend: 1,
        handOpenFront: posture?.crouch1OpenFront ?? false,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: crouchW + 2 * ext, y: 0 },
        backFoot: { x: -crouchW - ext, y: 0 },
        expression: 'fierce',
        smear:
          f === 1 || f === 2
            ? { kind: 'punch', x: lerp(54, 60, ext), y: -62 + strikeDY * 0.5, radius: 24, angle: 0, intensity: f === 1 ? 0.88 : 0.48 }
            : undefined,
      };
    }

    case 'crouchAttack2L':
    case 'crouchAttack2M':
    case 'crouchAttack2': {
      const ext = f === 1 ? 0.72 : f === 2 ? 1.0 : f === 3 ? 0.7 : 0.15;
      return {
        ...base,
        pelvis: { x: base.pelvis.x + 5 * ext, y: Math.min(-28, crouchY + 5) },
        torsoLean: -0.26 * ext,
        headTilt: 0.06 * ext,
        chestTurn: -0.16 * ext,
        frontFoot: { x: lerp(crouchW, 73.5, ext), y: -6 * ext },
        frontFootTilt: 0.18 * ext,
        backFoot: { x: -Math.max(20, crouchW - 4), y: 0 },
        frontHand: { x: 14, y: -52 + strikeDY * 0.4 },
        backHand: { x: -25, y: -42 + strikeDY * 0.4 },
        frontWristTilt: -0.12,
        backWristTilt: 0.16,
        frontElbowBend: 1,
        backElbowBend: 1,
        handOpenFront: posture?.guardHandFollow ? base.handOpenFront ?? false : false,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: 'shout',
        smear: f === 2 ? { kind: 'kick', x: 70, y: -12, radius: 34, angle: 0.10, intensity: 0.96 } : undefined,
      };
    }

    case 'forwardAirAttack1':
    case 'forwardAirAttack1M':
    case 'forwardAirAttack1H':
    case 'airAttack1M':
    case 'airAttack1H':
    case 'airAttack1': {
      const ext = f >= 1 && f <= 2 ? 1 : 0.3;
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: 2 * ext, y: -71 + jumpPelvisYOff * 0.4 },
        torsoLean: 0.35 * ext,
        headTilt: -0.08 * ext,
        chestTurn: 0.72 * ext,
        frontHand: { x: lerp(22, 67, ext), y: -80 + strikeDY * 0.5 },
        backHand: { x: -20, y: -90 + strikeDY * 0.5 },
        frontWristTilt: 0.16 * ext,
        backWristTilt: 0.16,
        frontElbowBend: posture?.attackFrontElbowBend ?? 1,
        backElbowBend: 1,
        handOpenFront: posture?.air1OpenFront ?? false,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 20 + jumpSpread, y: -33 },
        backFoot: { x: -24 - jumpSpread, y: -22 },
        frontFootTilt: 0.12,
        backFootTilt: 0.18,
        expression: 'shout',
        smear: f === 1 || f === 2 ? { kind: 'punch', x: 63, y: -80 + strikeDY * 0.5, radius: 30, angle: 0.24, intensity: 0.96 } : undefined,
      };
    }

    case 'airAttack2M':
    case 'airAttack2H':
    case 'forwardAirAttack2':
    case 'forwardAirAttack2M':
    case 'forwardAirAttack2H':
    case 'stompKick':
    case 'airAttack2': {
      const ext = f >= 1 && f <= 2 ? 1 : 0.3;
      const kY = (posture?.kickHeightOffset ?? 0) * 0.8;
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: -4, y: -70 + jumpPelvisYOff * 0.4 },
        torsoLean: -0.30 * ext * (posture?.kickLeanMul ?? 1),
        headTilt: 0.08 * ext,
        chestTurn: 0.38 * ext,
        frontFoot: { x: lerp(20, 72, ext), y: lerp(-32, -51 + kY, ext) },
        frontFootTilt: 0.14 * ext,
        backFoot: { x: -22 - jumpSpread, y: -34 },
        frontHand: { x: 15, y: -94 + strikeDY * 0.4 },
        backHand: { x: -24, y: -89 + strikeDY * 0.4 },
        frontWristTilt: -0.1,
        backWristTilt: 0.15,
        frontKneeBias: -1,
        backKneeBias: -1,
        handOpenFront: posture?.guardHandFollow ? base.handOpenFront ?? false : false,
        handOpenBack: false,
        expression: 'shout',
        smear: f === 1 || f === 2 ? { kind: 'kick', x: 68, y: -51 + kY, radius: 34, angle: 0.26, intensity: 0.98 } : undefined,
      };
    }

    case 'special1':
      return profile.buildSpecial1Pose ? profile.buildSpecial1Pose(ctx) : base;

    case 'special2':
      return profile.buildSpecial2Pose ? profile.buildSpecial2Pose(ctx) : base;

    case 'blockStand': {
      const brace = f === 1 ? 1 : 0.46;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 4.5 * brace, y: base.pelvis.y + 3.0 + 1.2 * brace },
        torsoLean: -0.05 - 0.04 * brace,
        headTilt: 0.06 * brace,
        chestTurn: 0.14,
        frontHand: posture?.blockFrontHand ?? { x: 26, y: -102 + strikeDY },
        backHand: posture?.blockBackHand ?? { x: 14, y: -86 + strikeDY },
        frontWristTilt: -0.18,
        backWristTilt: 0.16,
        frontElbowBend: 1,
        backElbowBend: 1,
        handOpenFront: posture?.blockFrontHandOpen ?? false,
        handOpenBack: posture?.blockBackHandOpen ?? false,
        openHandWorldAligned: false,
        frontFoot: { x: Math.max(22, base.frontFoot.x - 5), y: 0 },
        backFoot: { x: Math.min(-28, base.backFoot.x + 4), y: 0 },
        expression: 'fierce',
      };
    }

    case 'blockCrouch': {
      const brace = f === 1 ? 1 : 0.46;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 4.5 * brace, y: crouchY },
        torsoLean: 0.14,
        headTilt: 0.06 * brace,
        chestTurn: 0.14,
        frontHand: posture?.blockCrouchFrontHand ?? { x: 26, y: -68 + strikeDY * 0.5 },
        backHand: posture?.blockCrouchBackHand ?? { x: 12, y: -54 + strikeDY * 0.5 },
        frontWristTilt: -0.16,
        backWristTilt: 0.14,
        frontElbowBend: 1,
        backElbowBend: 1,
        handOpenFront: posture?.blockFrontHandOpen ?? false,
        handOpenBack: posture?.blockBackHandOpen ?? false,
        openHandWorldAligned: false,
        frontFoot: { x: crouchW - 2, y: 0 },
        backFoot: { x: -crouchW, y: 0 },
        expression: 'fierce',
      };
    }

    case 'hitstun': {
      const recoil = f === 0 ? 0.86 : f === 1 ? 1.08 : 0.46;
      return {
        ...base,
        pelvis: { x: -8.5 * recoil, y: base.pelvis.y + 4 },
        torsoLean: -0.35 * recoil,
        headTilt: -0.32 * recoil,
        chestTurn: -0.28 * recoil,
        frontHand: { x: 8 + recoil * 5, y: -104 + recoil * 3 },
        backHand: { x: -26 - recoil * 2, y: -88 },
        frontWristTilt: -0.22 * recoil,
        backWristTilt: 0.18 * recoil,
        handOpenFront: true,
        handOpenBack: f === 1,
        frontFoot: { x: Math.max(18, base.frontFoot.x * 0.62) + recoil * 2, y: 0 },
        backFoot: { x: -26 - recoil * 2, y: 0 },
        expression: 'hurt',
      };
    }

    case 'knockout':
    case 'knockdown': {
      if (f === 0) {
        return {
          ...base,
          groundFeet: false,
          pelvis: { x: -2, y: -62 },
          torsoLean: -0.44,
          headTilt: -0.22,
          bodySpin: -0.38,
          frontHand: { x: 8, y: -102 },
          backHand: { x: -20, y: -90 },
          frontWristTilt: -0.22,
          backWristTilt: 0.2,
          handOpenFront: true,
          handOpenBack: false,
          openHandWorldAligned: false,
          frontFoot: { x: 26, y: -34 },
          backFoot: { x: 10, y: -16 },
          frontFootTilt: 0.24,
          backFootTilt: 0.30,
          expression: 'hurt',
        };
      }
      if (f === 1) {
        return {
          ...base,
          groundFeet: false,
          pelvis: { x: 9, y: -44 },
          torsoLean: -0.44,
          headTilt: -0.16,
          bodySpin: -0.80,
          frontHand: { x: 6, y: -66 },
          backHand: { x: -12, y: -54 },
          frontWristTilt: -0.24,
          backWristTilt: 0.2,
          handOpenFront: true,
          handOpenBack: true,
          openHandWorldAligned: false,
          frontFoot: { x: 38, y: -24 },
          backFoot: { x: 26, y: -12 },
          frontFootTilt: 0.28,
          backFootTilt: 0.32,
          expression: 'hurt',
        };
      }
      const bounce = f === 2 ? -5 : 0;
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: 4, y: -36 + bounce },
        torsoLean: -0.24,
        headTilt: -0.14,
        bodySpin: -0.84,
        frontHand: { x: -12, y: -44 + bounce },
        backHand: { x: -18, y: -38 + bounce },
        frontWristTilt: -0.2,
        backWristTilt: 0.18,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: false,
        frontFoot: { x: 30, y: -22 + bounce },
        backFoot: { x: 20, y: -16 + bounce },
        frontFootTilt: 0.22,
        backFootTilt: 0.26,
        expression: 'hurt',
      };
    }

    case 'wakeup': {
      const k = easeOut;
      return {
        ...base,
        pelvis: { x: lerp(-10, base.pelvis.x, k), y: lerp(-25, base.pelvis.y, k) },
        torsoLean: lerp(0.42, base.torsoLean, k),
        headTilt: lerp(0.14, base.headTilt, k),
        chestTurn: lerp(base.chestTurn * 0.4, base.chestTurn, k),
        frontHand: { x: lerp(22, base.frontHand.x, k), y: lerp(-36, base.frontHand.y, k) },
        backHand: { x: lerp(-18, base.backHand.x, k), y: lerp(-22, base.backHand.y, k) },
        frontWristTilt: lerp(0.18, base.frontWristTilt ?? 0, k),
        backWristTilt: lerp(-0.16, base.backWristTilt ?? 0, k),
        handOpenFront: t < 0.65 ? true : base.handOpenFront,
        handOpenBack: t < 0.65 ? false : base.handOpenBack,
        openHandWorldAligned: t < 0.65 ? false : base.openHandWorldAligned,
        frontFoot: { x: lerp(18, base.frontFoot.x, k), y: 0 },
        backFoot: { x: lerp(-24, base.backFoot.x, k), y: 0 },
        expression: 'fierce',
      };
    }

    case 'intro': {
      if (profile.buildIntroPose) return profile.buildIntroPose(ctx);
      const k = smoothstep(Math.min(1, t * 1.18));
      return {
        ...base,
        pelvis: { x: lerp(base.pelvis.x - 4, base.pelvis.x, k), y: lerp(base.pelvis.y + 3, base.pelvis.y, k) },
        torsoLean: lerp(base.torsoLean - 0.05, base.torsoLean, k),
        headTilt: lerp(base.headTilt + 0.04, base.headTilt, k),
        chestTurn: lerp(base.chestTurn * 0.65, base.chestTurn, k),
        frontHand: { x: lerp(base.frontHand.x - 10, base.frontHand.x, k), y: lerp(base.frontHand.y + 8, base.frontHand.y, k) },
        backHand: { x: lerp(base.backHand.x - 4, base.backHand.x, k), y: lerp(base.backHand.y + 6, base.backHand.y, k) },
      };
    }

    case 'victoryIntro':
      return profile.buildVictoryIntroPose ? profile.buildVictoryIntroPose(ctx) : base;

    case 'victoryAction':
      return profile.buildVictoryActionPose ? profile.buildVictoryActionPose(ctx) : base;

    case 'victoryHold': {
      const breath = Math.sin(phase);
      const holdPose = profile.buildVictoryHoldPose ? profile.buildVictoryHoldPose(ctx, breath) : base;
      return {
        ...holdPose,
        chestTurn: holdPose.chestTurn + breath * 0.014,
        headTilt: holdPose.headTilt - breath * 0.010,
        frontWristTilt: (holdPose.frontWristTilt ?? 0) + breath * 0.018,
        backWristTilt: (holdPose.backWristTilt ?? 0) - breath * 0.012,
      };
    }

    case 'victory2':
    case 'victory': {
      const smoothLift = easeOutCubic(Math.min(1, t * 1.45));
      return profile.buildVictoryPose ? profile.buildVictoryPose(ctx, smoothLift) : base;
    }

    case 'defeat':
      return {
        ...base,
        pelvis: { x: -5, y: -30 },
        torsoLean: 0.44,
        headTilt: 0.24,
        chestTurn: 0.12,
        frontHand: { x: 15, y: -27 },
        backHand: { x: -17, y: -25 },
        frontWristTilt: 0.14,
        backWristTilt: -0.1,
        handOpenFront: true,
        handOpenBack: true,
        frontFoot: { x: 20, y: 0 },
        backFoot: { x: -24, y: 0 },
        expression: 'hurt',
      };
  }
  return base;
}
