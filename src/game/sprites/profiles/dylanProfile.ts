import { drawStandardSneakerShoe } from '../artistPrimitives';
import { CharacterSpriteProfile, lerp } from '../artistTypes';

export const dylanProfile: CharacterSpriteProfile = {
  id: 'dylan',
  palette: {
    outline: '#220C18',
    outerOutline: '#260822',
    skin: '#F6B16E',
    skinShadow: '#CC8044',
    skinDeepShadow: '#A45E2E',
    skinHighlight: '#FFD29E',
    hair: '#FCDD7B',
    hairShadow: '#BD861D',
    hairHighlight: '#FFF4C2',
    hairUndercut: '#7A4E24',
    shirt: '#E9EDEE',
    shirtShadow: '#C1CCD4',
    shirtDeepShadow: '#9EACB8',
    shirtHighlight: '#FFFFFF',
    chestHighlightAlpha: 0.92,
    leadLimbHighlight: true,
    pants: '#8E5E35',
    pantsShadow: '#653D1E',
    pantsDeepShadow: '#4D2C13',
    pantsHighlight: '#AF7A4B',
    warmBounce: '#F0BC8E',
    belt: '#4B2410',
    buckle: '#E8B84B',
    shoe: '#FAF4DE',
    shoeAccent: '#6D4525',
    accent: '#FBBF24',
    eyeColor: '#195E46',
    torsoW: 17.0,
    shoulderW: 37.5,
    bellyBulge: 0.4,
    torsoH: 39,
    armThick: 10.6,
    legThick: 12.6,
    headR: 17,
    scaleY: 0.96,
  },
  rig: {
    headScale: 0.95,
    legSeg: 40,
    armSeg: 26,
    neckLengthMul: 0.72,
    headOffsetX: 2.6,
    shoulderDrop: 2.0,
    hairTopExtent: 26.5,
    hipBridge: {
      crotchDrop: 13.0,
      fullness: 1.05,
      foldIntensity: 1.08,
    },
    limbCurvature: {
      forearmBulge: 0.72,
      thighOutBulge: 1.80,
    },
  },
  posture: {
    crouchPelvisY: -32,
    crouchStanceHalfW: 26,
    crouchFrontHand: { x: 40, y: -60 },
    crouchBackHand: { x: 10, y: -62 },
    crouchWristTiltFront: -0.15,
    crouchWristTiltBack: 0.22,
    blockFrontHand: { x: 28, y: -100 },
    blockBackHand: { x: 14, y: -86 },
    blockCrouchFrontHand: { x: 28, y: -66 },
    blockCrouchBackHand: { x: 12, y: -58 },
    jumpFrontHand: { x: 30, y: -108 },
    jumpBackHand: { x: -16, y: -102 },
    strikeYOffset: 3,
    walkStrideScale: 1.0,
    walkArmSwingMul: 0.65,
    idleBobAmp: 1.95,
    idleSwayAmp: 1.3,
    idleShoulderRoll: 0.025,
    idleHeadStabilize: 0.85,
    idleRearHandLock: 0.90,
    idleKneeSpring: 0.90,
    idleWeightShiftX: 0.65,
    idleWristRelax: 0.75,
    walkLiftY: 11.8,
    walkBobAmp: 2.55,
    walkLeanFwd: 0.105,
    walkLeanBack: -0.055,
    walkHipShift: 2.6,
    walkHeadStabilize: 0.80,
    walkRearHandLock: 0.86,
    walkKneeDrive: 1.06,
    walkCenterOffset: 2.0,
    walkGaitWeight: 0.96,
    walkArmPhaseLag: 0.14,
    guardHandFollow: true,
    punchLeanMul: 1.08,
    kickLeanMul: 1.05,
    kickHeightOffset: -4,
    jumpPelvisOffset: 3,
    jumpSpreadX: 3,
  },
  neckWidth: 11.6,
  handRadius: 7.2,
  arms: {
    mode: 'shortSleeve',
    sleeveCut: 0.38,
    backBareBicepMul: 0.90,
    backSleeveStartMul: 0.96,
    backSleeveEndMul: 0.94,
    frontBareBicepMul: 0.92,
    frontSleeveStartMul: 0.90,
    frontSleeveEndMul: 0.94,
    forearmStartMul: 0.84,
    forearmEndMul: 0.54,
  },
  face: {
    eyeNearW: 3.95,
    eyeFarW: 3.0,
    eyeH: 2.45,
    eyeFarH: 2.2,
    eyeNearX: 3.2,
    eyeFarX: 11.9,
    eyeYOffset: -0.1,
    eyeAlmond: true,
    eyeTilt: -0.05,
    irisBounceColor: '#3DAE82',
    largeEyeOutline: false,
    browColorFromHairShadow: true,
    browWidth: 2.75,
    browTaper: 0.74,
    fierceBrowNearOuterY: 5.55,
    fierceBrowNearInnerY: 2.25,
    fierceBrowFarInnerY: 2.45,
    fierceBrowFarOuterY: 5.15,
    eyeSquint: 0.30,
    eyeUpperLidWeight: 2.28,
    eyeLowerLidWeight: 1.1,
    earX: -12.0,
    earY: 1.4,
    mouthXOffset: 0.3,
    mouthYOffset: -0.25,
    mouthScale: 0.95,
  },

  getStancePose() {
    // Compact brawler stance matching portrait_4ae57e02 / dylan.jpg: near fist tucked high at jaw/chin, lead fist poised at chest
    return {
      pelvis: { x: -4, y: -46 },
      torsoLean: 0.165,
      headTilt: -0.02,
      chestTurn: 0.54,
      frontHand: { x: 48, y: -81 },
      backHand: { x: 19, y: -76 },
      frontWristTilt: -0.15,
      backWristTilt: 0.22,
      frontElbowBend: 1,
      backElbowBend: 1,
      frontFoot: { x: 30, y: 0 },
      backFoot: { x: -40, y: 0 },
      frontKneeBias: -1,
      backKneeBias: -1,
      groundFeet: true,
      expression: 'fierce',
    };
  },

  poseOverrides: {
    attack1L({ base, f }) {
      const ext = f === 1 ? 1 : f === 2 ? 0.84 : f === 0 ? -0.24 : 0.18;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x + ext * 6.5, y: base.pelvis.y + (fwd > 0 ? 1 : 0.5) },
        torsoLean: base.torsoLean + ext * 0.20,
        chestTurn: Math.min(0.88, Math.max(0.16, base.chestTurn + ext * 0.26)),
        frontHand: {
          x: ext < 0 ? lerp(base.frontHand.x, 42, -ext) : lerp(42, 72, fwd),
          y: ext < 0 ? lerp(base.frontHand.y, -88, -ext) : lerp(-88, -97, fwd),
        },
        backHand: { x: 12, y: -99 },
        frontWristTilt: ext > 0.45 ? 0.06 : base.frontWristTilt,
        backWristTilt: 0.20,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: f === 1 ? 'fierce' : base.expression,
        smear: f === 1 ? { kind: 'punch', x: 65, y: -97, radius: 24, angle: -0.02, intensity: 0.86 } : undefined,
      };
    },
    attack1M({ base, f }) {
      const ext = f === 0 ? -0.30 : f === 1 ? 0.58 : f === 2 ? 1 : f === 3 ? 0.72 : 0.15;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x + ext * 8.5, y: base.pelvis.y + (fwd > 0 ? 2 : 0.5) },
        torsoLean: base.torsoLean + ext * 0.25,
        chestTurn: ext < 0 ? lerp(base.chestTurn, -0.14, -ext) : 0.90 * fwd,
        backHand: {
          x: ext < 0 ? lerp(base.backHand.x, 4, -ext) : lerp(base.backHand.x, 71, fwd),
          y: -96,
        },
        frontHand: { x: 16, y: -94 },
        frontWristTilt: -0.14,
        backWristTilt: ext > 0.4 ? 0.07 : base.backWristTilt,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: base.frontFoot.x + 6 * fwd, y: 0 },
        expression: f >= 1 && f <= 3 ? 'shout' : base.expression,
        smear: f === 2 ? { kind: 'punch', x: 63, y: -96, radius: 27, angle: 0, intensity: 0.96 } : undefined,
      };
    },
    attack1H({ base, f }) {
      const ext = f === 0 ? -0.28 : f === 1 ? -0.40 : f === 2 ? 1.0 : f === 3 ? 1.0 : f === 4 ? 0.55 : 0.1;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x + ext * 12, y: base.pelvis.y + (ext > 0 ? 4 : -1) },
        torsoLean: base.torsoLean + ext * 0.35,
        headTilt: base.headTilt - fwd * 0.06,
        chestTurn: ext < 0 ? lerp(base.chestTurn, 0.12, -ext) : 0.96 * fwd,
        frontHand: {
          x: ext < 0 ? lerp(base.frontHand.x, 26, -ext) : lerp(36, 74, fwd),
          y: ext < 0 ? lerp(base.frontHand.y, -86, -ext) : lerp(-86, -97, fwd),
        },
        backHand: { x: -12, y: -90 },
        frontWristTilt: ext > 0.5 ? 0.08 : base.frontWristTilt,
        backWristTilt: 0.16,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: base.frontFoot.x + 12 * fwd, y: 0 },
        backFoot: { x: base.backFoot.x - 4 * fwd, y: 0 },
        expression: f >= 2 && f <= 4 ? 'shout' : 'fierce',
        smear: f === 2 || f === 3 ? { kind: 'punch', x: 61, y: -97, radius: 30, angle: 0, intensity: 1.0 } : undefined,
      };
    },
    attack2L({ base, f }) {
      const ext = f === 1 ? 1 : f === 2 ? 0.76 : 0.14;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 2, y: base.pelvis.y + 1 },
        torsoLean: -0.11 * ext,
        headTilt: 0.04 * ext,
        frontFoot: { x: lerp(base.frontFoot.x, 65, ext), y: lerp(0, -49, ext) },
        frontFootTilt: -0.08 * ext,
        backFoot: { x: -13, y: 0 },
        frontHand: { x: 20, y: -96 },
        backHand: { x: -14, y: -95 },
        frontWristTilt: -0.12,
        backWristTilt: 0.16,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: 'fierce',
        smear: f === 1 ? { kind: 'kick', x: 61, y: -49, radius: 26, angle: 0.08, intensity: 0.84 } : undefined,
      };
    },
    attack2M({ base, f }) {
      const ext = f === 0 ? -0.18 : f === 1 ? 0.64 : f === 2 ? 1 : f === 3 ? 0.72 : 0.14;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 4 * fwd, y: base.pelvis.y + 1 },
        torsoLean: -0.28 * fwd,
        headTilt: 0.06 * fwd,
        frontFoot: {
          x: ext < 0 ? lerp(base.frontFoot.x, 10, -ext) : lerp(base.frontFoot.x, 72, fwd),
          y: ext < 0 ? lerp(0, -34, -ext) : lerp(0, -84, fwd),
        },
        frontFootTilt: ext < 0 ? 0.12 * -ext : -0.14 * fwd,
        backFoot: { x: -13, y: 0 },
        frontHand: { x: 18, y: -96 },
        backHand: { x: -16, y: -96 },
        frontWristTilt: -0.12,
        backWristTilt: 0.18,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: f >= 1 && f <= 3 ? 'shout' : 'fierce',
        smear: f === 2 ? { kind: 'kick', x: 63, y: -84, radius: 29, angle: -0.18, intensity: 0.96 } : undefined,
      };
    },
    attack2H({ base, f }) {
      const ext = f === 0 ? -0.22 : f === 1 ? -0.30 : f === 2 ? 0.96 : f === 3 ? 1.0 : f === 4 ? 0.56 : 0.1;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x + 4 * fwd, y: lerp(base.pelvis.y, -40, fwd) },
        torsoLean: -0.35 * fwd + (ext < 0 ? 0.08 * -ext : 0),
        headTilt: 0.08 * fwd,
        frontFoot: {
          x: ext < 0 ? lerp(base.frontFoot.x, 12, -ext) : lerp(base.frontFoot.x, 72, fwd),
          y: ext < 0 ? lerp(0, -32, -ext) : lerp(0, -20, fwd),
        },
        frontFootTilt: 0.14 * fwd,
        backFoot: { x: -18, y: 0 },
        frontHand: { x: 14, y: -74 },
        backHand: { x: -20, y: -68 },
        frontWristTilt: -0.14,
        backWristTilt: 0.16,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: f >= 2 && f <= 4 ? 'shout' : 'fierce',
        smear: f === 2 || f === 3 ? { kind: 'kick', x: 61, y: -25, radius: 29, angle: 0.08, intensity: 1.0 } : undefined,
      };
    },
    crouchAttack1({ base, f }) {
      const ext = f === 1 ? 1 : f === 2 ? 0.72 : 0.12;
      return {
        ...base,
        pelvis: { x: base.pelvis.x + 4 * ext, y: -32 },
        torsoLean: lerp(0.22, 0.34, ext),
        headTilt: -0.06,
        chestTurn: Math.min(0.88, base.chestTurn + 0.26 * ext),
        frontHand: { x: lerp(26, 65, ext), y: -62 },
        backHand: { x: 6, y: -64 },
        frontWristTilt: ext > 0.4 ? 0.08 : -0.12,
        backWristTilt: 0.18,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 26 + 2 * ext, y: 0 },
        backFoot: { x: -26 - ext, y: 0 },
        expression: 'fierce',
        smear:
          f === 1 || f === 2
            ? { kind: 'punch', x: lerp(54, 60, ext), y: -62, radius: 23, angle: 0, intensity: f === 1 ? 0.88 : 0.48 }
            : undefined,
      };
    },
    crouchAttack2({ base, f }) {
      const ext = f === 1 ? 0.72 : f === 2 ? 1.0 : f === 3 ? 0.7 : 0.15;
      return {
        ...base,
        pelvis: { x: base.pelvis.x + 5 * ext, y: -30 },
        torsoLean: -0.26 * ext,
        headTilt: 0.06 * ext,
        chestTurn: -0.16 * ext,
        frontFoot: { x: lerp(26, 72, ext), y: -8 * ext },
        frontFootTilt: 0.16 * ext,
        backFoot: { x: -22, y: 0 },
        frontHand: { x: 16, y: -54 },
        backHand: { x: -20, y: -48 },
        frontWristTilt: -0.12,
        backWristTilt: 0.16,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: 'shout',
        smear: f === 2 ? { kind: 'kick', x: 63, y: -16, radius: 25, angle: 0.04, intensity: 0.96 } : undefined,
      };
    },
    airAttack1({ base, f }) {
      const ext = f >= 1 && f <= 2 ? 1 : 0.3;
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: 2 * ext, y: -68 },
        torsoLean: 0.35 * ext,
        headTilt: -0.08 * ext,
        chestTurn: 0.74 * ext,
        frontHand: { x: lerp(22, 68, ext), y: -79 },
        backHand: { x: -18, y: -94 },
        frontWristTilt: 0.16 * ext,
        backWristTilt: 0.18,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 23, y: -33 },
        backFoot: { x: -26, y: -22 },
        frontFootTilt: 0.12,
        backFootTilt: 0.18,
        expression: 'shout',
        smear: f === 1 || f === 2 ? { kind: 'punch', x: 61, y: -79, radius: 28, angle: 0.24, intensity: 0.96 } : undefined,
      };
    },
    airAttack2({ base, f }) {
      const ext = f >= 1 && f <= 2 ? 1 : 0.3;
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: -4, y: -68 },
        torsoLean: -0.30 * ext,
        headTilt: 0.08 * ext,
        chestTurn: 0.40 * ext,
        frontFoot: { x: lerp(22, 71, ext), y: lerp(-31, -54, ext) },
        frontFootTilt: 0.15 * ext,
        backFoot: { x: -24, y: -34 },
        backFootTilt: 0.2,
        frontHand: { x: 18, y: -96 },
        backHand: { x: -20, y: -92 },
        frontWristTilt: -0.1,
        backWristTilt: 0.16,
        frontKneeBias: -1,
        backKneeBias: -1,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: 'shout',
        smear: f === 1 || f === 2 ? { kind: 'kick', x: 61, y: -54, radius: 29, angle: 0.24, intensity: 0.98 } : undefined,
      };
    },
    blockStand({ base, f }) {
      const brace = f === 1 ? 1 : 0.46;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 4 * brace, y: base.pelvis.y + 3 },
        torsoLean: -0.04,
        headTilt: 0.06 * brace,
        chestTurn: 0.16,
        frontHand: { x: 25, y: -102 },
        backHand: { x: 14, y: -92 },
        frontWristTilt: -0.18,
        backWristTilt: 0.18,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 24, y: 0 },
        backFoot: { x: -30, y: 0 },
        expression: 'fierce',
      };
    },
    blockCrouch({ base, f }) {
      const brace = f === 1 ? 1 : 0.46;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 4 * brace, y: -32 },
        torsoLean: 0.14,
        headTilt: 0.06 * brace,
        chestTurn: 0.16,
        frontHand: { x: 26, y: -66 },
        backHand: { x: 13, y: -59 },
        frontWristTilt: -0.16,
        backWristTilt: 0.16,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 24, y: 0 },
        backFoot: { x: -26, y: 0 },
        expression: 'fierce',
      };
    },
    hitstun({ base, f }) {
      const recoil = f === 0 ? 0.86 : f === 1 ? 1.08 : 0.46;
      return {
        ...base,
        pelvis: { x: -8.5 * recoil, y: base.pelvis.y + 4 },
        torsoLean: -0.34 * recoil,
        headTilt: -0.32 * recoil,
        chestTurn: -0.26 * recoil,
        frontHand: { x: 14 + recoil * 4, y: -100 + recoil * 3 },
        backHand: { x: -20 - recoil * 2, y: -90 },
        frontWristTilt: -0.22 * recoil,
        backWristTilt: 0.18 * recoil,
        handOpenFront: true,
        handOpenBack: f === 1,
        openHandWorldAligned: false,
        frontFoot: { x: 20 + recoil * 2, y: 0 },
        backFoot: { x: -28 - recoil * 2, y: 0 },
        expression: 'hurt',
      };
    },
    defeat({ base }) {
      return {
        ...base,
        pelvis: { x: -5, y: -31 },
        torsoLean: 0.43,
        headTilt: 0.23,
        chestTurn: 0.14,
        frontHand: { x: 16, y: -28 },
        backHand: { x: -17, y: -26 },
        frontWristTilt: 0.14,
        backWristTilt: -0.1,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: false,
        frontFoot: { x: 20, y: 0 },
        backFoot: { x: -24, y: 0 },
        expression: 'hurt',
      };
    },
  },

  buildSpecial1Pose({ base, f }) {
    const wind = f === 0 ? -0.45 : f === 1 ? 0.48 : f <= 3 ? 1 : 0.30;
    const fwd = Math.max(0, wind);
    return {
      ...base,
      pelvis: { x: base.pelvis.x + wind * 10, y: base.pelvis.y + (fwd > 0 ? 2 : 0.5) },
      torsoLean: base.torsoLean + wind * 0.30,
      headTilt: -0.04 * fwd,
      chestTurn: wind > 0 ? 0.58 : 0.14,
      frontHand: { x: wind < 0 ? lerp(12, 2, -wind) : lerp(12, 67, fwd), y: -90 },
      backHand: { x: wind < 0 ? lerp(-6, -14, -wind) : lerp(-6, 55, fwd), y: -88 },
      frontWristTilt: -0.22 * fwd,
      backWristTilt: -0.14 * fwd,
      handOpenFront: wind > 0.3,
      handOpenBack: wind > 0.3,
      openHandWorldAligned: wind > 0.3,
      frontFoot: { x: 32, y: 0 },
      backFoot: { x: -30, y: 0 },
      expression: f >= 1 ? 'shout' : 'fierce',
      smear: f >= 2 && f <= 4 ? { kind: 'wave', x: 60, y: -90, radius: 32, angle: 0, intensity: 1.06 } : undefined,
    };
  },

  buildSpecial2Pose({ base, f }) {
    const rise = f === 0 ? 0.18 : f === 1 ? 0.72 : f <= 3 ? 1.0 : f === 4 ? 0.82 : 0.20;
    const airborne = f >= 1 && f <= 4;
    return {
      ...base,
      groundFeet: f === 0 || f === 5,
      pelvis: { x: 0, y: f === 5 ? base.pelvis.y : lerp(-48, -66, rise) },
      torsoLean: f === 5 ? 0.14 : -0.46 * rise,
      bodySpin: airborne ? -0.52 * rise : 0,
      frontFoot: {
        x: f === 5 ? base.frontFoot.x : lerp(base.frontFoot.x, 68, rise),
        y: f === 5 ? 0 : lerp(-12, -130, rise),
      },
      frontFootTilt: airborne ? -0.22 * rise : 0,
      backFoot: { x: f === 5 ? base.backFoot.x : -14, y: f === 5 ? 0 : -40 * rise },
      frontHand: { x: 16, y: -86 },
      backHand: { x: -24, y: -76 },
      expression: 'shout',
      smear: airborne ? { kind: 'kick', x: 48, y: -112, radius: 42, angle: -0.65, intensity: 1.06 } : undefined,
    };
  },

  buildIntroPose({ base, t }) {
    // Curbside Ace quick guard-snap: poised upright stance -> crisp foot plant & chin-high guard lock (t=1 === base)
    const stepT = Math.min(1, t / 0.58);
    const stepSnap = stepT * stepT * (3 - 2 * stepT);
    const raw = Math.max(0, (t - 0.10) / 0.90);
    const snap = 1 - Math.pow(1 - raw, 2.4);
    return {
      ...base,
      pelvis: {
        x: lerp(base.pelvis.x - 4, base.pelvis.x, stepSnap),
        y: lerp(base.pelvis.y + 3.5, base.pelvis.y, snap),
      },
      torsoLean: lerp(0.04, base.torsoLean, snap),
      headTilt: lerp(0.05, base.headTilt, snap),
      chestTurn: lerp(0.18, base.chestTurn, snap),
      frontHand: {
        x: lerp(28, base.frontHand.x, snap),
        y: lerp(-72, base.frontHand.y, snap) - Math.sin(snap * Math.PI) * 3.5,
      },
      backHand: {
        x: lerp(-4, base.backHand.x, snap),
        y: lerp(-74, base.backHand.y, snap),
      },
      frontWristTilt: lerp(0.06, base.frontWristTilt ?? -0.15, snap),
      backWristTilt: lerp(0.08, base.backWristTilt ?? 0.22, snap),
      frontFoot: { x: lerp(21, base.frontFoot.x, stepSnap), y: 0 },
      backFoot: { x: lerp(-28, base.backFoot.x, stepSnap), y: 0 },
      expression: t >= 0.35 ? 'fierce' : 'calm',
    };
  },

  buildVictoryIntroPose({ base, f, count }) {
    // Pivots onto rear foot, snaps crescent showoff kick, and plants smoothly to prep hair sweep
    if (f <= 1) {
      const prep = f === 0 ? 0.52 : 1;
      return {
        ...base,
        pelvis: { x: -5 * prep, y: lerp(base.pelvis.y, -49, prep) },
        torsoLean: lerp(base.torsoLean, 0.08, prep),
        headTilt: lerp(base.headTilt, -0.02, prep),
        frontHand: { x: 22, y: -92 },
        backHand: { x: -12, y: -90 },
        frontWristTilt: -0.1,
        backWristTilt: 0.16,
        frontFoot: { x: lerp(base.frontFoot.x, 14, prep), y: 0 },
        backFoot: { x: -18, y: 0 },
        expression: 'fierce',
      };
    }
    if (f === count - 1) {
      return {
        ...base,
        groundFeet: true,
        pelvis: { x: -4, y: -50 },
        torsoLean: 0.02,
        headTilt: 0.04,
        chestTurn: 0.44,
        frontHand: { x: 22, y: -108 },
        backHand: { x: -16, y: -70 },
        frontWristTilt: 0.06,
        backWristTilt: 0.1,
        frontFoot: { x: 22, y: 0 },
        backFoot: { x: -20, y: 0 },
        expression: 'fierce',
      };
    }
    const arc = Math.sin(((f - 2) / Math.max(1, count - 3)) * Math.PI);
    return {
      ...base,
      groundFeet: false,
      pelvis: { x: -5, y: -50 - arc * 3 },
      torsoLean: -0.22 * arc,
      headTilt: -0.05 * arc,
      frontHand: { x: 18, y: -98 },
      backHand: { x: -22, y: -88 },
      frontWristTilt: -0.12,
      backWristTilt: 0.14,
      frontFoot: { x: 22 + arc * 28, y: -14 - arc * 60 },
      frontFootTilt: -0.22 * arc,
      backFoot: { x: -18, y: 0 },
      expression: 'fierce',
      smear:
        arc > 0.35
          ? {
              kind: 'kick',
              x: 38,
              y: -60,
              radius: 30,
              angle: -0.45,
              intensity: arc,
            }
          : undefined,
    };
  },

  buildVictoryActionPose({ base, f, count }) {
    // Sweeps hand smoothly through blonde curtain bangs, flicks chin up, and opens out into relaxed victoryHold
    if (f <= 3) {
      const upT = f / 3;
      const smoothUp = upT * upT * (3 - 2 * upT);
      return {
        ...base,
        pelvis: { x: -4, y: -50 },
        torsoLean: lerp(0.02, -0.08, smoothUp),
        chestTurn: lerp(0.44, 0.32, smoothUp),
        headTilt: f <= 1 ? lerp(0.04, 0.06, f) : lerp(0.06, -0.12, (f - 1) / 2),
        frontHand: {
          x: lerp(22, -4, smoothUp),
          y: lerp(-108, -128, Math.sin(smoothUp * Math.PI * 0.65)),
        },
        backHand: { x: -16, y: lerp(-70, -67, smoothUp) },
        frontWristTilt: lerp(0.06, 0.1, smoothUp),
        backWristTilt: lerp(0.1, 0.08, smoothUp),
        handOpenFront: f >= 1,
        frontFoot: { x: lerp(22, 23, smoothUp), y: 0 },
        backFoot: { x: lerp(-20, -21, smoothUp), y: 0 },
        expression: f >= 3 ? 'happy' : 'fierce',
      };
    }
    const outT = (f - 3) / Math.max(1, count - 4);
    const smoothOut = outT * outT * (3 - 2 * outT);
    return {
      ...base,
      pelvis: { x: -4, y: -50 },
      torsoLean: lerp(-0.08, -0.04, smoothOut),
      chestTurn: lerp(0.32, 0.34, smoothOut),
      headTilt: lerp(-0.12, -0.06, smoothOut),
      frontHand: { x: lerp(-4, 24, smoothOut), y: lerp(-124, -56, smoothOut) },
      backHand: { x: lerp(-16, -18, smoothOut), y: lerp(-67, -62, smoothOut) },
      frontWristTilt: lerp(0.1, 0.16, smoothOut),
      backWristTilt: 0.12,
      handOpenFront: true,
      frontFoot: { x: 24, y: 0 },
      backFoot: { x: -21, y: 0 },
      expression: 'happy',
    };
  },

  buildVictoryHoldPose({ base, phase }, breath) {
    return {
      ...base,
      pelvis: { x: -4, y: -50 + breath * 1.1 },
      torsoLean: -0.04 + breath * 0.012,
      headTilt: -0.06,
      chestTurn: 0.34,
      frontHand: { x: 24, y: -56 + Math.sin(phase) * 1.4 },
      backHand: { x: -18, y: -62 + breath * 1.0 },
      frontWristTilt: 0.16,
      backWristTilt: 0.12,
      handOpenFront: true,
      frontFoot: { x: 24, y: 0 },
      backFoot: { x: -21, y: 0 },
      expression: 'happy',
    };
  },

  buildVictoryPose({ base }, lift) {
    return {
      ...base,
      pelvis: { x: -4, y: lerp(base.pelvis.y, -50, lift) },
      torsoLean: lerp(base.torsoLean, -0.04, lift),
      headTilt: lerp(base.headTilt, -0.06, lift),
      chestTurn: lerp(base.chestTurn, 0.34, lift),
      frontHand: { x: lerp(base.frontHand.x, 24, lift), y: lerp(base.frontHand.y, -56, lift) },
      backHand: { x: lerp(base.backHand.x, -18, lift), y: lerp(base.backHand.y, -62, lift) },
      frontWristTilt: lerp(base.frontWristTilt ?? -0.15, 0.16, lift),
      backWristTilt: lerp(base.backWristTilt ?? 0.22, 0.12, lift),
      handOpenFront: true,
      frontFoot: { x: lerp(base.frontFoot.x, 24, lift), y: 0 },
      backFoot: { x: lerp(base.backFoot.x, -21, lift), y: 0 },
      expression: 'happy',
    };
  },

  drawFootShoe(ctx, pal, isOutlinePass, pad, isNearSide) {
    // Cream retro sneakers with twin brown stripes, 3/4 near-side front laces & draped pant cuff (portrait_4ae57e02)
    drawStandardSneakerShoe(
      ctx,
      pal,
      isOutlinePass,
      pad,
      '#D3C0A2',
      (c, p, near) => {
        c.fillStyle = p.shoeAccent;
        if (near) {
          c.beginPath();
          c.moveTo(-8.8, -8.8);
          c.lineTo(-5.2, -8.8);
          c.lineTo(-6.2, -2.0);
          c.lineTo(-9.6, -2.0);
          c.closePath();
          c.fill();
          c.strokeStyle = p.outline;
          c.lineWidth = 0.94;
          c.stroke();
          c.beginPath();
          c.moveTo(4.2, -8.4);
          c.lineTo(7.8, -8.4);
          c.lineTo(9.2, -2.0);
          c.lineTo(5.6, -2.0);
          c.closePath();
          c.fill();
          c.stroke();
          c.strokeStyle = '#CE9762';
          c.lineWidth = 0.88;
          c.beginPath();
          c.moveTo(-8.0, -8.1);
          c.lineTo(-8.8, -2.6);
          c.moveTo(4.9, -7.8);
          c.lineTo(6.2, -2.6);
          c.stroke();
        } else {
          c.beginPath();
          c.moveTo(-3.2, -9.6);
          c.lineTo(1.2, -9.6);
          c.lineTo(-1.6, -1.6);
          c.lineTo(-5.8, -1.6);
          c.closePath();
          c.fill();
          c.strokeStyle = p.outline;
          c.lineWidth = 0.92;
          c.stroke();
          c.beginPath();
          c.moveTo(3.6, -9.6);
          c.lineTo(8.0, -9.6);
          c.lineTo(5.2, -1.6);
          c.lineTo(1.0, -1.6);
          c.closePath();
          c.fill();
          c.stroke();
          // Chestnut leather heel tab with crisp outline & top highlight
          c.fillRect(-8.4, -9.6, 3.2, 4.2);
          c.strokeStyle = p.outline;
          c.lineWidth = 0.95;
          c.strokeRect(-8.4, -9.6, 3.2, 4.2);
          c.strokeStyle = '#CE9762';
          c.lineWidth = 0.95;
          c.beginPath();
          c.moveTo(-7.8, -9.0);
          c.lineTo(-5.8, -9.0);
          c.moveTo(-2.6, -8.8);
          c.lineTo(-4.8, -2.4);
          c.moveTo(4.2, -8.8);
          c.lineTo(2.0, -2.4);
          c.stroke();
        }
      },
      isNearSide
    );

    ctx.save();
    const cuffW = isNearSide ? 13.8 : 15.6;
    const cuffX = isNearSide ? -8.4 : -8.8;
    ctx.fillStyle = isOutlinePass ? pal.outline : pal.pants;
    ctx.beginPath();
    ctx.roundRect(cuffX - pad, -13.6 - pad, cuffW + pad * 2, 5.0 + pad * 2, 2.1);
    ctx.fill();
    if (!isOutlinePass) {
      ctx.fillStyle = pal.pantsShadow;
      ctx.beginPath();
      ctx.roundRect(cuffX, -13.6, 6.2, 5.0, 1.8);
      ctx.fill();
      ctx.strokeStyle = '#BA885A';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cuffX + 6.4, -12.8);
      ctx.lineTo(cuffX + cuffW - 1.6, -12.8);
      ctx.stroke();
      ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
      ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.moveTo(cuffX + 1.4, -9.8);
      ctx.lineTo(cuffX + cuffW - 1.4, -9.8);
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.34;
      ctx.beginPath();
      ctx.roundRect(cuffX, -13.6, cuffW, 5.0, 2.1);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawShoeAnkleCuff(ctx, pal, isOutlinePass, pad, isNearSide) {
    // Chestnut trouser cuff overlapping top rim of Dylan's raster cream-and-brown sneaker
    const w = isNearSide ? 14.2 : 13.4;
    const x0 = isNearSide ? -7.6 : -7.2;
    const y0 = isNearSide ? -16.4 : -14.0;
    const h = 4.6;
    ctx.save();
    ctx.fillStyle = isOutlinePass ? pal.outline : pal.pants;
    ctx.beginPath();
    ctx.roundRect(x0 - pad, y0 - pad, w + pad * 2, h + pad * 2, 2.0);
    ctx.fill();
    if (!isOutlinePass) {
      ctx.fillStyle = pal.pantsShadow;
      ctx.beginPath();
      ctx.roundRect(x0, y0, w * 0.44, h, 1.6);
      ctx.fill();
      ctx.strokeStyle = pal.pantsHighlight ?? '#AF7A4B';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(x0 + w * 0.48, y0 + 0.8);
      ctx.lineTo(x0 + w - 1.4, y0 + 0.8);
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.24;
      ctx.beginPath();
      ctx.roundRect(x0, y0, w, h, 2.0);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawTorsoDetails(ctx, len, wBot, _wTop, pal) {
    // Sculpted pectoral, armpit tension & two-tone tucked shirt fold creases (portrait_4ae57e02)
    ctx.strokeStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -len * 0.53);
    ctx.quadraticCurveTo(8, -len * 0.39, 20, -len * 0.52);
    ctx.stroke();

    ctx.strokeStyle = pal.shirtShadow;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-6, -len * 0.56);
    ctx.quadraticCurveTo(8, -len * 0.42, 20, -len * 0.55);
    ctx.stroke();

    // Tucked hem folds & diagonal chest tension line
    ctx.strokeStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-wBot * 1.05, -len * 0.65);
    ctx.quadraticCurveTo(-4, -len * 0.56, 2, -len * 0.52);
    ctx.moveTo(-wBot + 4, -4.8);
    ctx.quadraticCurveTo(0, -2.0, wBot - 4, -4.8);
    ctx.stroke();

    ctx.strokeStyle = pal.shirtShadow;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(-wBot + 7, -10.5);
    ctx.quadraticCurveTo(-2, -8.2, 4.5, -9.8);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtHighlight;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(4.0, -len * 0.66);
    ctx.quadraticCurveTo(12.5, -len * 0.62, 18.8, -len * 0.56);
    ctx.moveTo(2.0, -13.6);
    ctx.quadraticCurveTo(8.5, -13.0, wBot - 3.2, -14.8);
    ctx.stroke();
    ctx.strokeStyle = pal.warmBounce ?? '#FFEAD0';
    ctx.globalAlpha = pal.warmBounce ? 0.34 : 0.26;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-4.0, -len * 0.48);
    ctx.quadraticCurveTo(8.0, -len * 0.35, 18.0, -len * 0.48);
    ctx.moveTo(-wBot + 5.0, -3.2);
    ctx.quadraticCurveTo(0, -1.6, wBot - 5.0, -3.2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';

    // Belt, belt loops, eyelet notches & hollow brass frame buckle with prong
    ctx.fillStyle = pal.belt;
    ctx.fillRect(-wBot + 1, -2, wBot * 2 - 2, 8.2);
    ctx.strokeStyle = '#744022';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-wBot + 2.5, -0.8);
    ctx.lineTo(wBot - 2.5, -0.8);
    ctx.moveTo(-wBot + 2.5, 4.9);
    ctx.lineTo(wBot - 2.5, 4.9);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.44;
    ctx.strokeRect(-wBot + 1, -2, wBot * 2 - 2, 8.2);

    // Subtle matte belt holes matching portrait_4ae57e02
    ctx.fillStyle = '#241006';
    for (const ex of [7.4, 14.2]) {
      ctx.beginPath();
      ctx.arc(ex, 2.1, 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const lx of [-14.6, -10.2, 9.8]) {
      ctx.fillStyle = pal.pantsShadow;
      ctx.fillRect(lx, -2.2, 3.1, 8.6);
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.38;
      ctx.strokeRect(lx, -2.2, 3.1, 8.6);
      ctx.strokeStyle = pal.pantsHighlight ?? '#B47E4E';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(lx + 0.7, -1.2);
      ctx.lineTo(lx + 2.4, -1.2);
      ctx.stroke();
    }

    ctx.fillStyle = pal.buckle;
    ctx.fillRect(-6.4, -3.2, 11.8, 10.4);
    ctx.strokeStyle = '#B48426';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-5.6, 6.2);
    ctx.lineTo(4.6, 6.2);
    ctx.lineTo(4.6, -2.2);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.46;
    ctx.strokeRect(-6.4, -3.2, 11.8, 10.4);
    ctx.fillStyle = pal.belt;
    ctx.fillRect(-4.0, -0.9, 7.0, 5.8);
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(-4.0, -0.9, 7.0, 5.8);
    ctx.strokeStyle = '#FFF7CC';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5.6, 2.0);
    ctx.lineTo(-1.4, 2.0);
    ctx.moveTo(-5.6, -2.3);
    ctx.lineTo(3.8, -2.3);
    ctx.lineTo(3.8, 5.6);
    ctx.stroke();

    // V-clavicle shadow wedge, highlight & double-ribbed crewneck collar rim (dylan.jpg)
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.moveTo(-6.2, -len - 2.2);
    ctx.quadraticCurveTo(1.0, -len + 4.4, 7.6, -len - 2.2);
    ctx.quadraticCurveTo(1.0, -len + 1.8, -6.2, -len - 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.08;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5.4, -len - 2.0);
    ctx.lineTo(1.0, -len + 2.2);
    ctx.lineTo(6.8, -len - 2.0);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = pal.skinHighlight;
    ctx.beginPath();
    ctx.ellipse(3.6, -len + 0.2, 1.9, 0.8, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.shirt;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(2, -len + 0.5, 10.8, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.62;
    ctx.beginPath();
    ctx.arc(2, -len + 0.5, 9.8, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtShadow;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(2, -len + 0.8, 12.1, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.globalAlpha = 0.50;
    ctx.setLineDash([1.6, 2.0]);
    ctx.lineWidth = 0.82;
    ctx.beginPath();
    ctx.arc(2, -len + 1.0, 13.1, 0.28, Math.PI - 0.28);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  },

  traceHeadBase(ctx, r, pad) {
    // Compact brawler jawline tapering firmly to chin (portrait_4ae57e02)
    const rx = r * 0.9 + pad;
    const ry = r * 1.03 + pad;
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 0.92, -ry, rx * 0.99, -ry * 0.12, rx * 0.96, ry * 0.44);
    ctx.bezierCurveTo(rx * 0.86, ry * 0.9, rx * 0.42, ry * 1.04, rx * 0.06, ry * 1.02);
    ctx.bezierCurveTo(-rx * 0.56, ry * 1.02, -rx * 0.98, ry * 0.7, -rx * 0.98, 0);
    ctx.bezierCurveTo(-rx * 0.98, -ry * 0.7, -rx * 0.65, -ry, 0, -ry);
    ctx.closePath();
  },

  drawHeadOutline(ctx, pad) {
    // Clean sculpted golden bowl-cut & twin sweeping curtain bangs (portrait_4ae57e02)
    ctx.beginPath();
    ctx.moveTo(-20.8 - pad, -6.0 + pad * 0.25);
    ctx.quadraticCurveTo(-21.6 - pad, -26.4 - pad, 2.2, -26.2 - pad);
    ctx.lineTo(4.8, -23.4 - pad * 0.45);
    ctx.lineTo(7.2, -26.0 - pad);
    ctx.quadraticCurveTo(19.6 + pad, -25.4 - pad, 19.2 + pad, -3.2 + pad * 0.25);
    ctx.quadraticCurveTo(15.6, -5.6, 13.8, -8.0);
    ctx.quadraticCurveTo(10.6, -12.4, 7.2, -13.4);
    ctx.lineTo(4.6, -11.6);
    ctx.quadraticCurveTo(1.2, -6.8, -2.6, -5.2);
    ctx.lineTo(-20.8 - pad, -6.0 + pad * 0.25);
    ctx.closePath();
    ctx.fill();
  },

  drawJawAndFaceShading(ctx, pal) {
    // Crisp cheek/temple cel shadow, bowl-cut overhang shadow & warm jaw highlight (dylan.jpg)
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.moveTo(-15.5, -6.0);
    ctx.quadraticCurveTo(-7.8, -4.5, -4.8, 4.0);
    ctx.quadraticCurveTo(-2.5, 13.8, 3.8, 17.5);
    ctx.quadraticCurveTo(-13.5, 16.5, -16.2, 2.0);
    ctx.closePath();
    ctx.fill();

    // Soft cast shadow under swept golden curtain bangs along brow/temple
    ctx.fillStyle = pal.skinShadow;
    ctx.globalAlpha = 0.44;
    ctx.beginPath();
    ctx.moveTo(-14.5, -6.4);
    ctx.quadraticCurveTo(-5.0, -5.8, 4.4, -10.8);
    ctx.lineTo(13.8, -8.4);
    ctx.quadraticCurveTo(6.2, -13.2, -14.2, -9.2);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = pal.skinHighlight;
    ctx.beginPath();
    ctx.ellipse(-0.4, 2.8, 4.0, 2.1, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.skinHighlight;
    ctx.globalAlpha = 0.88;
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(9.2, 9.2);
    ctx.quadraticCurveTo(10.8, 12.6, 8.8, 15.6);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
  },

  drawHairAndBeard(ctx, pal) {
    // Clean tapered brown undercut behind ear below straight bowl-cut edge
    ctx.fillStyle = pal.hairUndercut || '#6D4525';
    ctx.beginPath();
    ctx.moveTo(-17.4, -7.2);
    ctx.lineTo(-5.4, -9.8);
    ctx.lineTo(-7.0, 2.4);
    ctx.lineTo(-15.6, 0.8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4A2D15';
    ctx.beginPath();
    ctx.moveTo(-16.4, -5.0);
    ctx.lineTo(-7.2, -6.0);
    ctx.lineTo(-8.2, 1.8);
    ctx.lineTo(-15.2, 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9C6D3C';
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16.2, -6.2);
    ctx.lineTo(-7.2, -8.2);
    ctx.stroke();
    ctx.strokeStyle = '#2F1B0A';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-14.6, -5.2);
    ctx.lineTo(-13.8, -1.0);
    ctx.moveTo(-11.2, -5.6);
    ctx.lineTo(-10.8, -0.6);
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Crisp sculpted golden 90s bowl-cut & feathered dark-parted curtain bangs (dylan.jpg)
    const traceCurtainHair = () => {
      ctx.beginPath();
      ctx.moveTo(-20.4, -6.0);
      ctx.quadraticCurveTo(-21.2, -25.8, 2.2, -25.6);
      ctx.lineTo(5.0, -21.8);
      ctx.lineTo(7.4, -25.4);
      ctx.quadraticCurveTo(19.4, -24.8, 19.0, -3.4);
      ctx.quadraticCurveTo(16.4, -4.8, 14.8, -8.2);
      ctx.lineTo(13.6, -5.0);
      ctx.quadraticCurveTo(10.8, -9.4, 8.0, -13.6);
      ctx.quadraticCurveTo(6.2, -13.8, 4.8, -11.2);
      ctx.quadraticCurveTo(2.4, -6.2, -0.4, -5.0);
      ctx.lineTo(-2.4, -7.8);
      ctx.lineTo(-4.8, -4.8);
      ctx.quadraticCurveTo(-12.2, -5.8, -20.4, -6.0);
      ctx.closePath();
    };

    traceCurtainHair();
    ctx.fillStyle = pal.hair;
    ctx.fill();

    // Warm two-tone golden-ochre cel shadow along lower bowl rim & swept bang tips (dylan.jpg)
    ctx.fillStyle = '#E0A838';
    ctx.beginPath();
    ctx.moveTo(-20.2, -7.8);
    ctx.quadraticCurveTo(-11.0, -7.6, -2.2, -7.4);
    ctx.quadraticCurveTo(1.0, -8.8, 4.2, -12.6);
    ctx.lineTo(4.8, -11.2);
    ctx.quadraticCurveTo(2.4, -6.2, -0.4, -5.0);
    ctx.lineTo(-2.4, -7.8);
    ctx.lineTo(-4.8, -4.8);
    ctx.quadraticCurveTo(-12.2, -5.8, -20.4, -6.0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#C08822';
    ctx.beginPath();
    ctx.moveTo(-20.2, -6.4);
    ctx.quadraticCurveTo(-11.0, -6.2, -2.2, -6.4);
    ctx.quadraticCurveTo(0.8, -7.6, 3.8, -11.0);
    ctx.lineTo(4.6, -11.2);
    ctx.quadraticCurveTo(2.4, -6.2, -0.4, -5.0);
    ctx.lineTo(-2.4, -7.8);
    ctx.lineTo(-4.8, -4.8);
    ctx.quadraticCurveTo(-12.2, -5.8, -20.4, -6.0);
    ctx.closePath();
    ctx.fill();

    // Rich right curtain lock cel shadow
    ctx.fillStyle = '#E0A838';
    ctx.beginPath();
    ctx.moveTo(7.8, -13.6);
    ctx.quadraticCurveTo(11.6, -10.8, 15.0, -5.4);
    ctx.lineTo(18.8, -3.6);
    ctx.quadraticCurveTo(16.4, -5.4, 14.8, -8.2);
    ctx.lineTo(13.6, -5.0);
    ctx.quadraticCurveTo(10.8, -9.4, 7.8, -13.6);
    ctx.closePath();
    ctx.fill();

    // Deep dark-amber center V-part wedge matching dylan.jpg
    ctx.fillStyle = '#7D500E';
    ctx.beginPath();
    ctx.moveTo(3.4, -23.6);
    ctx.lineTo(5.0, -21.6);
    ctx.lineTo(7.0, -23.8);
    ctx.quadraticCurveTo(6.2, -17.6, 5.4, -12.2);
    ctx.quadraticCurveTo(4.4, -17.4, 3.4, -23.6);
    ctx.closePath();
    ctx.fill();

    traceCurtainHair();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.66;
    ctx.stroke();

    // Crisp hand-inked dark center-part crease & chunky curtain lock separations
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.68;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5.0, -21.8);
    ctx.quadraticCurveTo(5.4, -17.0, 5.2, -11.8);
    ctx.stroke();

    ctx.strokeStyle = '#7A4E0D';
    ctx.lineWidth = 1.72;
    ctx.beginPath();
    ctx.moveTo(-14.6, -16.8);
    ctx.quadraticCurveTo(-14.8, -11.6, -14.2, -6.0);
    ctx.moveTo(-7.8, -17.4);
    ctx.quadraticCurveTo(-6.6, -11.6, -4.8, -5.2);
    ctx.moveTo(-1.2, -17.0);
    ctx.quadraticCurveTo(-1.6, -11.8, -2.4, -7.6);
    ctx.moveTo(12.2, -17.2);
    ctx.quadraticCurveTo(14.4, -11.4, 14.4, -7.6);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-6.2, -10.8);
    ctx.lineTo(-4.8, -5.0);
    ctx.moveTo(-2.0, -11.2);
    ctx.lineTo(-2.4, -7.6);
    ctx.moveTo(13.8, -11.2);
    ctx.lineTo(14.4, -7.8);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';

    // Broad sunlit top-crown golden highlight zig-zag ribbon matching dylan.jpg
    ctx.fillStyle = '#FFF6C8';
    ctx.beginPath();
    ctx.moveTo(-15.2, -18.8);
    ctx.quadraticCurveTo(-5.8, -24.6, 3.2, -21.2);
    ctx.lineTo(1.8, -17.6);
    ctx.lineTo(-2.2, -19.4);
    ctx.lineTo(-4.8, -16.8);
    ctx.lineTo(-8.4, -18.8);
    ctx.lineTo(-11.4, -16.6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(7.4, -21.8);
    ctx.quadraticCurveTo(12.8, -22.4, 16.4, -17.0);
    ctx.lineTo(13.2, -16.6);
    ctx.lineTo(11.4, -18.8);
    ctx.lineTo(8.8, -17.8);
    ctx.closePath();
    ctx.fill();

    // Crisp lock-tip highlight flecks & crown rim sheen
    ctx.fillStyle = '#FFFCE8';
    ctx.beginPath();
    ctx.ellipse(2.6, -9.8, 1.85, 1.15, -0.2, 0, Math.PI * 2);
    ctx.ellipse(15.2, -7.0, 1.85, 1.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12.2, -22.2);
    ctx.quadraticCurveTo(-4.2, -25.0, 1.6, -24.2);
    ctx.moveTo(8.2, -24.2);
    ctx.quadraticCurveTo(12.8, -24.0, 15.6, -20.2);
    ctx.stroke();
    ctx.strokeStyle = '#FFFCE8';
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 1.12;
    ctx.beginPath();
    ctx.moveTo(-10.8, -14.8);
    ctx.quadraticCurveTo(-9.8, -10.4, -9.2, -7.2);
    ctx.moveTo(10.6, -15.6);
    ctx.quadraticCurveTo(12.6, -11.4, 13.0, -8.8);
    ctx.stroke();
    ctx.strokeStyle = pal.warmBounce ?? '#F4C28E';
    ctx.globalAlpha = 0.44;
    ctx.lineWidth = 1.12;
    ctx.beginPath();
    ctx.moveTo(-18.2, -7.2);
    ctx.quadraticCurveTo(-11.2, -6.6, -5.8, -6.4);
    ctx.moveTo(14.0, -5.8);
    ctx.quadraticCurveTo(16.2, -5.0, 17.8, -4.4);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
  },

  drawAfterBrows(ctx, _nearX, _farX, eyeY, pal, expression) {
    if (expression === 'fierce' || expression === 'shout') {
      ctx.strokeStyle = pal.skinShadow;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(7.8, eyeY - 4.1);
      ctx.lineTo(8.3, eyeY - 1.4);
      ctx.stroke();
      ctx.strokeStyle = pal.skinHighlight;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(9.4, eyeY - 3.6);
      ctx.lineTo(9.8, eyeY - 1.4);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
  },

  drawNose(ctx) {
    ctx.moveTo(8.5, -1.0);
    ctx.lineTo(11.4, 3.0);
    ctx.lineTo(8.1, 4.0);
    ctx.moveTo(6.3, 3.2);
    ctx.quadraticCurveTo(7.1, 3.8, 7.8, 3.4);
  },

  drawBeforeMouth(ctx, pal) {
    // Subtle lower-lip / firm chin shadow crease + chin cushion specular (portrait_4ae57e02)
    ctx.fillStyle = pal.skinHighlight;
    ctx.beginPath();
    ctx.ellipse(6.8, 14.0, 2.0, 0.85, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(6.6, 12.8, 3.2, 0.25, Math.PI - 0.3);
    ctx.stroke();
  },

  drawCalmOrFierceMouth(ctx) {
    // Firm downturned brawler scowl with subtle corner ink ticks matching portrait_4ae57e02
    ctx.lineCap = 'round';
    ctx.moveTo(3.2, 10.5);
    ctx.quadraticCurveTo(7.1, 8.6, 10.6, 10.7);
    ctx.moveTo(2.9, 10.3);
    ctx.lineTo(2.5, 10.9);
    ctx.stroke();
    ctx.lineCap = 'butt';
  },

  drawBackLegDetails(ctx, { backLeg, pal }) {
    ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(backLeg.mid.x - 4.4, backLeg.mid.y - 1.2);
    ctx.quadraticCurveTo(backLeg.mid.x + 1.0, backLeg.mid.y + 1.4, backLeg.mid.x + 5.2, backLeg.mid.y + 2.6);
    ctx.stroke();
    ctx.strokeStyle = pal.pantsHighlight ?? pal.pants;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(backLeg.mid.x - 3.6, backLeg.mid.y - 3.4);
    ctx.quadraticCurveTo(backLeg.mid.x + 1.4, backLeg.mid.y - 1.4, backLeg.mid.x + 4.8, backLeg.mid.y - 0.6);
    ctx.stroke();
    ctx.lineCap = 'butt';
  },

  drawFrontLegDetails(ctx, { fHip, frontLeg, pal }) {
    // Angled front trouser pocket, 5-pocket coin seam, brass rivets, fly seam & knee fold (portrait_4ae57e02)
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.34;
    ctx.beginPath();
    ctx.moveTo(fHip.x - 9, fHip.y + 4);
    ctx.quadraticCurveTo(fHip.x - 3, fHip.y + 11, fHip.x + 4, fHip.y + 12);
    ctx.moveTo(fHip.x - 6.8, fHip.y + 2.5);
    ctx.lineTo(fHip.x - 1.2, fHip.y + 6.4);
    ctx.moveTo(fHip.x + 8, fHip.y + 2);
    ctx.quadraticCurveTo(fHip.x + 9, fHip.y + 9.5, fHip.x + 6.2, fHip.y + 13.5);
    ctx.stroke();

    // Subtle stitched pocket bar-tacks matching portrait_4ae57e02's clean chino seams
    ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fHip.x - 9.0, fHip.y + 3.4);
    ctx.lineTo(fHip.x - 8.2, fHip.y + 5.2);
    ctx.moveTo(fHip.x + 3.6, fHip.y + 11.2);
    ctx.lineTo(fHip.x + 4.4, fHip.y + 12.6);
    ctx.stroke();
    ctx.lineCap = 'butt';

    ctx.strokeStyle = '#BA885A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(fHip.x + 2, fHip.y + 10);
    ctx.quadraticCurveTo(frontLeg.mid.x + 2, (fHip.y + frontLeg.mid.y) * 0.5, frontLeg.mid.x + 3.5, frontLeg.mid.y - 6);
    ctx.moveTo(frontLeg.mid.x - 4.2, frontLeg.mid.y - 4.5);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1.5, frontLeg.mid.y - 2.0, frontLeg.mid.x + 5.8, frontLeg.mid.y + 0.5);
    ctx.stroke();

    // Deep inner-thigh tension crease on chestnut chinos
    ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(fHip.x - 1, fHip.y + 11);
    ctx.quadraticCurveTo(frontLeg.mid.x - 1.5, (fHip.y + frontLeg.mid.y) * 0.5 + 2, frontLeg.mid.x - 3, frontLeg.mid.y - 4);
    ctx.stroke();

    // Outer-thigh chino seam & bold two-tone comic knee drape creases (dylan.jpg)
    ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(frontLeg.mid.x - 5.5, frontLeg.mid.y - 1.5);
    ctx.quadraticCurveTo(frontLeg.mid.x + 2, frontLeg.mid.y + 1.0, frontLeg.mid.x + 7.5, frontLeg.mid.y + 4.4);
    ctx.stroke();

    ctx.strokeStyle = pal.pantsShadow;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(frontLeg.mid.x - 5.5, frontLeg.mid.y - 2.6);
    ctx.quadraticCurveTo(frontLeg.mid.x + 2, frontLeg.mid.y + 0.2, frontLeg.mid.x + 7.5, frontLeg.mid.y + 3.6);
    ctx.moveTo(frontLeg.mid.x - 3.5, frontLeg.mid.y + 3.6);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1.5, frontLeg.mid.y + 5.2, frontLeg.mid.x + 5.5, frontLeg.mid.y + 7.2);
    ctx.stroke();

    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 1.18;
    ctx.beginPath();
    ctx.moveTo(fHip.x - 6.8, fHip.y + 12);
    ctx.quadraticCurveTo(frontLeg.mid.x - 7.5, (fHip.y + frontLeg.mid.y) * 0.5, frontLeg.mid.x - 6.5, frontLeg.mid.y - 4);
    ctx.moveTo(frontLeg.mid.x - 4.6, frontLeg.mid.y - 1.2);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1.4, frontLeg.mid.y + 1.1, frontLeg.mid.x + 6.4, frontLeg.mid.y + 3.8);
    ctx.moveTo(frontLeg.end.x - 4.8, frontLeg.end.y - 15.2);
    ctx.quadraticCurveTo(frontLeg.end.x + 0.5, frontLeg.end.y - 13.4, frontLeg.end.x + 4.4, frontLeg.end.y - 15.4);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
  },

  drawFrontSleeveDetails(ctx, { fShoulder, elbow, sleeveEnd, sleeveMidR, pal }) {
    // Curved tee-sleeve cuff seam, forearm highlight & two-tone bicep/forearm muscular separation creases
    const armAng = Math.atan2(elbow.y - fShoulder.y, elbow.x - fShoulder.x);
    const cuffR = sleeveMidR * 1.1;
    ctx.save();
    ctx.translate(sleeveEnd.x, sleeveEnd.y);
    ctx.rotate(armAng);
    ctx.strokeStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-2.5, -cuffR + 2);
    ctx.lineTo(-2.5, cuffR - 2);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtHighlight;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.12;
    ctx.beginPath();
    ctx.moveTo(-4.1, -cuffR + 3.0);
    ctx.lineTo(-4.1, 0);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.globalAlpha = 0.46;
    ctx.setLineDash([1.6, 1.8]);
    ctx.lineWidth = 0.84;
    ctx.beginPath();
    ctx.moveTo(-4.7, -cuffR + 3.4);
    ctx.lineTo(-4.7, cuffR - 3.4);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = pal.skinHighlight;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4.0, -sleeveMidR * 0.52);
    ctx.quadraticCurveTo(8.5, -sleeveMidR * 0.38, 12.8, -sleeveMidR * 0.22);
    ctx.moveTo(1.8, -sleeveMidR * 0.68);
    ctx.quadraticCurveTo(6.8, -sleeveMidR * 0.62, 11.4, -sleeveMidR * 0.42);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.moveTo(3.5, -sleeveMidR * 0.36);
    ctx.quadraticCurveTo(8.5, 1.2, 13.0, 0);
    ctx.moveTo(6.0, sleeveMidR * 0.22);
    ctx.quadraticCurveTo(10.5, sleeveMidR * 0.38, 14.5, sleeveMidR * 0.24);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(4.0, -sleeveMidR * 0.28);
    ctx.quadraticCurveTo(8.6, 1.3, 12.6, 0.2);
    ctx.stroke();
    ctx.strokeStyle = pal.warmBounce ?? pal.skinHighlight;
    ctx.globalAlpha = 0.40;
    ctx.lineWidth = 1.12;
    ctx.beginPath();
    ctx.moveTo(4.2, sleeveMidR * 0.46);
    ctx.quadraticCurveTo(9.0, sleeveMidR * 0.56, 13.6, sleeveMidR * 0.42);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
    ctx.restore();
  },
};
