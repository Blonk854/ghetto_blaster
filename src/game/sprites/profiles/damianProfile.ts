import { CharacterSpriteProfile, lerp } from '../artistTypes';

const DAMIAN_CURLS: Array<[number, number, number]> = [
  [-17.4, -7.8, 3.8],
  [-16.8, -12.6, 4.1],
  [-14.2, -17.0, 4.4],
  [-10.2, -20.8, 4.6],
  [-5.2, -23.4, 4.8],
  [0.2, -24.2, 4.8],
  [5.6, -23.2, 4.7],
  [10.4, -20.4, 4.5],
  [13.8, -16.2, 4.2],
  [15.4, -11.4, 3.8],
  [15.0, -7.4, 3.4],
  [-13.0, -11.8, 4.0],
  [-9.2, -15.4, 4.3],
  [-4.2, -17.6, 4.5],
  [1.4, -18.0, 4.5],
  [6.8, -16.8, 4.3],
  [11.2, -13.6, 4.0],
  [-5.8, -12.8, 3.9],
  [3.6, -12.8, 3.9],
];

export const damianProfile: CharacterSpriteProfile = {
  id: 'damian',
  palette: {
    outline: '#1F0D1A',
    outerOutline: '#240822',
    skin: '#EDA16F',
    skinShadow: '#C77A4E',
    skinDeepShadow: '#A25C36',
    skinHighlight: '#F8BE92',
    hair: '#462417',
    hairShadow: '#2A140C',
    hairHighlight: '#6E422E',
    shirt: '#25262B',
    shirtShadow: '#1A1B1F',
    shirtDeepShadow: '#111216',
    shirtHighlight: '#41454E',
    chestHighlightAlpha: 0.44,
    leadLimbHighlight: false,
    pants: '#8F9F93',
    pantsShadow: '#64726E',
    pantsDeepShadow: '#495552',
    pantsHighlight: '#ABBCB0',
    warmBounce: '#CF9E7A',
    belt: '#181E1E',
    buckle: '#94A3B8',
    shoe: '#181B1E',
    shoeAccent: '#EAF0F6',
    accent: '#F59E0B',
    eyeColor: '#36A356',
    torsoW: 17.6,
    shoulderW: 35.0,
    bellyBulge: 0.8,
    torsoH: 42,
    armThick: 10.6,
    legThick: 11.4,
    headR: 18.8,
    scaleY: 0.96,
  },
  rig: {
    headScale: 1.0,
    legSeg: 40,
    armSeg: 26.5,
    neckLengthMul: 0.64,
    headOffsetX: 2.0,
    shoulderDrop: 3.2,
    hairTopExtent: 33.5,
    hipBridge: {
      crotchDrop: 17.5,
      fullness: 1.18,
      foldIntensity: 1.15,
    },
    torsoCurveMode: 'hoodieBell',
    limbCurvature: {
      sleeveMidBulge: 2.55,
      forearmBulge: 2.15,
      thighOutBulge: 2.15,
      calfOutBulge: 1.35,
    },
  },
  posture: {
    crouchPelvisY: -34.5,
    crouchStanceHalfW: 32.5,
    crouchFrontHand: { x: 32, y: -34 },
    crouchBackHand: { x: -24, y: -34 },
    crouchWristTiltFront: 0.08,
    crouchWristTiltBack: -0.06,
    blockFrontHand: { x: 28, y: -86 },
    blockBackHand: { x: 14, y: -74 },
    blockCrouchFrontHand: { x: 28, y: -62 },
    blockCrouchBackHand: { x: 10, y: -52 },
    jumpFrontHand: { x: 34, y: -102 },
    jumpBackHand: { x: -26, y: -92 },
    strikeYOffset: 6,
    walkStrideScale: 0.86,
    walkArmSwingMul: 0.58,
    idleBobAmp: 2.35,
    idleSwayAmp: 1.15,
    idleShoulderRoll: 0.018,
    idleHeadStabilize: 0.55,
    idleRearHandLock: 0.92,
    idleKneeSpring: 1.05,
    idleWeightShiftX: 0.55,
    idleWristRelax: 1.15,
    walkLiftY: 8.6,
    walkBobAmp: 3.15,
    walkLeanFwd: 0.065,
    walkLeanBack: -0.04,
    walkHipShift: 2.0,
    walkHeadStabilize: 0.50,
    walkRearHandLock: 0.90,
    walkKneeDrive: 0.86,
    walkCenterOffset: 2.0,
    walkGaitWeight: 1.16,
    walkArmPhaseLag: 0.28,
    strike1LOpenFront: true,
    strike1MOpenBack: true,
    crouch1OpenFront: true,
    air1OpenFront: true,
    guardHandFollow: true,
    punchLeanMul: 0.92,
    kickLeanMul: 0.88,
    attackFrontElbowBend: -1,
    jumpPelvisOffset: 6,
    jumpSpreadX: 6,
  },
  neckWidth: 11.4,
  handRadius: 7.8,
  arms: {
    mode: 'longSleeve',
    sleeveCuffMul: 0.72,
  },
  openHandWorldAligned: true,
  face: {
    eyeNearW: 3.65,
    eyeFarW: 2.85,
    eyeH: 2.75,
    eyeFarH: 2.5,
    eyeNearX: 3.2,
    eyeFarX: 11.9,
    eyeYOffset: -0.2,
    eyeAlmond: true,
    eyeTilt: -0.03,
    irisBounceColor: '#7BE096',
    largeEyeOutline: false,
    browWidth: 2.35,
    browTaper: 0.76,
    fierceBrowNearOuterY: 5.5,
    fierceBrowNearInnerY: 3.1,
    fierceBrowFarInnerY: 3.2,
    fierceBrowFarOuterY: 5.2,
    happyBrowSlanted: true,
    eyeUpperLidWeight: 1.88,
    eyeLowerLidWeight: 1.0,
    eyeCatchlightScale: 1.28,
    earX: -12.2,
    earY: 1.4,
    mouthXOffset: 0.4,
    mouthYOffset: -0.45,
    mouthScale: 0.98,
  },

  getStancePose() {
    // Wide relaxed plush squat matching portrait_3de10712: open splayed hands out from hoodie sleeves
    return {
      pelvis: { x: 0, y: -47 },
      torsoLean: 0.045,
      headTilt: -0.035,
      chestTurn: 0.16,
      frontHand: { x: 36, y: -36 },
      backHand: { x: -34, y: -36 },
      frontWristTilt: 0.09,
      backWristTilt: -0.07,
      frontElbowBend: -1,
      backElbowBend: 1,
      frontFoot: { x: 34, y: 0 },
      backFoot: { x: -33, y: 0 },
      frontKneeBias: -1,
      backKneeBias: -1,
      groundFeet: true,
      expression: 'happy',
      handOpenFront: true,
      handOpenBack: true,
    };
  },

  poseOverrides: {
    attack1L({ base, f }) {
      const ext = f === 1 ? 1 : f === 2 ? 0.85 : f === 0 ? -0.24 : 0.18;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x + ext * 6.5, y: base.pelvis.y + (fwd > 0 ? 1.5 : 0.5) },
        torsoLean: base.torsoLean + ext * 0.18,
        chestTurn: Math.min(0.86, Math.max(0.10, base.chestTurn + ext * 0.28)),
        frontHand: {
          x: ext < 0 ? lerp(32, 24, -ext) : lerp(32, 71, fwd),
          y: ext < 0 ? lerp(-68, -64, -ext) : lerp(-68, -92, fwd),
        },
        backHand: { x: -20, y: -56 },
        frontWristTilt: ext > 0.35 ? -0.62 : 0.06,
        backWristTilt: -0.08,
        frontElbowBend: -1,
        backElbowBend: -1,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: false,
        expression: f === 1 ? 'fierce' : base.expression,
        smear: f === 1 ? { kind: 'punch', x: 64, y: -92, radius: 24, angle: -0.02, intensity: 0.86 } : undefined,
      };
    },
    attack1M({ base, f }) {
      const ext = f === 0 ? -0.28 : f === 1 ? 0.58 : f === 2 ? 1 : f === 3 ? 0.72 : 0.15;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x + ext * 8.5, y: base.pelvis.y + (fwd > 0 ? 2.5 : 1) },
        torsoLean: base.torsoLean + ext * 0.24,
        chestTurn: ext < 0 ? lerp(base.chestTurn, -0.18, -ext) : 0.88 * fwd,
        backHand: {
          x: ext < 0 ? lerp(-26, -34, -ext) : lerp(-26, 70, fwd),
          y: ext < 0 ? lerp(-60, -58, -ext) : lerp(-60, -89, fwd),
        },
        frontHand: { x: 14, y: -64 },
        frontWristTilt: -0.14,
        backWristTilt: ext > 0.35 ? -0.58 : -0.06,
        frontElbowBend: 1,
        backElbowBend: 1,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: false,
        frontFoot: { x: base.frontFoot.x + 6 * fwd, y: 0 },
        expression: f >= 1 && f <= 3 ? 'shout' : 'fierce',
        smear: f === 2 ? { kind: 'punch', x: 62, y: -89, radius: 27, angle: 0, intensity: 0.96 } : undefined,
      };
    },
    attack1H({ base, f }) {
      const ext = f === 0 ? -0.30 : f === 1 ? -0.42 : f === 2 ? 1.0 : f === 3 ? 1.0 : f === 4 ? 0.56 : 0.1;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x + ext * 11, y: base.pelvis.y + (ext > 0 ? 4 : -1) },
        torsoLean: base.torsoLean + ext * 0.30,
        headTilt: base.headTilt - fwd * 0.05,
        chestTurn: ext < 0 ? lerp(base.chestTurn, -0.12, -ext) : 0.92 * fwd,
        frontHand: {
          x: ext < 0 ? lerp(34, 18, -ext) : lerp(34, 73, fwd),
          y: ext < 0 ? lerp(-72, -74, -ext) : lerp(-72, -92, fwd),
        },
        backHand: { x: -20, y: -62 },
        frontWristTilt: ext > 0.5 ? 0.08 : base.frontWristTilt,
        backWristTilt: 0.14,
        frontElbowBend: -1,
        backElbowBend: -1,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: base.frontFoot.x + 10 * fwd, y: 0 },
        backFoot: { x: base.backFoot.x - 3 * fwd, y: 0 },
        expression: f >= 2 && f <= 4 ? 'shout' : 'fierce',
        smear: f === 2 || f === 3 ? { kind: 'punch', x: 60, y: -92, radius: 30, angle: 0, intensity: 1.0 } : undefined,
      };
    },
    attack2L({ base, f }) {
      const ext = f === 1 ? 1 : f === 2 ? 0.76 : 0.14;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 2, y: base.pelvis.y + 1.5 },
        torsoLean: -0.10 * ext,
        headTilt: 0.04 * ext,
        frontFoot: { x: lerp(base.frontFoot.x, 64, ext), y: lerp(0, -45, ext) },
        frontFootTilt: -0.06 * ext,
        backFoot: { x: -14, y: 0 },
        frontHand: { x: 24, y: -74 },
        backHand: { x: -28, y: -66 },
        frontWristTilt: 0.08,
        backWristTilt: -0.06,
        frontElbowBend: -1,
        backElbowBend: 1,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: false,
        expression: 'fierce',
        smear: f === 1 ? { kind: 'kick', x: 60, y: -45, radius: 26, angle: 0.08, intensity: 0.84 } : undefined,
      };
    },
    attack2M({ base, f }) {
      const ext = f === 0 ? -0.18 : f === 1 ? 0.64 : f === 2 ? 1 : f === 3 ? 0.72 : 0.14;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 4 * fwd, y: base.pelvis.y + 1.5 },
        torsoLean: -0.24 * fwd,
        headTilt: 0.06 * fwd,
        frontFoot: {
          x: ext < 0 ? lerp(base.frontFoot.x, 12, -ext) : lerp(base.frontFoot.x, 70, fwd),
          y: ext < 0 ? lerp(0, -32, -ext) : lerp(0, -73, fwd),
        },
        frontFootTilt: ext < 0 ? 0.10 * -ext : -0.12 * fwd,
        backFoot: { x: -15, y: 0 },
        frontHand: { x: 22, y: -80 },
        backHand: { x: -30, y: -72 },
        frontWristTilt: -0.1,
        backWristTilt: 0.1,
        frontElbowBend: -1,
        backElbowBend: 1,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: false,
        expression: f >= 1 && f <= 3 ? 'shout' : 'fierce',
        smear: f === 2 ? { kind: 'kick', x: 63, y: -73, radius: 29, angle: -0.14, intensity: 0.96 } : undefined,
      };
    },
    attack2H({ base, f }) {
      const ext = f === 0 ? -0.22 : f === 1 ? -0.30 : f === 2 ? 0.96 : f === 3 ? 1.0 : f === 4 ? 0.56 : 0.1;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x + 4 * fwd, y: lerp(base.pelvis.y, -40, fwd) },
        torsoLean: -0.31 * fwd + (ext < 0 ? 0.07 * -ext : 0),
        headTilt: 0.07 * fwd,
        frontFoot: {
          x: ext < 0 ? lerp(base.frontFoot.x, 14, -ext) : lerp(base.frontFoot.x, 71, fwd),
          y: ext < 0 ? lerp(0, -30, -ext) : lerp(0, -18, fwd),
        },
        frontFootTilt: 0.14 * fwd,
        backFoot: { x: -19, y: 0 },
        frontHand: { x: 14, y: -64 },
        backHand: { x: -28, y: -56 },
        frontWristTilt: -0.1,
        backWristTilt: 0.12,
        frontElbowBend: -1,
        backElbowBend: 1,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: false,
        expression: f >= 2 && f <= 4 ? 'shout' : 'fierce',
        smear: f === 2 || f === 3 ? { kind: 'kick', x: 60, y: -23, radius: 29, angle: 0.08, intensity: 1.0 } : undefined,
      };
    },
    crouchAttack1({ base, f }) {
      const ext = f === 1 ? 1 : f === 2 ? 0.72 : 0.12;
      return {
        ...base,
        pelvis: { x: base.pelvis.x + 4 * ext, y: -34.5 },
        torsoLean: lerp(0.18, 0.30, ext),
        headTilt: -0.06,
        chestTurn: Math.min(0.88, base.chestTurn + 0.28 * ext),
        frontHand: { x: lerp(28, 65, ext), y: -58 },
        backHand: { x: -24, y: -46 },
        frontWristTilt: ext > 0.35 ? -0.58 : 0.08,
        backWristTilt: -0.06,
        frontElbowBend: -1,
        backElbowBend: 1,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: false,
        frontFoot: { x: 32.5 + 2 * ext, y: 0 },
        backFoot: { x: -32.5 - ext, y: 0 },
        expression: 'fierce',
        smear:
          f === 1 || f === 2
            ? { kind: 'punch', x: lerp(54, 60, ext), y: -58, radius: 24, angle: 0, intensity: f === 1 ? 0.88 : 0.48 }
            : undefined,
      };
    },
    crouchAttack2({ base, f }) {
      const ext = f === 1 ? 0.72 : f === 2 ? 1.0 : f === 3 ? 0.7 : 0.15;
      return {
        ...base,
        pelvis: { x: base.pelvis.x + 5 * ext, y: -32.5 },
        torsoLean: -0.22 * ext,
        headTilt: 0.06 * ext,
        chestTurn: -0.16 * ext,
        frontFoot: { x: lerp(32.5, 70, ext), y: -8 * ext },
        frontFootTilt: 0.16 * ext,
        backFoot: { x: -28, y: 0 },
        frontHand: { x: 16, y: -50 },
        backHand: { x: -28, y: -41 },
        frontWristTilt: -0.1,
        backWristTilt: 0.14,
        frontElbowBend: -1,
        backElbowBend: 1,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: false,
        expression: 'shout',
        smear: f === 2 ? { kind: 'kick', x: 62, y: -16, radius: 25, angle: 0.04, intensity: 0.96 } : undefined,
      };
    },
    airAttack1({ base, f }) {
      const ext = f >= 1 && f <= 2 ? 1 : 0.3;
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: 2 * ext, y: -67 },
        torsoLean: 0.33 * ext,
        headTilt: -0.07 * ext,
        chestTurn: 0.72 * ext,
        frontHand: { x: lerp(24, 65, ext), y: -76 },
        backHand: { x: -24, y: -82 },
        frontWristTilt: ext > 0.4 ? -0.55 : 0.1,
        backWristTilt: 0.12,
        frontElbowBend: -1,
        backElbowBend: 1,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: false,
        frontFoot: { x: 25, y: -32 },
        backFoot: { x: -28, y: -21 },
        frontFootTilt: 0.14,
        backFootTilt: 0.18,
        expression: 'shout',
        smear: f === 1 || f === 2 ? { kind: 'punch', x: 60, y: -76, radius: 28, angle: 0.24, intensity: 0.96 } : undefined,
      };
    },
    airAttack2({ base, f }) {
      const ext = f >= 1 && f <= 2 ? 1 : 0.3;
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: -4, y: -67 },
        torsoLean: -0.26 * ext,
        headTilt: 0.08 * ext,
        chestTurn: 0.38 * ext,
        frontFoot: { x: lerp(22, 69, ext), y: lerp(-31, -49, ext) },
        frontFootTilt: 0.14 * ext,
        backFoot: { x: -27, y: -33 },
        backFootTilt: 0.2,
        frontHand: { x: 18, y: -84 },
        backHand: { x: -26, y: -78 },
        frontWristTilt: -0.1,
        backWristTilt: 0.12,
        frontElbowBend: -1,
        backElbowBend: 1,
        frontKneeBias: -1,
        backKneeBias: -1,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: false,
        expression: 'shout',
        smear: f === 1 || f === 2 ? { kind: 'kick', x: 60, y: -49, radius: 29, angle: 0.24, intensity: 0.98 } : undefined,
      };
    },
    blockStand({ base, f }) {
      const brace = f === 1 ? 1 : 0.48;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 4 * brace, y: base.pelvis.y + 3 },
        torsoLean: -0.05,
        headTilt: 0.07 * brace,
        chestTurn: 0.12,
        frontHand: { x: 26, y: -86 },
        backHand: { x: 12, y: -74 },
        frontWristTilt: -0.18,
        backWristTilt: 0.16,
        frontElbowBend: -1,
        backElbowBend: 1,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 28, y: 0 },
        backFoot: { x: -28, y: 0 },
        expression: 'fierce',
      };
    },
    blockCrouch({ base, f }) {
      const brace = f === 1 ? 1 : 0.48;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 4 * brace, y: -34.5 },
        torsoLean: 0.12,
        headTilt: 0.06 * brace,
        chestTurn: 0.12,
        frontHand: { x: 26, y: -62 },
        backHand: { x: 10, y: -52 },
        frontWristTilt: -0.16,
        backWristTilt: 0.14,
        frontElbowBend: -1,
        backElbowBend: 1,
        handOpenFront: false,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 32, y: 0 },
        backFoot: { x: -32, y: 0 },
        expression: 'fierce',
      };
    },
    hitstun({ base, f }) {
      const recoil = f === 0 ? 0.82 : f === 1 ? 1.04 : 0.46;
      return {
        ...base,
        pelvis: { x: -8 * recoil, y: base.pelvis.y + 4 },
        torsoLean: -0.30 * recoil,
        headTilt: -0.28 * recoil,
        chestTurn: -0.22 * recoil,
        frontHand: { x: 24 + recoil * 5, y: -86 + recoil * 4 },
        backHand: { x: -34 - recoil * 2, y: -72 },
        frontWristTilt: -0.18 * recoil,
        backWristTilt: 0.16 * recoil,
        frontElbowBend: -1,
        backElbowBend: 1,
        handOpenFront: true,
        handOpenBack: true,
        frontFoot: { x: 26 + recoil * 2, y: 0 },
        backFoot: { x: -30 - recoil * 2, y: 0 },
        expression: 'hurt',
      };
    },
    defeat({ base }) {
      return {
        ...base,
        pelvis: { x: -4, y: -33 },
        torsoLean: 0.40,
        headTilt: 0.22,
        chestTurn: 0.12,
        frontHand: { x: 18, y: -27 },
        backHand: { x: -20, y: -25 },
        frontWristTilt: 0.12,
        backWristTilt: -0.08,
        frontElbowBend: -1,
        backElbowBend: 1,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: true,
        frontFoot: { x: 24, y: 0 },
        backFoot: { x: -26, y: 0 },
        expression: 'hurt',
      };
    },
  },

  buildSpecial1Pose({ base, f }) {
    const rush = f === 0 ? -0.30 : f <= 4 ? 1 : 0.28;
    return {
      ...base,
      pelvis: { x: base.pelvis.x + rush * 15, y: base.pelvis.y + 3.5 },
      torsoLean: f === 0 ? -0.08 : 0.58 * Math.max(0.15, rush),
      headTilt: -0.06 * Math.max(0, rush),
      chestTurn: -0.58,
      frontHand: { x: 29, y: -72 },
      backHand: { x: -18, y: -76 },
      frontElbowBend: -1,
      backElbowBend: 1,
      handOpenFront: false,
      handOpenBack: false,
      openHandWorldAligned: false,
      frontFoot: { x: 36, y: 0 },
      backFoot: { x: -32, y: -5 * Math.max(0, rush) },
      expression: f >= 1 ? 'shout' : 'fierce',
      smear: f >= 1 && f <= 4 ? { kind: 'aura', x: 48, y: -84, radius: 38, angle: 0, intensity: 1.02 } : undefined,
    };
  },

  buildSpecial2Pose({ base, f }) {
    const reach = f <= 1 ? 0.55 : f === 2 ? 1.0 : f <= 4 ? 0.72 : 0.25;
    const fHandY = f === 0 ? -96 : f === 1 ? -114 : f === 2 ? -124 : f <= 4 ? -38 : -68;
    const bHandY = f === 0 ? -92 : f === 1 ? -110 : f === 2 ? -120 : f <= 4 ? -36 : -64;
    return {
      ...base,
      pelvis: { x: base.pelvis.x + 8 * reach, y: f >= 3 && f <= 4 ? -41 : base.pelvis.y - (f === 2 ? 3 : 0) },
      torsoLean: f >= 3 && f <= 4 ? 0.50 : f <= 2 ? -0.06 : 0.16,
      headTilt: f <= 2 ? -0.07 : 0.04,
      frontHand: { x: f <= 2 ? 58 + f * 3 : 56, y: fHandY },
      backHand: { x: f <= 2 ? 40 + f * 3 : 38, y: bHandY },
      frontWristTilt: f <= 2 ? -0.36 : 0.1,
      backWristTilt: f <= 2 ? -0.30 : 0.1,
      frontElbowBend: 1,
      backElbowBend: 1,
      handOpenFront: true,
      handOpenBack: true,
      openHandWorldAligned: false,
      frontFoot: { x: 34, y: 0 },
      backFoot: { x: -32, y: 0 },
      expression: 'shout',
      smear: f >= 2 && f <= 4 ? { kind: 'slam', x: 54, y: f === 2 ? -112 : -41, radius: 34, angle: 0, intensity: 1.06 } : undefined,
    };
  },

  buildIntroPose({ base, t }) {
    // Unbothered Iron Foreman settle: tall casual stance -> easy drop into wide open-hand plush squat (t=1 === base)
    const raw = Math.min(1, t * 1.18);
    const settle = raw * raw * (3 - 2 * raw);
    const flare = Math.sin(Math.min(1, t) * Math.PI) * 5.0;
    return {
      ...base,
      pelvis: {
        x: lerp(-4, base.pelvis.x, settle),
        y: lerp(-51, base.pelvis.y, settle),
      },
      torsoLean: lerp(-0.02, base.torsoLean, settle),
      headTilt: lerp(0.03, base.headTilt, settle),
      chestTurn: lerp(0.08, base.chestTurn, settle),
      frontHand: {
        x: lerp(32, base.frontHand.x, settle) + flare * 0.6,
        y: lerp(-54, base.frontHand.y, settle) - flare * 0.4,
      },
      backHand: {
        x: lerp(-28, base.backHand.x, settle) - flare * 0.5,
        y: lerp(-50, base.backHand.y, settle) - flare * 0.4,
      },
      frontWristTilt: lerp(-0.04, base.frontWristTilt ?? 0.08, settle),
      backWristTilt: lerp(0.04, base.backWristTilt ?? -0.06, settle),
      frontFoot: { x: lerp(26, base.frontFoot.x, settle), y: 0 },
      backFoot: { x: lerp(-26, base.backFoot.x, settle), y: 0 },
      expression: 'happy',
    };
  },

  buildVictoryIntroPose({ base, f, count, t }) {
    // Casually rises out of squat, brushes hoodie shoulder, and preps into heavy stomp
    const rawT = Math.min(1, t * 1.3);
    const standT = rawT * rawT * (3 - 2 * rawT);
    const brushWave = f >= 2 && f <= 4 ? Math.sin(((f - 2) / 2) * Math.PI) : 0;
    const prepOut = f === 5 ? 1 : 0;
    return {
      ...base,
      pelvis: { x: 0, y: lerp(base.pelvis.y, -49, standT) },
      torsoLean: lerp(base.torsoLean, -0.02, standT),
      headTilt: f >= 2 && f <= 4 ? -0.07 : lerp(base.headTilt, -0.03, standT),
      chestTurn: lerp(base.chestTurn, 0.20, standT),
      frontHand: {
        x: prepOut ? 26 : lerp(base.frontHand.x, 14, standT) + brushWave * 15,
        y: prepOut ? -84 : lerp(base.frontHand.y, -92, standT) - brushWave * 4.0,
      },
      backHand: {
        x: prepOut ? -26 : lerp(base.backHand.x, -29, standT),
        y: prepOut ? -70 : lerp(base.backHand.y, -58, standT),
      },
      frontWristTilt: 0.08,
      backWristTilt: -0.06,
      frontElbowBend: 1,
      backElbowBend: 1,
      handOpenFront: true,
      handOpenBack: true,
      frontFoot: { x: lerp(base.frontFoot.x, 28, standT), y: 0 },
      backFoot: { x: lerp(base.backFoot.x, -29, standT), y: 0 },
      expression: 'happy',
    };
  },

  buildVictoryActionPose({ base, f, count }) {
    // Seamless lift from shoulder brush into heavy bouncer stomp -> relaxed confident chest fold
    if (f <= 2) {
      const lift = f / 2;
      const smoothLift = lift * lift * (3 - 2 * lift);
      return {
        ...base,
        groundFeet: f === 0,
        pelvis: { x: 0, y: -49 },
        torsoLean: lerp(-0.02, -0.04, smoothLift),
        frontHand: { x: lerp(26, 44, smoothLift), y: lerp(-84, -92, smoothLift) },
        backHand: { x: lerp(-26, -42, smoothLift), y: lerp(-70, -88, smoothLift) },
        frontWristTilt: 0.12,
        backWristTilt: -0.1,
        frontElbowBend: -1,
        backElbowBend: 1,
        handOpenFront: true,
        handOpenBack: true,
        frontFoot: { x: lerp(28, 26, smoothLift), y: -32 * smoothLift },
        frontFootTilt: -0.14 * smoothLift,
        backFoot: { x: -29, y: 0 },
        expression: f === 0 ? 'happy' : 'shout',
      };
    }
    const slamT = (f - 3) / Math.max(1, count - 4);
    const foldT = slamT * slamT * (3 - 2 * slamT);
    return {
      ...base,
      groundFeet: true,
      pelvis: { x: 0, y: f === 3 ? -43 : -49 },
      torsoLean: f === 3 ? 0.09 : -0.02,
      headTilt: lerp(-0.02, -0.05, foldT),
      frontHand: { x: lerp(38, -4, foldT), y: lerp(-86, -77, foldT) },
      backHand: { x: lerp(-34, 15, foldT), y: lerp(-84, -75, foldT) },
      frontWristTilt: 0.08,
      backWristTilt: -0.08,
      frontElbowBend: -1,
      backElbowBend: 1,
      handOpenFront: f === 3,
      handOpenBack: f === 3,
      frontFoot: { x: 32, y: 0 },
      backFoot: { x: -31, y: 0 },
      expression: f === 3 ? 'shout' : 'happy',
      smear:
        f <= 4
          ? {
              kind: 'slam',
              x: 32,
              y: -14,
              radius: 26,
              angle: 0,
              intensity: 1 - slamT * 0.5,
            }
          : undefined,
    };
  },

  buildVictoryHoldPose({ base }, breath) {
    return {
      ...base,
      pelvis: { x: 0, y: -49 + breath * 1.4 },
      torsoLean: -0.02,
      headTilt: -0.05,
      frontHand: { x: -4, y: -77 + breath * 1.4 },
      backHand: { x: 15, y: -75 + breath * 1.4 },
      frontWristTilt: 0.08,
      backWristTilt: -0.08,
      frontElbowBend: -1,
      backElbowBend: 1,
      handOpenFront: false,
      handOpenBack: false,
      frontFoot: { x: 32, y: 0 },
      backFoot: { x: -31, y: 0 },
      expression: 'happy',
    };
  },

  buildVictoryPose({ base }, lift) {
    return {
      ...base,
      pelvis: { x: 0, y: lerp(base.pelvis.y, -49, lift) },
      torsoLean: lerp(base.torsoLean, -0.02, lift),
      headTilt: lerp(base.headTilt, -0.05, lift),
      frontHand: { x: lerp(base.frontHand.x, -4, lift), y: lerp(base.frontHand.y, -77, lift) },
      backHand: { x: lerp(base.backHand.x, 15, lift), y: lerp(base.backHand.y, -75, lift) },
      frontWristTilt: 0.08,
      backWristTilt: -0.08,
      frontElbowBend: -1,
      backElbowBend: 1,
      handOpenFront: false,
      handOpenBack: false,
      frontFoot: { x: lerp(base.frontFoot.x, 32, lift), y: 0 },
      backFoot: { x: lerp(base.backFoot.x, -31, lift), y: 0 },
      expression: 'happy',
    };
  },

  drawShoeAnkleCuff(ctx, pal, isOutlinePass, pad, isNearSide) {
    // Gathered sage elastic jogger cuff overlapping the top rim of Damian's raster white crew sock
    const w = isNearSide ? 13.6 : 12.8;
    const x0 = -w * 0.5;
    const y0 = isNearSide ? -21.2 : -19.8;
    const h = 4.6;
    ctx.save();
    ctx.fillStyle = isOutlinePass ? pal.outline : pal.pants;
    ctx.beginPath();
    ctx.roundRect(x0 - pad, y0 - pad, w + pad * 2, h + pad * 2, 2.0);
    ctx.fill();
    if (!isOutlinePass) {
      ctx.fillStyle = pal.pantsShadow;
      ctx.beginPath();
      ctx.roundRect(x0, y0, w * 0.42, h, 1.6);
      ctx.fill();
      ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x0 + w * 0.30, y0 + 0.6);
      ctx.lineTo(x0 + w * 0.30, y0 + h - 0.6);
      ctx.moveTo(x0 + w * 0.65, y0 + 0.6);
      ctx.lineTo(x0 + w * 0.65, y0 + h - 0.6);
      ctx.stroke();
      ctx.strokeStyle = pal.pantsHighlight ?? '#AFC2B5';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x0 + w * 0.45, y0 + 0.8);
      ctx.lineTo(x0 + w - 1.5, y0 + 0.8);
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.24;
      ctx.beginPath();
      ctx.roundRect(x0, y0, w, h, 2.0);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawFootShoe(ctx, pal, isOutlinePass, pad, isNearSide) {
    // Snug gathered sage jogger cuff + white crew sock + black open-toe recovery slide (damian.jpg)
    ctx.save();
    if (isNearSide) {
      // 3/4 camera-facing front-on recovery slide matching Damian's near foot in damian.jpg
      // White crew sock ankle shaft rising cleanly behind arched strap
      ctx.fillStyle = isOutlinePass ? pal.outline : '#EEF4FA';
      ctx.beginPath();
      ctx.roundRect(-7.2 - pad, -13.0 - pad, 14.2 + pad * 2, 11.4 + pad * 2, 2.8);
      ctx.fill();

      // Wide rounded front-facing black slide footbed
      ctx.fillStyle = isOutlinePass ? pal.outline : pal.shoe;
      ctx.beginPath();
      ctx.roundRect(-10.4 - pad, -3.2 - pad, 21.4 + pad * 2, 5.8 + pad * 2, 3.0 + pad * 0.5);
      ctx.fill();

      // Plump front-facing white sock toes peeking out beneath wide arched black strap
      ctx.fillStyle = isOutlinePass ? pal.outline : '#EEF4FA';
      ctx.beginPath();
      ctx.ellipse(0.4, -0.8, 7.2 + pad * 0.6, 2.8 + pad * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wide domed charcoal-black slide strap arching across forefoot
      ctx.fillStyle = isOutlinePass ? pal.outline : '#2C3034';
      ctx.beginPath();
      ctx.moveTo(-9.6 - pad, -1.8);
      ctx.quadraticCurveTo(0.4, -8.2 - pad, 10.2 + pad, -1.8);
      ctx.lineTo(9.2 + pad, -6.2 - pad * 0.4);
      ctx.quadraticCurveTo(0.4, -10.8 - pad, -8.6 - pad, -6.2 - pad * 0.4);
      ctx.closePath();
      ctx.fill();

      if (!isOutlinePass) {
        // Sock shaft outline, vertical knit rib lines & two-tone cast shadow under jogger cuff
        ctx.strokeStyle = '#D2DEE9';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        for (const rx of [-4.0, 0.0, 4.0]) {
          ctx.moveTo(rx, -9.8);
          ctx.lineTo(rx, -4.4);
        }
        ctx.stroke();
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-7.2, -13.0, 14.2, 11.4, 2.8);
        ctx.stroke();
        ctx.fillStyle = '#CAD6E2';
        ctx.fillRect(-6.6, -10.8, 13.0, 2.3);
        ctx.fillStyle = '#B8C6D4';
        ctx.fillRect(-6.6, -10.8, 5.2, 7.6);

        // Slide sole outline, lower welt bevel & warm ground bounce
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.28;
        ctx.beginPath();
        ctx.roundRect(-10.4, -3.2, 21.4, 5.8, 3.0);
        ctx.stroke();
        ctx.strokeStyle = pal.warmBounce ?? '#474D56';
        ctx.globalAlpha = pal.warmBounce ? 0.34 : 1;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(-8.2, 1.0);
        ctx.lineTo(8.8, 1.0);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Rounded white sock toe highlight & outline
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(0.4, -1.2, 4.8, 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.ellipse(0.4, -0.8, 7.2, 2.8, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Domed slide strap outline, lower core shadow & top cel sheen
        ctx.fillStyle = '#2C3034';
        ctx.beginPath();
        ctx.moveTo(-9.4, -2.0);
        ctx.quadraticCurveTo(0.4, -6.4, 10.0, -2.0);
        ctx.lineTo(8.8, -6.4);
        ctx.quadraticCurveTo(0.4, -10.0, -8.4, -6.4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#181A1D';
        ctx.beginPath();
        ctx.moveTo(-9.4, -2.0);
        ctx.quadraticCurveTo(0.4, -6.4, 10.0, -2.0);
        ctx.lineTo(9.4, -4.0);
        ctx.quadraticCurveTo(0.4, -7.8, -8.8, -4.0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-9.4, -2.0);
        ctx.quadraticCurveTo(0.4, -6.4, 10.0, -2.0);
        ctx.lineTo(8.8, -6.4);
        ctx.quadraticCurveTo(0.4, -10.0, -8.4, -6.4);
        ctx.closePath();
        ctx.stroke();
        ctx.strokeStyle = '#9EA8B6';
        ctx.lineWidth = 1.48;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-6.2, -6.2);
        ctx.quadraticCurveTo(0.4, -8.6, 6.8, -6.2);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 0.88;
        ctx.beginPath();
        ctx.moveTo(-3.4, -7.2);
        ctx.quadraticCurveTo(0.4, -8.4, 4.2, -7.2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineCap = 'butt';
      }

      // Gathered sage elastic jogger cuff overlapping top of sock cleanly with rib lines
      ctx.fillStyle = isOutlinePass ? pal.outline : pal.pants;
      ctx.beginPath();
      ctx.roundRect(-8.2 - pad, -15.2 - pad, 16.0 + pad * 2, 4.6 + pad * 2, 2.1);
      ctx.fill();
      if (!isOutlinePass) {
        ctx.fillStyle = pal.pantsShadow;
        ctx.beginPath();
        ctx.roundRect(-8.2, -15.2, 6.8, 4.6, 1.8);
        ctx.fill();
        ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-3.2, -14.6);
        ctx.lineTo(-3.2, -11.2);
        ctx.moveTo(1.8, -14.6);
        ctx.lineTo(1.8, -11.2);
        ctx.stroke();
        ctx.strokeStyle = '#AFC2B5';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-1.0, -14.4);
        ctx.lineTo(6.2, -14.4);
        ctx.stroke();
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.24;
        ctx.beginPath();
        ctx.roundRect(-8.2, -15.2, 16.0, 4.6, 2.1);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Profile-right far recovery slide matching Damian's lead foot in damian.jpg
    // Exposed white crew sock shaft & rounded sock toes peeking cleanly out front of slide
    ctx.fillStyle = isOutlinePass ? pal.outline : '#EEF4FA';
    ctx.beginPath();
    ctx.roundRect(-7.2 - pad, -13.0 - pad, 13.8 + pad * 2, 12.2 + pad * 2, 2.6);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(15.6 + pad * 0.25, -2.5, 4.8 + pad, 2.35 + pad, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!isOutlinePass) {
      // Sock shaft vertical knit rib lines + outline + cast shadow directly beneath sage jogger cuff
      ctx.strokeStyle = '#D2DEE9';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (const rx of [-3.8, 0.0, 3.6]) {
        ctx.moveTo(rx, -9.8);
        ctx.lineTo(rx, -4.0);
      }
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-7.2, -13.0, 13.8, 12.2, 2.6);
      ctx.stroke();

      ctx.fillStyle = '#CAD6E2';
      ctx.fillRect(-6.7, -10.8, 12.8, 2.3);
      ctx.fillStyle = '#B8C6D4';
      ctx.fillRect(-6.7, -10.8, 4.8, 8.2);

      // White sock toe highlight & outline aligned 1:1 with toe fill
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(15.8, -3.0, 2.8, 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.ellipse(15.6, -2.5, 4.8, 2.35, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Snug gathered sage elastic jogger cuff overlapping top of sock cleanly
    ctx.fillStyle = isOutlinePass ? pal.outline : pal.pants;
    ctx.beginPath();
    ctx.roundRect(-8.0 - pad, -15.2 - pad, 15.2 + pad * 2, 4.6 + pad * 2, 2.1);
    ctx.fill();

    if (!isOutlinePass) {
      ctx.fillStyle = pal.pantsShadow;
      ctx.beginPath();
      ctx.roundRect(-8.0, -15.2, 6.4, 4.6, 1.8);
      ctx.fill();
      ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-3.2, -14.6);
      ctx.lineTo(-3.2, -11.2);
      ctx.moveTo(1.6, -14.6);
      ctx.lineTo(1.6, -11.2);
      ctx.stroke();
      ctx.strokeStyle = '#AFC2B5';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-1.0, -14.4);
      ctx.lineTo(5.6, -14.4);
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.24;
      ctx.beginPath();
      ctx.roundRect(-8.0, -15.2, 15.2, 4.6, 2.1);
      ctx.stroke();
    }

    // Contoured black slide sole + molded heel-cup lip aligned 1:1 across fill and outline
    ctx.fillStyle = isOutlinePass ? pal.outline : pal.shoe;
    ctx.beginPath();
    ctx.roundRect(-9.4 - pad, -2.5 - pad, 30.2 + pad * 2, 4.7 + pad * 2, 2.0 + pad);
    ctx.fill();

    // Slim contoured charcoal slide band over midfoot aligned 1:1 across fill and outline
    ctx.fillStyle = isOutlinePass ? pal.outline : '#2D3032';
    ctx.beginPath();
    ctx.roundRect(-0.6 - pad, -6.0 - pad, 10.6 + pad * 2, 4.8 + pad * 2, 2.2);
    ctx.fill();

    if (!isOutlinePass) {
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.24;
      ctx.beginPath();
      ctx.roundRect(-9.4, -2.5, 30.2, 4.7, 2.0);
      ctx.stroke();

      ctx.strokeStyle = '#4C525C';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-8.4, -1.6);
      ctx.lineTo(-4.6, -1.6);
      ctx.stroke();

      ctx.strokeStyle = pal.warmBounce ?? '#3F434A';
      ctx.globalAlpha = pal.warmBounce ? 0.34 : 1;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-7.6, 0.2);
      ctx.lineTo(18.8, 0.2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.strokeStyle = '#7E8694';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0.8, -4.8);
      ctx.lineTo(8.6, -4.8);
      ctx.stroke();
      ctx.lineCap = 'butt';

      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.26;
      ctx.beginPath();
      ctx.roundRect(-0.6, -6.0, 10.6, 4.8, 2.2);
      ctx.stroke();
    }

    ctx.restore();
  },

  drawHandCuff(ctx, pal, isOutlinePass, pad) {
    // Damian's tapered ribbed hoodie wrist cuff aligned along forearm
    ctx.fillStyle = isOutlinePass ? pal.outline : '#191C21';
    ctx.beginPath();
    ctx.roundRect(-7.8 - pad, -5.6 - pad, 8.6 + pad * 2, 11.2 + pad * 2, 2.6);
    ctx.fill();
    if (!isOutlinePass) {
      ctx.fillStyle = '#0F1115';
      ctx.beginPath();
      ctx.roundRect(-7.6, 1.4, 8.2, 4.0, 1.6);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.42;
      ctx.beginPath();
      ctx.roundRect(-7.8, -5.6, 8.6, 11.2, 2.6);
      ctx.stroke();
      ctx.strokeStyle = '#5B6474';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-5.8, -3.8);
      ctx.lineTo(-5.8, 3.8);
      ctx.moveTo(-3.4, -3.8);
      ctx.lineTo(-3.4, 3.8);
      ctx.moveTo(-1.0, -3.6);
      ctx.lineTo(-1.0, 3.6);
      ctx.stroke();
      ctx.strokeStyle = pal.warmBounce ?? '#909BAA';
      ctx.globalAlpha = pal.warmBounce ? 0.36 : 1;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-6.2, 4.4);
      ctx.lineTo(-0.4, 4.4);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#909BAA';
      ctx.lineWidth = 1.08;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.2, -4.4);
      ctx.lineTo(-0.4, -4.4);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
  },

  drawOpenHandPath(ctx, _r, pad) {
    // Plump splayed fingers plus separated thumb hanging naturally from bunched hoodie cuffs (damian.jpg)
    ctx.moveTo(-6.2 - pad, -3.4 - pad);
    ctx.quadraticCurveTo(0.4, -7.2 - pad, 7.2 + pad, -2.4 - pad);
    ctx.quadraticCurveTo(10.6 + pad, 1.8, 9.7 + pad, 7.5 + pad);
    ctx.quadraticCurveTo(8.5 + pad * 0.2, 8.6 + pad, 7.2 + pad * 0.3, 7.8 + pad);
    ctx.lineTo(5.8, 3.6);
    ctx.lineTo(5.3, 9.2 + pad);
    ctx.quadraticCurveTo(4.1, 10.2 + pad, 2.9, 9.3 + pad);
    ctx.lineTo(2.1, 4.0);
    ctx.lineTo(1.5, 9.9 + pad);
    ctx.quadraticCurveTo(0.3, 10.9 + pad, -0.9, 9.9 + pad);
    ctx.lineTo(-1.6, 4.0);
    ctx.lineTo(-2.5, 8.8 + pad);
    ctx.quadraticCurveTo(-3.6 - pad * 0.2, 9.4 + pad, -4.8 - pad * 0.3, 8.0 + pad);
    ctx.lineTo(-4.4, 3.0);
    ctx.lineTo(-8.2 - pad * 0.4, 5.4 + pad * 0.4);
    ctx.quadraticCurveTo(-9.3 - pad, 1.8, -6.2 - pad, -3.4 - pad);
    ctx.closePath();
  },

  drawOpenHandDetails(ctx, pal) {
    ctx.fillStyle = pal.skinHighlight;
    ctx.beginPath();
    ctx.ellipse(0.3, -2.4, 4.0, 2.0, 0, 0, Math.PI * 2);
    ctx.ellipse(-3.5, 5.4, 0.78, 1.55, 0.14, 0, Math.PI * 2);
    ctx.ellipse(0.3, 6.2, 0.80, 1.75, 0.02, 0, Math.PI * 2);
    ctx.ellipse(4.1, 5.8, 0.78, 1.65, -0.10, 0, Math.PI * 2);
    ctx.ellipse(8.2, 4.6, 0.76, 1.50, -0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.ellipse(0.6, 1.4, 4.0, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Deep palm-cup core shadow & thenar eminence cushion
    ctx.fillStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.beginPath();
    ctx.ellipse(0.5, 2.0, 2.5, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.ellipse(-4.4, 0.4, 2.4, 1.6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.outline;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.24;
    ctx.beginPath();
    ctx.moveTo(-3.4, 2.0);
    ctx.lineTo(-3.8, 6.6);
    ctx.moveTo(-0.5, 2.2);
    ctx.lineTo(-0.3, 7.6);
    ctx.moveTo(2.7, 2.1);
    ctx.lineTo(3.5, 7.4);
    ctx.moveTo(5.8, 1.6);
    ctx.lineTo(7.4, 6.4);
    // Finger joint horizontal crease ticks across all 4 splayed fingers
    ctx.moveTo(-4.1, 4.8);
    ctx.lineTo(-3.1, 4.8);
    ctx.moveTo(-0.4, 5.2);
    ctx.lineTo(0.8, 5.2);
    ctx.moveTo(3.4, 5.0);
    ctx.lineTo(4.5, 5.0);
    ctx.moveTo(7.2, 4.4);
    ctx.lineTo(8.3, 4.2);
    ctx.stroke();
    ctx.strokeStyle = pal.warmBounce ?? pal.skinHighlight;
    ctx.globalAlpha = 0.44;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-4.2, 7.4);
    ctx.lineTo(-3.2, 7.6);
    ctx.moveTo(-0.4, 8.8);
    ctx.lineTo(0.8, 8.8);
    ctx.moveTo(3.5, 8.2);
    ctx.lineTo(4.6, 8.1);
    ctx.moveTo(7.8, 6.8);
    ctx.lineTo(8.8, 6.6);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
  },

  drawTorsoBeforeBody(ctx, len, pal, isOutlinePass, pad) {
    // Damian's thick bunched hoodie hood wrapping behind neck & shoulders (damian.jpg)
    ctx.fillStyle = isOutlinePass ? pal.outline : '#1C2022';
    ctx.beginPath();
    ctx.moveTo(-26.5 - pad, -len + 8.5);
    ctx.quadraticCurveTo(-28.5 - pad, -len - 14.5 - pad, -6.5, -len - 15.5 - pad);
    ctx.quadraticCurveTo(8.0, -len - 13.0 - pad, 18.5 + pad, -len + 1.5);
    ctx.quadraticCurveTo(14.0 + pad, -len + 12.0, 1.0, -len + 10.0);
    ctx.closePath();
    ctx.fill();
    if (!isOutlinePass) {
      ctx.strokeStyle = '#101315';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-8.5, -len + 0.5, 11.8, Math.PI * 1.10, Math.PI * 1.72);
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.46;
      ctx.stroke();
      ctx.strokeStyle = '#758087';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-7.5, -len - 2.2, 12.2, Math.PI * 1.06, Math.PI * 1.82);
      ctx.stroke();
      if (pal.warmBounce) {
        ctx.strokeStyle = pal.warmBounce;
        ctx.globalAlpha = 0.34;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-22.0, -len + 7.2);
        ctx.quadraticCurveTo(-12.5, -len + 10.6, -2.5, -len + 9.2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.lineCap = 'butt';
    }
  },

  drawTorsoDetails(ctx, len, wBot, wTop, pal, motion) {
    // Subtle phase-driven drawstring sway (2π periodic for looping animations, zero frame seams)
    const swing = motion
      ? (motion.loop ? Math.sin(motion.phase) * 1.45 : Math.sin(motion.t * Math.PI) * 1.15) - motion.torsoLean * 5.2
      : 0;

    // Crisp white crew-neck undershirt V-peek seated cleanly inside overlapping hoodie collar (damian.jpg)
    ctx.fillStyle = '#EEF4FA';
    ctx.beginPath();
    ctx.moveTo(-5.8, -len - 1.4);
    ctx.lineTo(7.8, -len - 1.4);
    ctx.lineTo(1.8, -len + 7.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    // Overlapping charcoal hoodie lapel folds flanking white tee peek
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.56;
    ctx.beginPath();
    ctx.arc(1.8, -len + 2.4, 13.0, 0.16, Math.PI - 0.16);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtHighlight;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(1.8, -len + 0.9, 10.6, 0.30, Math.PI - 0.30);
    ctx.stroke();

    // Asymmetric hanging dark-charcoal hoodie drawstrings with eyelets, highlights & swaying aglets
    ctx.fillStyle = '#474B52';
    ctx.beginPath();
    ctx.arc(-1.2, -len + 7.4, 1.7, 0, Math.PI * 2);
    ctx.arc(7.4, -len + 7.0, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7E8694';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.arc(-1.2, -len + 7.4, 1.7, Math.PI * 1.0, Math.PI * 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7.4, -len + 7.0, 1.7, Math.PI * 1.0, Math.PI * 1.8);
    ctx.stroke();

    const s1EndX = -1.7 + swing;
    const s2EndX = 7.9 + swing * 0.85;
    ctx.lineCap = 'round';
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 3.25;
    ctx.beginPath();
    ctx.moveTo(-1.2, -len + 7.6);
    ctx.quadraticCurveTo(-1.4 + swing * 0.45, -len + 16.2, s1EndX, -len + 25.0);
    ctx.moveTo(7.4, -len + 7.2);
    ctx.quadraticCurveTo(7.6 + swing * 0.4, -len + 15.0, s2EndX, -len + 22.8);
    ctx.stroke();
    ctx.strokeStyle = '#3E444E';
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(-1.2, -len + 7.6);
    ctx.quadraticCurveTo(-1.4 + swing * 0.45, -len + 16.2, s1EndX, -len + 24.8);
    ctx.moveTo(7.4, -len + 7.2);
    ctx.quadraticCurveTo(7.6 + swing * 0.4, -len + 15.0, s2EndX, -len + 22.6);
    ctx.stroke();
    // Subtle sunlit highlight filament along drawstrings so they stay crisp against charcoal fleece
    ctx.strokeStyle = '#737D8A';
    ctx.globalAlpha = 0.74;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-0.7, -len + 8.6);
    ctx.quadraticCurveTo(-0.9 + swing * 0.45, -len + 16.2, s1EndX + 0.5, -len + 23.4);
    ctx.moveTo(7.9, -len + 8.4);
    ctx.quadraticCurveTo(8.1 + swing * 0.4, -len + 15.0, s2EndX + 0.5, -len + 21.4);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#252930';
    ctx.fillRect(s1EndX - 1.2, -len + 24.2, 2.4, 2.8);
    ctx.fillRect(s2EndX - 1.2, -len + 22.0, 2.4, 2.8);
    ctx.strokeStyle = '#7B8494';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(s1EndX - 0.7, -len + 24.7);
    ctx.lineTo(s1EndX - 0.7, -len + 26.5);
    ctx.moveTo(s2EndX - 0.7, -len + 22.5);
    ctx.lineTo(s2EndX - 0.7, -len + 24.3);
    ctx.stroke();

    // Soft hoodie torso, shoulder drape & two-tone lower belly fold creases
    ctx.strokeStyle = '#5B646B';
    ctx.lineWidth = 1.75;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wTop * 0.25, -len * 0.74);
    ctx.quadraticCurveTo(wTop * 0.62, -len * 0.56, wTop * 0.76, -len * 0.34);
    ctx.stroke();

    ctx.strokeStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.lineWidth = 2.9;
    ctx.beginPath();
    ctx.moveTo(-wTop * 0.58, -len * 0.60);
    ctx.quadraticCurveTo(-wBot * 0.58, -len * 0.32, -wBot * 0.55, -8);
    ctx.moveTo(-wBot * 0.52, -13.5);
    ctx.quadraticCurveTo(0, -10.0, wBot * 0.54, -13.5);
    ctx.stroke();

    ctx.strokeStyle = pal.shirtShadow;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-wTop * 0.55, -len * 0.60);
    ctx.quadraticCurveTo(-wBot * 0.55, -len * 0.32, -wBot * 0.52, -8);
    ctx.moveTo(-wBot * 0.50, -14.8);
    ctx.quadraticCurveTo(0, -11.4, wBot * 0.52, -14.8);
    ctx.moveTo(wTop * 0.14, -len * 0.42);
    ctx.quadraticCurveTo(wBot * 0.42, -len * 0.25, wBot * 0.52, -len * 0.16);
    ctx.stroke();
    ctx.strokeStyle = pal.warmBounce ?? '#6E7A84';
    ctx.globalAlpha = pal.warmBounce ? 0.44 : 0.35;
    ctx.lineWidth = 1.24;
    ctx.beginPath();
    ctx.moveTo(-wBot * 0.48, -8.5);
    ctx.quadraticCurveTo(0, -5.8, wBot * 0.48, -8.8);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';

    // Ribbed hoodie waist hem with subtle vertical rib ticks & twin-needle hem stitch (damian.jpg)
    ctx.fillStyle = '#1B1D20';
    ctx.fillRect(-wBot + 1.5, -2.5, wBot * 2 - 3, 7.5);
    ctx.strokeStyle = '#3D424A';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    for (const rx of [-20, -12, -4, 10, 18]) {
      ctx.moveTo(rx, -1.5);
      ctx.lineTo(rx, 4.0);
    }
    ctx.stroke();
    ctx.strokeStyle = '#535B66';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-wBot + 3.5, -1.7);
    ctx.lineTo(wBot - 3.5, -1.7);
    ctx.stroke();
    ctx.strokeStyle = '#363C44';
    ctx.setLineDash([1.8, 2.0]);
    ctx.lineWidth = 0.82;
    ctx.beginPath();
    ctx.moveTo(-wBot + 3.5, -3.2);
    ctx.lineTo(wBot - 3.5, -3.2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.48;
    ctx.strokeRect(-wBot + 1.5, -2.5, wBot * 2 - 3, 7.5);

    // Twin sage jogger waist drawstrings hanging cleanly from beneath hoodie hem (damian.jpg)
    const ws1EndX = -0.7 + swing * 0.65;
    const ws2EndX = 4.2 + swing * 0.6;
    ctx.lineCap = 'round';
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.45;
    ctx.beginPath();
    ctx.moveTo(-0.4, 5.2);
    ctx.quadraticCurveTo(-0.55 + swing * 0.3, 9.5, ws1EndX, 13.8);
    ctx.moveTo(4.0, 5.2);
    ctx.quadraticCurveTo(4.1 + swing * 0.25, 9.3, ws2EndX, 13.4);
    ctx.stroke();
    ctx.strokeStyle = pal.pants;
    ctx.lineWidth = 1.32;
    ctx.beginPath();
    ctx.moveTo(-0.4, 5.2);
    ctx.quadraticCurveTo(-0.55 + swing * 0.3, 9.4, ws1EndX, 13.5);
    ctx.moveTo(4.0, 5.2);
    ctx.quadraticCurveTo(4.1 + swing * 0.25, 9.2, ws2EndX, 13.1);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#4C5854';
    ctx.fillRect(ws1EndX - 0.7, 12.2, 1.5, 2.0);
    ctx.fillRect(ws2EndX - 0.7, 11.8, 1.5, 2.0);
  },

  traceHeadBase(ctx, r, pad) {
    // Full youthful chubby cheeks & rounded double-chin jaw contour (portrait_3de10712)
    const rx = r * 1.0 + pad;
    const ry = r * 1.04 + pad;
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 0.96, -ry, rx * 1.08, -ry * 0.1, rx * 1.04, ry * 0.45);
    ctx.bezierCurveTo(rx * 0.96, ry * 0.92, rx * 0.45, ry * 1.06, 0, ry * 1.03);
    ctx.bezierCurveTo(-rx * 0.66, ry * 1.03, -rx * 1.02, ry * 0.7, -rx * 1.0, 0);
    ctx.bezierCurveTo(-rx * 0.98, -ry * 0.7, -rx * 0.66, -ry, 0, -ry);
    ctx.closePath();
  },

  drawHeadOutline(ctx, pad) {
    for (const [cx, cy, cr] of DAMIAN_CURLS) {
      ctx.beginPath();
      ctx.arc(cx, cy, cr + pad, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  drawJawAndFaceShading(ctx, pal) {
    // Soft rounded jaw-cheek shadow + bright rounded cheek highlight (portrait_3de10712)
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.moveTo(-16.5, -5.0);
    ctx.quadraticCurveTo(-8.5, -3.5, -5.5, 9.5);
    ctx.quadraticCurveTo(-2.5, 17.5, 4.5, 18.8);
    ctx.quadraticCurveTo(-13.5, 19.0, -17.5, 4.0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.skinHighlight;
    ctx.beginPath();
    ctx.ellipse(1.2, 4.4, 4.6, 2.8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(2.2, -7.2, 5.4, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.skinHighlight;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1.22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(11.4, 6.2);
    ctx.quadraticCurveTo(13.2, 9.8, 10.2, 14.2);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
  },

  drawHairAndBeard(ctx, pal) {
    // Layered skin-fade temple behind ear tuned to warmer peach-tan portrait tone
    ctx.fillStyle = '#C88E66';
    ctx.beginPath();
    ctx.moveTo(-17.4, -9.5);
    ctx.quadraticCurveTo(-15, -14.5, -5.5, -12.5);
    ctx.lineTo(-7.5, 2);
    ctx.quadraticCurveTo(-14.5, 1.5, -17.4, -4.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#916247';
    ctx.beginPath();
    ctx.moveTo(-17.0, -9.5);
    ctx.quadraticCurveTo(-14.8, -14, -6.5, -12);
    ctx.lineTo(-8.5, -2.5);
    ctx.quadraticCurveTo(-14.2, -2, -17.0, -6);
    ctx.closePath();
    ctx.fill();

    // Textured curly dark-brown afro (tight varied perimeter curls, two-tone cel shadow & fine inner curl loops)
    ctx.fillStyle = pal.outline;
    for (const [cx, cy, cr] of DAMIAN_CURLS) {
      ctx.beginPath();
      ctx.arc(cx, cy, cr + 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#1D0D08';
    for (const [cx, cy, cr] of DAMIAN_CURLS) {
      ctx.beginPath();
      ctx.arc(cx - 0.25, cy + 1.35, cr * 0.98, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = pal.hairShadow;
    for (const [cx, cy, cr] of DAMIAN_CURLS) {
      ctx.beginPath();
      ctx.arc(cx, cy + 0.6, cr * 0.96, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = pal.hair;
    for (const [cx, cy, cr] of DAMIAN_CURLS) {
      ctx.beginPath();
      ctx.arc(cx + 0.2, cy - 0.4, cr * 0.92, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = pal.hairShadow;
    ctx.lineWidth = 1.18;
    for (const [cx, cy, cr] of DAMIAN_CURLS.slice(0, 14)) {
      ctx.beginPath();
      ctx.arc(cx, cy, cr * 0.84, Math.PI * 1.02, Math.PI * 1.98);
      ctx.stroke();
    }
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.56;
    ctx.lineWidth = 1.08;
    for (const [cx, cy, cr] of DAMIAN_CURLS.slice(1, 13)) {
      ctx.beginPath();
      ctx.arc(cx + 0.4, cy - 0.2, cr * 0.54, 0.35, Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.hairHighlight;
    for (const [cx, cy] of [[-10.2, -19.2], [-4.8, -21.6], [0.6, -22.2], [6.0, -21.0], [10.6, -18.2]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#B87E62';
    ctx.lineWidth = 1.32;
    ctx.lineCap = 'round';
    for (const [cx, cy, cr] of DAMIAN_CURLS.slice(3, 10)) {
      ctx.beginPath();
      ctx.arc(cx + 0.3, cy - 0.4, cr * 0.72, -Math.PI * 0.75, -Math.PI * 0.12);
      ctx.stroke();
    }
    ctx.strokeStyle = '#E6B79E';
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.08;
    for (const [cx, cy, cr] of DAMIAN_CURLS.slice(4, 8)) {
      ctx.beginPath();
      ctx.arc(cx + 0.4, cy - 0.7, cr * 0.82, -Math.PI * 0.72, -Math.PI * 0.22);
      ctx.stroke();
    }
    ctx.strokeStyle = pal.warmBounce ?? '#B87E62';
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 1.0;
    for (const [cx, cy, cr] of DAMIAN_CURLS.slice(0, 4)) {
      ctx.beginPath();
      ctx.arc(cx - 0.2, cy + 0.4, cr * 0.78, Math.PI * 0.48, Math.PI * 0.98);
      ctx.stroke();
    }
    // Fine inner curl texture loops for dense coiled portrait afro depth
    ctx.strokeStyle = pal.hairShadow;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 0.95;
    for (const [cx, cy, cr] of DAMIAN_CURLS.slice(1, 16)) {
      ctx.beginPath();
      ctx.arc(cx - 0.3, cy + 0.3, cr * 0.40, -0.5, Math.PI * 0.9);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Crisp squared temple hairline corner so the coiled fade blends cleanly into skin
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.50;
    ctx.lineWidth = 1.08;
    ctx.beginPath();
    ctx.moveTo(-12.2, -10.8);
    ctx.quadraticCurveTo(-9.6, -12.8, -6.2, -12.0);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
  },

  drawAfterEyes(ctx, _nearX, _farX, _eyeY, _pal, hurt) {
    // Soft warm youthful cheek flush (muted slightly under hitstun/knockdown)
    ctx.fillStyle = hurt ? 'rgba(225, 130, 100, 0.12)' : 'rgba(225, 130, 100, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0.6, 5.0, 3.8, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  },

  drawNose(ctx) {
    // Short upturned button nose with subtle nostril shadow (portrait_3de10712)
    ctx.moveTo(8.5, 0.2);
    ctx.quadraticCurveTo(11.1, 2.1, 8.2, 3.4);
    ctx.moveTo(6.3, 3.0);
    ctx.quadraticCurveTo(7.1, 3.6, 7.8, 3.2);
  },

  drawBeforeMouth(ctx, pal) {
    // Subtle nose-tip sheen, warm double-chin shadow fold & plump chin cushion matching portrait_3de10712
    ctx.fillStyle = pal.skinHighlight;
    ctx.beginPath();
    ctx.ellipse(9.4, 1.5, 1.1, 0.7, 0, 0, Math.PI * 2);
    ctx.ellipse(7.9, 11.4, 2.5, 1.1, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(5.1, 12.6, 5.6, 0.22, Math.PI - 0.32);
    ctx.stroke();
    ctx.lineCap = 'butt';
  },

  drawHappyMouth(ctx, pal) {
    // Confident warm closed smirk with subtle corner crease matching portrait_3de10712 / damian.jpg
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(3.4, 7.6);
    ctx.quadraticCurveTo(8.2, 9.2, 11.8, 7.2);
    ctx.stroke();
    if (pal) {
      ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
      ctx.lineWidth = 1.38;
      ctx.beginPath();
      ctx.moveTo(6.0, 10.6);
      ctx.quadraticCurveTo(8.0, 11.3, 9.8, 10.5);
      ctx.arc(2.6, 7.4, 1.4, 1.4, 3.3);
      ctx.stroke();
      ctx.strokeStyle = pal.skinHighlight;
      ctx.globalAlpha = 0.58;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(6.4, 11.6);
      ctx.quadraticCurveTo(8.0, 12.1, 9.5, 11.4);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.lineCap = 'butt';
  },

  drawBackLegDetails(ctx, { backLeg, pal }) {
    // Prominent two-tone slate-sage crescent shadow patch across far knee (portrait_3de10712)
    ctx.fillStyle = pal.pantsDeepShadow ?? '#46524F';
    ctx.beginPath();
    ctx.moveTo(backLeg.mid.x - 6.5, backLeg.mid.y - 3.5);
    ctx.quadraticCurveTo(backLeg.mid.x + 2, backLeg.mid.y + 4.8, backLeg.mid.x + 8.5, backLeg.mid.y - 1.5);
    ctx.quadraticCurveTo(backLeg.mid.x + 2, backLeg.mid.y + 10.6, backLeg.mid.x - 6.5, backLeg.mid.y + 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.pantsShadow;
    ctx.beginPath();
    ctx.moveTo(backLeg.mid.x - 6.0, backLeg.mid.y - 3.0);
    ctx.quadraticCurveTo(backLeg.mid.x + 2, backLeg.mid.y + 4.2, backLeg.mid.x + 8.0, backLeg.mid.y - 1.2);
    ctx.quadraticCurveTo(backLeg.mid.x + 2, backLeg.mid.y + 7.6, backLeg.mid.x - 6.0, backLeg.mid.y + 1.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.pantsHighlight ?? '#B4C6BA';
    ctx.lineWidth = 1.55;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(backLeg.mid.x - 4.5, backLeg.mid.y - 5.2);
    ctx.quadraticCurveTo(backLeg.mid.x + 2, backLeg.mid.y - 2.0, backLeg.mid.x + 6.5, backLeg.mid.y - 4.0);
    ctx.stroke();
    ctx.lineCap = 'butt';
  },

  drawFrontLegDetails(ctx, { fHip, frontLeg, pal }) {
    // Sage jogger hip pocket slit, outer side seam, crisp light-sage thigh plane & two-tone knee crescent (damian.jpg)
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.28;
    ctx.beginPath();
    ctx.moveTo(fHip.x - 9, fHip.y + 4);
    ctx.quadraticCurveTo(fHip.x - 3.5, fHip.y + 11, fHip.x + 2, fHip.y + 13);
    ctx.stroke();

    ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
    ctx.globalAlpha = 0.48;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(fHip.x - 7.5, fHip.y + 12.5);
    ctx.quadraticCurveTo(frontLeg.mid.x - 8.2, (fHip.y + frontLeg.mid.y) * 0.5, frontLeg.mid.x - 7.2, frontLeg.mid.y - 5);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = '#AEC0B4';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(fHip.x + 2, fHip.y + 9);
    ctx.quadraticCurveTo(frontLeg.mid.x + 2, (fHip.y + frontLeg.mid.y) * 0.5, frontLeg.mid.x + 4, frontLeg.mid.y - 6);
    ctx.stroke();

    // Inner-thigh / crotch drape crease matching portrait squat
    ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
    ctx.lineWidth = 2.15;
    ctx.beginPath();
    ctx.moveTo(fHip.x - 2, fHip.y + 11);
    ctx.quadraticCurveTo(frontLeg.mid.x - 2, (fHip.y + frontLeg.mid.y) * 0.5 + 2, frontLeg.mid.x - 4, frontLeg.mid.y - 3);
    ctx.stroke();

    ctx.fillStyle = '#434E4B';
    ctx.beginPath();
    ctx.moveTo(frontLeg.mid.x - 7.5, frontLeg.mid.y - 2.6);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1, frontLeg.mid.y + 5.2, frontLeg.mid.x + 8.8, frontLeg.mid.y - 0.2);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1.5, frontLeg.mid.y + 11.4, frontLeg.mid.x - 7.5, frontLeg.mid.y + 4.6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.pantsShadow;
    ctx.beginPath();
    ctx.moveTo(frontLeg.mid.x - 7.5, frontLeg.mid.y - 3.2);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1, frontLeg.mid.y + 4.2, frontLeg.mid.x + 8.6, frontLeg.mid.y - 0.8);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1.5, frontLeg.mid.y + 8.4, frontLeg.mid.x - 7.5, frontLeg.mid.y + 2.2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#C4D6CA';
    ctx.lineWidth = 1.85;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(frontLeg.mid.x - 5.2, frontLeg.mid.y - 5.4);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1.2, frontLeg.mid.y - 1.8, frontLeg.mid.x + 6.8, frontLeg.mid.y - 3.8);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.48;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(frontLeg.mid.x - 5.8, frontLeg.mid.y - 2.2);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1.0, frontLeg.mid.y + 4.0, frontLeg.mid.x + 7.4, frontLeg.mid.y - 0.6);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';

    // Ankle gathered fabric fold right above the jogger cuff
    ctx.strokeStyle = pal.pantsShadow;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(frontLeg.end.x - 5.5, frontLeg.end.y - 14);
    ctx.quadraticCurveTo(frontLeg.end.x, frontLeg.end.y - 12.5, frontLeg.end.x + 5.5, frontLeg.end.y - 14.5);
    ctx.stroke();
  },
};
