import { drawStandardSneakerShoe } from '../artistPrimitives';
import { CharacterPalette, CharacterSpriteProfile, MotionPhaseContext, Pt, lerp } from '../artistTypes';
import { headSheetRegistry } from '../headSheetRegistry';

function drawLorenaQipaoFlap(
  ctx: CanvasRenderingContext2D,
  pelvis: Pt,
  chest: Pt,
  pal: CharacterPalette,
  isOutlinePass: boolean,
  extraPad: number,
  motion?: MotionPhaseContext
) {
  const pad = isOutlinePass ? extraPad : 0;
  const dx = chest.x - pelvis.x;
  const dy = chest.y - pelvis.y;
  const ang = Math.atan2(dy, dx) + Math.PI / 2;
  const sway = motion
    ? (motion.loop ? Math.sin(motion.phase) * 1.65 : Math.sin(motion.t * Math.PI) * 2.4) - motion.torsoLean * 7.5
    : 0;
  const flapLen = Math.min(48.8, Math.max(22.0, -pelvis.y - 6.0));
  const flapScale = flapLen / 48.8;
  const backFlapLen = 42.5 * flapScale;

  ctx.save();
  ctx.translate(pelvis.x, pelvis.y);
  ctx.rotate(ang);

  // Subtle rear qipao skirt corner peeking behind her rear thigh (portrait_dd955a5a)
  ctx.beginPath();
  ctx.moveTo(-11.8 - pad, 1);
  ctx.lineTo(-19.4 + sway * 0.6 - pad, backFlapLen + pad);
  ctx.lineTo(-9.2 + sway * 0.6 + pad * 0.3, backFlapLen + pad);
  ctx.lineTo(-7.8, 1);
  ctx.closePath();
  ctx.fillStyle = isOutlinePass ? pal.outline : pal.shirtDeepShadow ?? pal.shirtShadow;
  ctx.fill();
  if (!isOutlinePass) {
    ctx.strokeStyle = pal.shirtShadow;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-13.2, 6.0);
    ctx.lineTo(-17.4 + sway * 0.55, backFlapLen - 4.0);
    ctx.stroke();
    ctx.strokeStyle = '#ECC25C';
    ctx.lineWidth = 2.25;
    ctx.beginPath();
    ctx.moveTo(-18.2 + sway * 0.6, backFlapLen - 1.9);
    ctx.lineTo(-9.8 + sway * 0.6, backFlapLen - 1.9);
    ctx.stroke();
    ctx.strokeStyle = '#FFF9D6';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-16.8 + sway * 0.6, backFlapLen - 2.7);
    ctx.lineTo(-10.8 + sway * 0.6, backFlapLen - 2.7);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.28;
    ctx.beginPath();
    ctx.moveTo(-11.8, 1);
    ctx.lineTo(-19.4 + sway * 0.6, backFlapLen);
    ctx.lineTo(-9.2 + sway * 0.6, backFlapLen);
    ctx.stroke();
  }

  // Sleek flared trapezoidal front qipao apron panel with gold border (portrait_dd955a5a)
  const traceApron = (p: number) => {
    ctx.beginPath();
    ctx.moveTo(-7.8 - p, 1);
    ctx.lineTo(7.8 + p, 1);
    ctx.lineTo(13.8 + sway + p, flapLen + p);
    ctx.lineTo(-13.8 + sway - p, flapLen + p);
    ctx.closePath();
  };
  traceApron(pad);
  ctx.fillStyle = isOutlinePass ? pal.outline : pal.shirt;
  ctx.fill();

  if (!isOutlinePass) {
    // Hard-edged multi-layer cel shadow on left side of apron + crisp royal-blue highlight wedge
    const innerH = flapLen - 1.6;
    ctx.fillStyle = pal.shirtShadow;
    ctx.beginPath();
    ctx.moveTo(-7.6, 2);
    ctx.lineTo(-0.5, 2);
    ctx.lineTo(-1.1 + sway * 0.9, innerH);
    ctx.lineTo(-12.9 + sway, innerH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.beginPath();
    ctx.moveTo(-7.6, 2);
    ctx.lineTo(-4.2, 2);
    ctx.lineTo(-7.6 + sway * 0.9, innerH);
    ctx.lineTo(-12.9 + sway, innerH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.shirtHighlight;
    ctx.beginPath();
    ctx.moveTo(2.2, 4.0);
    ctx.lineTo(5.8, 4.0);
    ctx.lineTo(9.0 + sway * 0.9, flapLen - 2.6);
    ctx.lineTo(3.2 + sway * 0.9, flapLen - 2.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFAAD3';
    ctx.lineWidth = 1.28;
    ctx.beginPath();
    ctx.moveTo(6.8, 4.2);
    ctx.lineTo(11.6 + sway * 0.9, flapLen - 3.4);
    ctx.stroke();
    ctx.strokeStyle = pal.warmBounce ?? '#E55096';
    ctx.globalAlpha = pal.warmBounce ? 0.44 : 0.45;
    ctx.lineWidth = 1.22;
    ctx.beginPath();
    ctx.moveTo(-6.2, 6.0);
    ctx.lineTo(-10.8 + sway * 0.9, flapLen - 3.8);
    ctx.moveTo(-10.2 + sway * 0.9, flapLen - 5.0);
    ctx.lineTo(10.2 + sway * 0.9, flapLen - 5.0);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Crisp vertical comic cel drape fold running down center-right of apron with soft sunlit ridge beside it
    ctx.strokeStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.2, 7.2);
    ctx.quadraticCurveTo(1.1 + sway * 0.45, flapLen * 0.49, -0.4 + sway * 0.85, flapLen - 7.0);
    ctx.stroke();
    ctx.strokeStyle = '#F77CB6';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(1.6, 9.0);
    ctx.quadraticCurveTo(2.3 + sway * 0.45, flapLen * 0.49, 1.0 + sway * 0.85, flapLen - 8.3);
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Crisp gold trim border hugging the full flared qipao apron hem + subtle inner seam ink
    ctx.strokeStyle = '#ECC25C';
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.moveTo(-7.6, 2.5);
    ctx.lineTo(-12.7 + sway, flapLen - 1.8);
    ctx.lineTo(12.7 + sway, flapLen - 1.8);
    ctx.lineTo(7.6, 2.5);
    ctx.stroke();
    ctx.strokeStyle = '#FFF9D6';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-11.4 + sway, flapLen - 2.8);
    ctx.lineTo(11.4 + sway, flapLen - 2.8);
    ctx.moveTo(7.8, 4.5);
    ctx.lineTo(12.1 + sway, flapLen - 4.2);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-6.6, 4.0);
    ctx.lineTo(-11.4 + sway, flapLen - 3.2);
    ctx.lineTo(11.4 + sway, flapLen - 3.2);
    ctx.lineTo(6.6, 4.0);
    ctx.stroke();
    ctx.globalAlpha = 1;

    traceApron(0);
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.54;
    ctx.stroke();

    // Thick pleated two-tone gold waist sash with softly contoured ends sitting cleanly over apron root (portrait_dd955a5a)
    ctx.fillStyle = '#ECC25C';
    ctx.beginPath();
    ctx.roundRect(-pal.torsoW + 0.2, -3.2, pal.torsoW * 2 - 0.4, 7.8, 2.0);
    ctx.fill();
    ctx.fillStyle = '#C79634';
    ctx.beginPath();
    ctx.roundRect(-pal.torsoW + 0.4, 1.8, pal.torsoW * 2 - 0.8, 2.6, 1.2);
    ctx.fill();
    ctx.strokeStyle = '#FFF9D6';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-pal.torsoW + 1.8, -2.2);
    ctx.quadraticCurveTo(0, -1.8, pal.torsoW - 1.8, -2.2);
    ctx.moveTo(-pal.torsoW + 2.4, 0.7);
    ctx.lineTo(pal.torsoW - 2.4, 0.7);
    ctx.stroke();
    // Horizontal satin sash pleats
    ctx.strokeStyle = '#8A6014';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-pal.torsoW + 2.0, -0.5);
    ctx.quadraticCurveTo(0, 0.5, pal.torsoW - 2.0, -0.7);
    ctx.moveTo(-pal.torsoW + 2.4, 2.2);
    ctx.quadraticCurveTo(1.2, 1.4, pal.torsoW - 2.2, 2.4);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.48;
    ctx.beginPath();
    ctx.roundRect(-pal.torsoW + 0.2, -3.2, pal.torsoW * 2 - 0.4, 7.8, 2.0);
    ctx.stroke();
  }
  ctx.restore();
}

// Joint centers in the 2x Flip Kick cells, in drawing order. Each row records
// pelvis/chest/head, near then far shoulder/elbow/fist, near then far knee/shoe.
const flipKickJoints = [
  [169,247, 204,183, 225,139, 178,180, 157,212, 201,220, 222,182, 238,209, 273,183, 186,315, 121,381, 239,301, 244,380],
  [165,212, 175,148, 178,102, 145,148, 162,177, 214,141, 200,148, 222,176, 269,161, 155,297, 155,386, 242,210, 229,301],
  [144,198, 153,129, 157,86, 119,132, 104,166, 132,175, 171,132, 201,163, 195,101, 130,285, 129,385, 228,190, 202,282],
  [147,228, 100,180, 81,129, 77,179, 61,216, 105,224, 122,167, 149,184, 120,151, 163,304, 129,385, 230,249, 333,253],
  [164,264, 98,263, 53,252, 95,278, 133,304, 177,320, 108,252, 130,249, 106,233, 221,299, 178,366, 253,252, 331,245],
  [181,204, 126,261, 85,313, 121,283, 160,296, 225,283, 128,262, 147,243, 175,237, 281,188, 321,277, 249,139, 321,75],
  [204,224, 204,301, 204,357, 241,305, 247,266, 195,259, 167,305, 160,266, 215,274, 187,123, 187,39, 221,123, 222,39],
  [232,224, 276,286, 285,351, 259,283, 244,261, 249,242, 299,290, 302,262, 235,272, 138,190, 82,166, 182,139, 135,85],
  [174,136, 229,112, 270,145, 228,101, 220,144, 250,185, 234,130, 214,165, 201,169, 136,242, 112,334, 174,240, 147,344],
  [167,306, 191,239, 202,192, 164,235, 153,272, 195,277, 214,237, 227,268, 254,246, 185,355, 126,385, 239,301, 241,384],
  [156,236, 162,164, 181,122, 136,168, 124,208, 171,213, 190,168, 205,205, 239,180, 162,306, 121,384, 220,295, 239,383],
];

export const lorenaProfile: CharacterSpriteProfile = {
  id: 'lorena',
  palette: {
    outline: '#210B16',
    outerOutline: '#240822',
    skin: '#E8A36A',
    skinShadow: '#C27E4E',
    skinDeepShadow: '#9B5D38',
    skinHighlight: '#FAC89A',
    hair: '#4B2B1E',
    hairShadow: '#2B1811',
    hairHighlight: '#82553B',
    shirt: '#EC2179',
    shirtShadow: '#C20A58',
    shirtDeepShadow: '#8B0C40',
    shirtHighlight: '#F264A0',
    chestHighlightAlpha: 0.92,
    leadLimbHighlight: true,
    pants: '#2C2E34',
    pantsShadow: '#1D1F25',
    pantsDeepShadow: '#121419',
    pantsHighlight: '#464B57',
    warmBounce: '#E5B285',
    belt: '#EDC45E',
    buckle: '#E9CC8D',
    shoe: '#ECF5F7',
    shoeAccent: '#B5C7D3',
    accent: '#F472B6',
    eyeColor: '#4A2C1D',
    torsoW: 11.2,
    shoulderW: 29.0,
    bellyBulge: -2.4,
    torsoH: 38,
    armThick: 7.0,
    legThick: 10.6,
    headR: 17.4,
    scaleY: 0.96,
  },
  rig: {
    headScale: 1.0,
    legSeg: 38,
    armSeg: 25.0,
    neckLengthMul: 0.94,
    headOffsetX: 1.0,
    shoulderDrop: 4.5,
    hairTopExtent: 39.0,
    hipBridge: {
      crotchDrop: 11.5,
      fullness: 0.92,
      foldIntensity: 0.55,
    },
    torsoCurveMode: 'hourglass',
    limbCurvature: {
      thighOutBulge: 3.25,
      calfOutBulge: 1.35,
    },
  },
  posture: {
    crouchPelvisY: -32,
    crouchStanceHalfW: 30,
    crouchFrontHand: { x: 36, y: -60 },
    crouchBackHand: { x: 4, y: -48 },
    crouchWristTiltFront: -0.10,
    crouchWristTiltBack: 0.08,
    blockFrontHand: { x: 31, y: -100 },
    blockBackHand: { x: 10, y: -80 },
    blockCrouchFrontHand: { x: 29, y: -64 },
    blockCrouchBackHand: { x: 8, y: -52 },
    blockFrontHandOpen: true,
    jumpFrontHand: { x: 35, y: -112 },
    jumpBackHand: { x: -12, y: -88 },
    strikeYOffset: 2,
    walkStrideScale: 1.05,
    walkArmSwingMul: 0.45,
    idleBobAmp: 1.85,
    idleSwayAmp: 1.25,
    idleShoulderRoll: 0.022,
    idleHeadStabilize: 0.85,
    idleRearHandLock: 0.25,
    idleKneeSpring: 0.78,
    idleWeightShiftX: 0.78,
    idleWristRelax: 0.90,
    walkLiftY: 13.0,
    walkBobAmp: 2.65,
    walkLeanFwd: 0.115,
    walkLeanBack: -0.055,
    walkHipShift: 2.6,
    walkHeadStabilize: 0.82,
    walkRearHandLock: 0.22,
    walkKneeDrive: 1.12,
    walkCenterOffset: 2.5,
    walkGaitWeight: 0.90,
    walkArmPhaseLag: 0.12,
    strike1LOpenFront: true,
    strike1MOpenBack: true,
    strike1HOpenFront: true,
    crouch1OpenFront: true,
    air1OpenFront: true,
    guardHandFollow: true,
    kickLeanMul: 1.08,
    kickHeightOffset: -7,
    jumpPelvisOffset: 0,
    jumpSpreadX: 4,
  },
  neckWidth: 6.4,
  handRadius: 6.4,
  arms: {
    mode: 'capSleeve',
    sleeveCut: 0.52,
    backSleeveFill: '#24292E',
    frontSleeveFill: '#24292E',
    frontSleeveShadow: '#16191E',
    backSleeveStartMul: 0.70,
    backSleeveEndMul: 0.80,
    frontSleeveStartMul: 0.64,
    frontSleeveEndMul: 0.84,
    forearmStartMul: 0.78,
    forearmEndMul: 0.58,
  },
  openHandAngleOffset: 0.42,
  face: {
    eyeNearW: 4.8,
    eyeFarW: 3.75,
    eyeH: 3.75,
    eyeFarH: 3.4,
    eyeNearX: 3.1,
    eyeFarX: 11.9,
    eyeYOffset: -0.2,
    eyeAlmond: true,
    eyeTilt: -0.05,
    irisBounceColor: '#8E583D',
    largeEyeOutline: false,
    browColorFromHairShadow: true,
    browWidth: 1.8,
    browTaper: 0.72,
    eyeUpperLidWeight: 2.0,
    eyeLowerLidWeight: 0.98,
    eyeCatchlightScale: 1.3,
    earX: -11.4,
    earY: 1.4,
    mouthXOffset: 0.25,
    mouthYOffset: -0.5,
    mouthScale: 0.9,
  },

  getStancePose() {
    // Wide athletic stance matching portrait_dd955a5a: open lead martial knife-hand forward, rear fist tucked firmly at the gold sash. Strictly unarmed.
    return {
      pelvis: { x: -3, y: -43 },
      torsoLean: 0.12,
      headTilt: -0.02,
      chestTurn: 0.38,
      frontHand: { x: 46, y: -97 },
      backHand: { x: 6, y: -63 },
      frontWristTilt: -0.10,
      backWristTilt: 0.08,
      frontElbowBend: 1,
      backElbowBend: 1,
      frontFoot: { x: 36, y: 0 },
      backFoot: { x: -38, y: 0 },
      frontKneeBias: -1,
      backKneeBias: -1,
      groundFeet: true,
      expression: 'happy',
      handOpenFront: true,
      handOpenBack: false,
    };
  },

  poseOverrides: {
    attack1L({ base, f }) {
      // Project the painted joints relative to the foot pivot for the inspector and fallback rig.
      const point = (x: number, y: number): Pt => ({ x, y });
      const stance = { ...base, backFoot: point(-36, 0), frontFoot: point(42, 0) };
      if (f === 4) return {
        ...stance,
        pelvis: point(-18, -82), frontFoot: point(23, 0),
        frontHand: point(20, -105), backHand: point(-17, -93),
        handOpenFront: false,
        projectedJoints: {
          chest: point(-15, -118), head: point(-5, -139),
          nearShoulder: point(-28, -115), farShoulder: point(-1, -115),
          nearElbow: point(-34, -96), farElbow: point(6, -93),
          nearKnee: point(-15, -47), farKnee: point(14, -52),
        },
      };
      if (f === 1) return {
        ...stance,
        pelvis: point(0, -91), chestTurn: -0.42,
        frontHand: point(42, -150), backHand: point(-13, -110),
        expression: 'fierce',
        projectedJoints: {
          chest: point(5, -129), head: point(13, -148),
          nearShoulder: point(-2, -123), farShoulder: point(23, -128),
          nearElbow: point(-1, -101), farElbow: point(42, -132),
          nearKnee: point(-17, -51), farKnee: point(31, -56),
        },
      };
      if (f === 2) return {
        ...stance,
        pelvis: point(1, -86), torsoLean: 0.2, chestTurn: 0.68,
        frontHand: point(57, -122), backHand: point(-11, -105),
        frontWristTilt: -0.24, expression: 'fierce',
        smear: { kind: 'punch', x: 65, y: -122, radius: 24, angle: -0.02, intensity: 0.88 },
        projectedJoints: {
          chest: point(8, -124), head: point(14, -144),
          nearShoulder: point(-7, -119), farShoulder: point(20, -120),
          nearElbow: point(-18, -100), farElbow: point(37, -120),
          nearKnee: point(-13, -47), farKnee: point(31, -54),
        },
      };
      // The same closed-hand chamber opens the attack and catches the retraction.
      return {
        ...stance,
        pelvis: point(0, -84), frontFoot: point(39, 0),
        frontHand: point(12, -90), backHand: point(-1, -95),
        handOpenFront: false, expression: 'fierce',
        projectedJoints: {
          chest: point(5, -119), head: point(9, -140),
          nearShoulder: point(-9, -116), farShoulder: point(14, -114),
          nearElbow: point(-16, -96), farElbow: point(13, -98),
          nearKnee: point(-13, -47), farKnee: point(30, -51),
        },
      };
    },
    attack1M({ base, f }) {
      const ext = f === 0 ? -0.26 : f === 1 ? 0.58 : f === 2 ? 1 : f === 3 ? 0.72 : 0.14;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x + ext * 11.5, y: base.pelvis.y + (fwd > 0 ? 1.5 : 0.5) },
        torsoLean: base.torsoLean + ext * 0.30,
        chestTurn: ext < 0 ? lerp(base.chestTurn, -0.14, -ext) : 0.90 * fwd,
        backHand: {
          x: ext < 0 ? lerp(base.backHand.x, 0, -ext) : lerp(base.backHand.x, 49, fwd),
          y: lerp(-68, -93, fwd),
        },
        frontHand: { x: 20, y: -90 },
        frontWristTilt: -0.14,
        backWristTilt: ext > 0.4 ? -0.20 : base.backWristTilt,
        handOpenFront: true,
        handOpenBack: true,
        openHandWorldAligned: false,
        frontFoot: { x: base.frontFoot.x + 6 * fwd, y: 0 },
        expression: f >= 1 && f <= 3 ? 'shout' : 'fierce',
        smear: f === 2 ? { kind: 'punch', x: 49, y: -93, radius: 27, angle: 0, intensity: 0.96 } : undefined,
      };
    },
    attack1H({ base, f }) {
      const ext = f === 0 ? -0.28 : f === 1 ? -0.38 : f === 2 ? 1.0 : f === 3 ? 1.0 : f === 4 ? 0.56 : 0.1;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x + ext * 13.5, y: base.pelvis.y + (ext > 0 ? 3.5 : -1) },
        torsoLean: base.torsoLean + ext * 0.34,
        headTilt: base.headTilt - fwd * 0.06,
        chestTurn: ext < 0 ? lerp(base.chestTurn, 0.12, -ext) : 0.94 * fwd,
        frontHand: {
          x: ext < 0 ? lerp(base.frontHand.x, 28, -ext) : lerp(30, 64, fwd),
          y: ext < 0 ? lerp(base.frontHand.y, -86, -ext) : lerp(-88, -98, fwd),
        },
        backHand: {
          x: ext < 0 ? lerp(base.backHand.x, 4, -ext) : lerp(base.backHand.x, -12, fwd * fwd * fwd),
          y: -58,
        },
        frontWristTilt: ext > 0.5 ? -0.20 : base.frontWristTilt,
        backWristTilt: 0.12,
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: base.frontFoot.x + 11 * fwd, y: 0 },
        backFoot: { x: base.backFoot.x - 4 * fwd, y: 0 },
        expression: f >= 2 && f <= 4 ? 'shout' : 'fierce',
        smear: f === 2 || f === 3 ? { kind: 'punch', x: 58, y: -98, radius: 30, angle: 0, intensity: 1.0 } : undefined,
      };
    },
    attack2L({ base, f }) {
      const ext = f === 1 ? 1 : f === 2 ? 0.76 : 0.14;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 2, y: base.pelvis.y + 1 },
        torsoLean: -0.12 * ext,
        headTilt: 0.04 * ext,
        frontFoot: { x: lerp(base.frontFoot.x, 67, ext), y: lerp(0, -54, ext) },
        frontFootTilt: -0.09 * ext,
        backFoot: { x: -13, y: 0 },
        frontHand: { x: 26, y: -92 },
        backHand: { x: -6, y: -66 },
        frontWristTilt: -0.10,
        backWristTilt: 0.10,
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: 'fierce',
        smear: f === 1 ? { kind: 'kick', x: 61, y: -54, radius: 26, angle: 0.08, intensity: 0.86 } : undefined,
      };
    },
    attack2M({ base, f }) {
      const ext = f === 0 ? -0.18 : f === 1 ? 0.64 : f === 2 ? 1 : f === 3 ? 0.72 : 0.14;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 3 * fwd, y: base.pelvis.y + 1 },
        torsoLean: -0.28 * fwd,
        headTilt: 0.06 * fwd,
        frontFoot: {
          x: ext < 0 ? lerp(base.frontFoot.x, 12, -ext) : lerp(base.frontFoot.x, 65, fwd),
          y: ext < 0 ? lerp(0, -34, -ext) : lerp(0, -80, fwd),
        },
        frontFootTilt: ext < 0 ? 0.12 * -ext : -0.15 * fwd,
        backFoot: { x: -13, y: 0 },
        frontHand: { x: 22, y: -94 },
        backHand: { x: 2, y: -68 },
        frontWristTilt: -0.10,
        backWristTilt: 0.12,
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: f >= 1 && f <= 3 ? 'shout' : 'fierce',
        smear: f === 2 ? { kind: 'kick', x: 58, y: -80, radius: 29, angle: -0.18, intensity: 0.98 } : undefined,
      };
    },
    forwardAttack2M({ base, f }) {
      const row = flipKickJoints[f];
      const joint = (i: number): Pt => ({ x: row[i * 2] / 2 - 96, y: row[i * 2 + 1] / 2 - 200 });
      const pelvis = joint(0);
      const chest = joint(1);
      const airborne = f >= 4 && f <= 8;
      return {
        ...base, pelvis, groundFeet: !airborne,
        torsoLean: Math.atan2(chest.x - pelvis.x, pelvis.y - chest.y),
        backHand: joint(5), frontHand: joint(8),
        backFoot: airborne ? joint(10) : { x: joint(10).x, y: 0 },
        frontFoot: joint(12),
        handOpenFront: false, handOpenBack: false,
        projectedJoints: {
          chest, head: joint(2),
          nearShoulder: joint(3), nearElbow: joint(4),
          farShoulder: joint(6), farElbow: joint(7),
          nearKnee: joint(9), farKnee: joint(11),
        },
      };
    },
    attack2H({ base, f }) {
      const ext = f === 0 ? -0.22 : f === 1 ? -0.30 : f === 2 ? 0.96 : f === 3 ? 1.0 : f === 4 ? 0.56 : 0.1;
      const fwd = Math.max(0, ext);
      return {
        ...base,
        pelvis: { x: base.pelvis.x + 4 * fwd, y: lerp(base.pelvis.y, -39, fwd) },
        torsoLean: -0.38 * fwd + (ext < 0 ? 0.08 * -ext : 0),
        headTilt: 0.08 * fwd,
        frontFoot: {
          x: ext < 0 ? lerp(base.frontFoot.x, 14, -ext) : lerp(base.frontFoot.x, 71, fwd),
          y: ext < 0 ? lerp(0, -32, -ext) : lerp(0, -28, fwd),
        },
        frontFootTilt: 0.14 * fwd,
        backFoot: { x: -17, y: 0 },
        frontHand: { x: 24, y: -86 },
        backHand: { x: -2, y: -60 },
        frontWristTilt: -0.12,
        backWristTilt: 0.12,
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: f >= 2 && f <= 4 ? 'shout' : 'fierce',
        smear: f === 2 || f === 3 ? { kind: 'kick', x: 61, y: -30, radius: 29, angle: 0.08, intensity: 1.0 } : undefined,
      };
    },
    crouchAttack1({ base, f }) {
      const ext = f === 1 ? 1 : f === 2 ? 0.72 : 0.12;
      return {
        ...base,
        pelvis: { x: base.pelvis.x + 4 * ext, y: -32 },
        torsoLean: lerp(0.22, 0.34, ext),
        headTilt: -0.06,
        chestTurn: Math.min(0.88, base.chestTurn + 0.28 * ext),
        frontHand: { x: lerp(28, 65, ext), y: -60 },
        backHand: { x: -4, y: -52 },
        frontWristTilt: ext > 0.4 ? -0.22 : -0.10,
        backWristTilt: 0.10,
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 30 + 2 * ext, y: 0 },
        backFoot: { x: -30 - ext, y: 0 },
        expression: 'fierce',
        smear:
          f === 1 || f === 2
            ? { kind: 'punch', x: lerp(54, 60, ext), y: -60, radius: 23, angle: 0, intensity: f === 1 ? 0.9 : 0.5 }
            : undefined,
      };
    },
    crouchAttack2({ base, f }) {
      const ext = f === 1 ? 0.72 : f === 2 ? 1.0 : f === 3 ? 0.7 : 0.15;
      return {
        ...base,
        pelvis: { x: base.pelvis.x + 5 * ext, y: -30 },
        torsoLean: -0.28 * ext,
        headTilt: 0.06 * ext,
        chestTurn: -0.16 * ext,
        frontFoot: { x: lerp(30, 72, ext), y: -8 * ext },
        frontFootTilt: 0.16 * ext,
        backFoot: { x: -24, y: 0 },
        frontHand: { x: 22, y: -58 },
        backHand: { x: -2, y: -44 },
        frontWristTilt: -0.12,
        backWristTilt: 0.14,
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: 'shout',
        smear: f === 2 ? { kind: 'kick', x: 63, y: -16, radius: 25, angle: 0.04, intensity: 0.98 } : undefined,
      };
    },
    airAttack1({ base, f }) {
      const ext = f >= 1 && f <= 2 ? 1 : 0.3;
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: 2 * ext, y: -70 },
        torsoLean: 0.34 * ext,
        headTilt: -0.08 * ext,
        chestTurn: 0.72 * ext,
        frontHand: { x: lerp(24, 67, ext), y: -79 },
        backHand: { x: -14, y: -78 },
        frontWristTilt: ext > 0.4 ? -0.18 : 0.08,
        backWristTilt: 0.12,
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 24, y: -34 },
        backFoot: { x: -27, y: -22 },
        frontFootTilt: 0.14,
        backFootTilt: 0.18,
        expression: 'shout',
        smear: f === 1 || f === 2 ? { kind: 'punch', x: 60, y: -79, radius: 28, angle: 0.24, intensity: 0.96 } : undefined,
      };
    },
    airAttack2({ base, f }) {
      const ext = f >= 1 && f <= 2 ? 1 : 0.3;
      return {
        ...base,
        groundFeet: false,
        pelvis: { x: -4, y: -70 },
        torsoLean: -0.32 * ext,
        headTilt: 0.08 * ext,
        chestTurn: 0.36 * ext,
        frontFoot: { x: lerp(22, 71, ext), y: lerp(-32, -57, ext) },
        frontFootTilt: 0.14 * ext,
        backFoot: { x: -25, y: -34 },
        backFootTilt: 0.2,
        frontHand: { x: 18, y: -96 },
        backHand: { x: -22, y: -84 },
        frontWristTilt: -0.10,
        backWristTilt: 0.14,
        frontKneeBias: -1,
        backKneeBias: -1,
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        expression: 'shout',
        smear: f === 1 || f === 2 ? { kind: 'kick', x: 61, y: -57, radius: 29, angle: 0.26, intensity: 0.98 } : undefined,
      };
    },
    blockStand({ base, f }) {
      const brace = f === 1 ? 1 : 0.46;
      return {
        ...base,
        pelvis: { x: base.pelvis.x - 4 * brace, y: base.pelvis.y + 3 },
        torsoLean: -0.05,
        headTilt: 0.06 * brace,
        chestTurn: 0.16,
        frontHand: { x: 31, y: -100 },
        backHand: { x: 10, y: -76 },
        frontWristTilt: -0.16,
        backWristTilt: 0.14,
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 26, y: 0 },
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
        frontHand: { x: 29, y: -64 },
        backHand: { x: 8, y: -50 },
        frontWristTilt: -0.14,
        backWristTilt: 0.12,
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 28, y: 0 },
        backFoot: { x: -30, y: 0 },
        expression: 'fierce',
      };
    },
    hitstun({ base, f }) {
      const recoil = f === 0 ? 0.85 : f === 1 ? 1.06 : 0.45;
      return {
        ...base,
        pelvis: { x: -8 * recoil, y: base.pelvis.y + 3.5 },
        torsoLean: -0.34 * recoil,
        headTilt: -0.30 * recoil,
        chestTurn: -0.26 * recoil,
        frontHand: { x: 12 + recoil * 5, y: -104 + recoil * 3 },
        backHand: { x: -22 - recoil * 2, y: -82 },
        frontWristTilt: -0.20 * recoil,
        backWristTilt: 0.14 * recoil,
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 24 + recoil * 2, y: 0 },
        backFoot: { x: -26 - recoil * 2, y: 0 },
        expression: 'hurt',
      };
    },
    defeat({ base }) {
      return {
        ...base,
        pelvis: { x: -4, y: -30 },
        torsoLean: 0.42,
        headTilt: 0.22,
        chestTurn: 0.12,
        frontHand: { x: 16, y: -27 },
        backHand: { x: -16, y: -26 },
        frontWristTilt: 0.14,
        backWristTilt: -0.1,
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 20, y: 0 },
        backFoot: { x: -24, y: 0 },
        expression: 'hurt',
      };
    },
  },

  buildSpecial1Pose({ base, f, count }) {
    // Strictly unarmed spinning aerial hurricane kick: crouch spring -> spinning mid-air extension -> clean landing
    if (f === 0) {
      return {
        ...base,
        groundFeet: true,
        pelvis: { x: -4, y: -38 },
        torsoLean: 0.24,
        chestTurn: 0.18,
        frontHand: { x: 28, y: -74 },
        backHand: { x: -16, y: -64 },
        handOpenFront: true,
        handOpenBack: false,
        openHandWorldAligned: false,
        frontFoot: { x: 24, y: 0 },
        backFoot: { x: -26, y: 0 },
        expression: 'fierce',
      };
    }
    const ext = f <= 4 ? 1 : 0.28;
    return {
      ...base,
      groundFeet: f === 5,
      pelvis: { x: 0, y: f === 5 ? base.pelvis.y : -70 },
      torsoLean: f === 5 ? 0.14 : 0.30,
      headTilt: -0.04,
      bodySpin: f === 5 ? 0 : (f / Math.max(1, count - 1)) * 0.48 - 0.16,
      frontFoot: { x: lerp(22, 71, ext), y: f === 5 ? 0 : -60 },
      frontFootTilt: f === 5 ? 0 : 0.14,
      backFoot: { x: -24, y: f === 5 ? 0 : -35 },
      backFootTilt: f === 5 ? 0 : 0.2,
      frontHand: { x: 26, y: -106 },
      backHand: { x: -26, y: -88 },
      frontWristTilt: -0.10,
      backWristTilt: 0.10,
      handOpenFront: true,
      handOpenBack: false,
      openHandWorldAligned: false,
      expression: 'shout',
      smear: f >= 1 && f <= 4 ? { kind: 'kick', x: 54, y: -62, radius: 30, angle: 0.18, intensity: 1.06 } : undefined,
    };
  },

  buildSpecial2Pose({ base, f }) {
    // Strictly unarmed rapid lightning kick flurry: alternating high/mid kicks with crisp martial balance
    const isHigh = f % 2 === 0;
    const isLast = f === 5;
    const kickY = isLast ? -42 : isHigh ? -98 : -64;
    return {
      ...base,
      pelvis: { x: base.pelvis.x - 4, y: base.pelvis.y + (isHigh ? 0 : 1) },
      torsoLean: isLast ? -0.10 : isHigh ? -0.28 : -0.20,
      headTilt: isLast ? 0 : 0.05,
      frontFoot: { x: isLast ? 58 : 72, y: kickY },
      frontFootTilt: isLast ? -0.06 : isHigh ? -0.15 : -0.08,
      backFoot: { x: -14, y: 0 },
      frontHand: { x: 22, y: -96 },
      backHand: { x: -18, y: -74 },
      frontWristTilt: -0.10,
      backWristTilt: 0.10,
      handOpenFront: true,
      handOpenBack: false,
      openHandWorldAligned: false,
      expression: 'shout',
      smear: !isLast
        ? { kind: 'flurry', x: 55, y: isHigh ? -94 : -68, radius: 30, angle: isHigh ? -0.16 : 0.16, intensity: 1.06 }
        : undefined,
    };
  },

  buildIntroPose({ base, t }) {
    // Strictly unarmed martial salute -> sweeping open knife-hand flourish settling into wide qipao stance (t=1 === base)
    const stepT = Math.min(1, t / 0.62);
    const stepEase = stepT * stepT * (3 - 2 * stepT);
    const raw = Math.max(0, (t - 0.10) / 0.90);
    const open = raw * raw * (3 - 2 * raw);
    const arcLift = Math.sin(open * Math.PI) * 5.0;
    return {
      ...base,
      pelvis: {
        x: lerp(base.pelvis.x - 3, base.pelvis.x, stepEase),
        y: lerp(-46, base.pelvis.y, open),
      },
      torsoLean: lerp(0.02, base.torsoLean, open),
      headTilt: lerp(0.04, base.headTilt, open),
      chestTurn: lerp(0.18, base.chestTurn, open),
      frontHand: {
        x: lerp(14, base.frontHand.x, open),
        y: lerp(-88, base.frontHand.y, open) - arcLift,
      },
      backHand: {
        x: lerp(6, base.backHand.x, open),
        y: lerp(-86, base.backHand.y, open),
      },
      frontWristTilt: lerp(-0.04, base.frontWristTilt ?? -0.08, open),
      backWristTilt: lerp(0.06, base.backWristTilt ?? 0.08, open),
      frontFoot: { x: lerp(16, base.frontFoot.x, stepEase), y: 0 },
      backFoot: { x: lerp(-18, base.backFoot.x, stepEase), y: 0 },
      handOpenFront: true,
      handOpenBack: false,
      expression: 'happy',
    };
  },

  buildVictoryIntroPose({ base, f, count }) {
    // Lorena: agile spring into an upright martial pirouette ribbon twirl, landing firmly on rear foot into crane poise (strictly unarmed)
    if (f === 0) {
      return {
        ...base,
        pelvis: { x: 0, y: -43 },
        torsoLean: 0.14,
        headTilt: 0.02,
        frontHand: { x: 26, y: -86 },
        backHand: { x: -22, y: -82 },
        frontWristTilt: -0.08,
        backWristTilt: 0.08,
        handOpenFront: true,
        handOpenBack: true,
        frontFoot: { x: 18, y: 0 },
        backFoot: { x: -18, y: 0 },
        expression: 'happy',
      };
    }
    const spinT = (f - 1) / Math.max(1, count - 2);
    const liftArc = Math.sin(spinT * Math.PI);
    const twirlWave = Math.sin(spinT * Math.PI * 2);
    const isLanding = f === count - 1;
    return {
      ...base,
      groundFeet: isLanding,
      pelvis: { x: 0, y: -48 - liftArc * 15 },
      torsoLean: isLanding ? -0.04 : -0.05 + twirlWave * 0.09,
      headTilt: isLanding ? -0.02 : -0.04 * liftArc,
      chestTurn: isLanding ? 0.28 : twirlWave * 0.68,
      bodySpin: isLanding ? 0 : twirlWave * 0.22,
      frontHand: {
        x: isLanding ? 32 : 34 * Math.cos(spinT * Math.PI * 2),
        y: isLanding ? -106 : -106 - liftArc * 8,
      },
      backHand: {
        x: isLanding ? -28 : -30 * Math.cos(spinT * Math.PI * 2),
        y: isLanding ? -102 : -102 - liftArc * 8,
      },
      frontWristTilt: -0.08,
      backWristTilt: 0.08,
      handOpenFront: true,
      handOpenBack: true,
      frontFoot: { x: lerp(16, 20, spinT), y: isLanding ? -20 : -22 - liftArc * 10 },
      frontFootTilt: isLanding ? 0.14 : 0.16 * liftArc,
      backFoot: { x: lerp(-18, -13, spinT), y: isLanding ? 0 : lerp(-10, 0, spinT) - liftArc * 8 },
      expression: 'happy',
      smear:
        !isLanding
          ? {
              kind: 'flurry',
              x: 0,
              y: -82 - liftArc * 10,
              radius: 28,
              angle: twirlWave * 0.45,
              intensity: 0.85,
            }
          : undefined,
    };
  },

  buildVictoryActionPose({ base, f, count }) {
    // Lorena: anchored one-leg crane poise (groundFeet: true, zero pelvis pop), then draws unarmed hands into traditional martial salute
    if (f <= 2) {
      const craneT = f / 2;
      const smoothCrane = craneT * craneT * (3 - 2 * craneT);
      return {
        ...base,
        groundFeet: true,
        pelvis: { x: 0, y: -48 },
        torsoLean: -0.04,
        headTilt: -0.02,
        frontHand: { x: lerp(32, 22, smoothCrane), y: lerp(-106, -98, smoothCrane) },
        backHand: { x: lerp(-28, -10, smoothCrane), y: lerp(-102, -94, smoothCrane) },
        frontWristTilt: -0.08,
        backWristTilt: 0.08,
        handOpenFront: true,
        handOpenBack: true,
        frontFoot: { x: lerp(20, 22, smoothCrane), y: lerp(-20, -16, smoothCrane) },
        frontFootTilt: 0.14,
        backFoot: { x: -13, y: 0 },
        expression: 'happy',
      };
    }
    const rawClose = (f - 3) / Math.max(1, count - 4);
    const closeT = rawClose * rawClose * (3 - 2 * rawClose);
    return {
      ...base,
      groundFeet: true,
      pelvis: { x: 0, y: -48 },
      torsoLean: lerp(-0.04, -0.02, closeT),
      headTilt: lerp(-0.02, -0.03, closeT),
      chestTurn: lerp(0.28, 0.22, closeT),
      frontHand: { x: lerp(22, 12, closeT), y: lerp(-98, -88, closeT) },
      backHand: { x: lerp(-10, 6, closeT), y: lerp(-94, -88, closeT) },
      frontWristTilt: lerp(-0.08, -0.06, closeT),
      backWristTilt: lerp(0.08, 0.06, closeT),
      handOpenFront: true,
      handOpenBack: false,
      frontFoot: { x: lerp(22, 14, closeT), y: 0 },
      backFoot: { x: lerp(-13, -14, closeT), y: 0 },
      expression: 'happy',
    };
  },

  buildVictoryHoldPose({ base }, breath) {
    return {
      ...base,
      pelvis: { x: 0, y: -48 + breath * 1.0 },
      torsoLean: -0.02 + breath * 0.010,
      headTilt: -0.03,
      chestTurn: 0.22,
      frontHand: { x: 12, y: -88 + breath * 0.9 },
      backHand: { x: 6, y: -88 + breath * 0.9 },
      frontWristTilt: -0.06,
      backWristTilt: 0.06,
      handOpenFront: true,
      handOpenBack: false,
      frontFoot: { x: 14, y: 0 },
      backFoot: { x: -14, y: 0 },
      expression: 'happy',
    };
  },

  buildVictoryPose({ base, t }, lift) {
    return {
      ...base,
      pelvis: { x: 0, y: lerp(base.pelvis.y, -48 - 3 * Math.sin(t * Math.PI), lift) },
      torsoLean: lerp(base.torsoLean, -0.02, lift),
      headTilt: lerp(base.headTilt, -0.03, lift),
      chestTurn: lerp(base.chestTurn, 0.22, lift),
      frontHand: { x: lerp(base.frontHand.x, 12, lift), y: lerp(base.frontHand.y, -88, lift) },
      backHand: { x: lerp(base.backHand.x, 6, lift), y: lerp(base.backHand.y, -88, lift) },
      frontWristTilt: lerp(base.frontWristTilt ?? -0.08, -0.06, lift),
      backWristTilt: 0.06,
      handOpenFront: true,
      handOpenBack: false,
      frontFoot: { x: lerp(base.frontFoot.x, 14, lift), y: 0 },
      backFoot: { x: lerp(base.backFoot.x, -14, lift), y: 0 },
      expression: 'happy',
    };
  },

  drawFootShoe(ctx, pal, isOutlinePass, pad, isNearSide) {
    // Chunky ice-white high-top sneakers with padded collar, velcro strap & 3/4 near-foot perspective (portrait_dd955a5a)
    ctx.save();
    if (isNearSide) {
      // Chunky ice-white high-top with smooth padded ankle collar, raised tongue & 3/4 toe (portrait_dd955a5a)
      ctx.fillStyle = isOutlinePass ? pal.outline : pal.shoe;
      ctx.beginPath();
      ctx.moveTo(-8.4 - pad, -19.0 - pad);
      ctx.quadraticCurveTo(-5.8, -19.8 - pad, -3.4, -18.8 - pad);
      ctx.quadraticCurveTo(-0.4, -21.4 - pad, 2.8, -18.6 - pad);
      ctx.lineTo(4.8 + pad, -16.2 - pad);
      ctx.lineTo(6.6 + pad, -9.6 - pad);
      ctx.quadraticCurveTo(11.0 + pad, -6.2, 11.6 + pad, -0.3);
      ctx.quadraticCurveTo(11.8 + pad, 2.1 + pad, 7.6 + pad, 2.3 + pad);
      ctx.lineTo(-6.8 - pad, 2.3 + pad);
      ctx.quadraticCurveTo(-10.0 - pad, 1.8 + pad, -9.4 - pad, -4.0);
      ctx.closePath();
      ctx.fill();

      if (!isOutlinePass) {
        // Subtle ice-blue heel counter cel shadow
        ctx.fillStyle = '#D6E2EC';
        ctx.beginPath();
        ctx.moveTo(-8.4, -18.6);
        ctx.lineTo(-4.8, -18.2);
        ctx.lineTo(-5.4, -2.0);
        ctx.lineTo(-9.0, -2.0);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.46;
        ctx.beginPath();
        ctx.moveTo(-8.4, -19.0);
        ctx.quadraticCurveTo(-5.8, -19.8, -3.4, -18.8);
        ctx.quadraticCurveTo(-0.4, -21.4, 2.8, -18.6);
        ctx.lineTo(4.8, -16.2);
        ctx.lineTo(6.6, -9.6);
        ctx.quadraticCurveTo(11.0, -6.2, 11.6, -0.3);
        ctx.quadraticCurveTo(11.8, 2.1, 7.6, 2.3);
        ctx.lineTo(-6.8, 2.3);
        ctx.quadraticCurveTo(-10.0, 1.8, -9.4, -4.0);
        ctx.closePath();
        ctx.stroke();

        // Pale ice-blue cel shadow & crisp two-tone outsole bevel
        ctx.fillStyle = '#C4D3DE';
        ctx.beginPath();
        ctx.moveTo(-9.0, -2.1);
        ctx.lineTo(11.2, -1.9);
        ctx.quadraticCurveTo(11.2, 1.8, 7.6, 2.0);
        ctx.lineTo(-6.8, 2.0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#F7FBFE';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-7.8, -1.4);
        ctx.lineTo(9.8, -1.3);
        ctx.stroke();
        ctx.strokeStyle = '#8FA3B2';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(-7.6, 0.2);
        ctx.lineTo(9.4, 0.2);
        ctx.stroke();
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-9.0, -2.0);
        ctx.lineTo(11.2, -1.8);
        ctx.quadraticCurveTo(11.2, 1.8, 7.6, 2.0);
        ctx.lineTo(-6.8, 2.0);
        ctx.closePath();
        ctx.stroke();

        // Horizontal ankle velcro strap seated cleanly across high-top collar with silver buckle glint
        ctx.fillStyle = '#DCE6EE';
        ctx.beginPath();
        ctx.roundRect(-7.6, -15.0, 11.4, 3.0, 0.8);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(-7.0, -14.4);
        ctx.lineTo(2.4, -14.4);
        ctx.stroke();
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.roundRect(-7.6, -15.0, 11.4, 3.0, 0.8);
        ctx.stroke();
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(1.8, -14.9, 2.2, 2.8);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(2.1, -14.5, 1.0, 1.4);

        // Front-facing raised tongue highlight, toe-cap rim & four crisp lace bars (portrait_dd955a5a)
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2.6, -18.8);
        ctx.quadraticCurveTo(-0.4, -20.4, 1.8, -18.4);
        ctx.moveTo(-7.2, -17.8);
        ctx.lineTo(-4.4, -18.4);
        ctx.moveTo(5.6, -6.2);
        ctx.quadraticCurveTo(9.2, -4.6, 10.4, -1.6);
        ctx.stroke();
        ctx.strokeStyle = '#8FA3B2';
        ctx.lineWidth = 0.88;
        ctx.beginPath();
        ctx.moveTo(-6.8, -12.0);
        ctx.lineTo(-4.4, -4.6);
        ctx.stroke();
        ctx.strokeStyle = '#596576';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(-3.4, -9.8);
        ctx.lineTo(2.4, -9.8);
        ctx.moveTo(-3.6, -7.8);
        ctx.lineTo(2.8, -7.8);
        ctx.moveTo(-3.9, -5.8);
        ctx.lineTo(3.2, -5.8);
        ctx.moveTo(-4.1, -3.9);
        ctx.lineTo(3.5, -3.9);
        ctx.stroke();
        ctx.fillStyle = '#94A3B8';
        for (const [ex, ey] of [[-4.1, -9.8], [3.1, -9.8], [-4.3, -7.8], [3.5, -7.8], [-4.6, -5.8], [3.9, -5.8]]) {
          ctx.beginPath();
          ctx.arc(ex, ey, 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.lineCap = 'butt';
      }
      ctx.restore();
      return;
    }

    ctx.fillStyle = isOutlinePass ? pal.outline : pal.shoe;
    ctx.beginPath();
    ctx.moveTo(-8.2 - pad, -18.8 - pad);
    ctx.quadraticCurveTo(-4.6, -19.6 - pad, -0.6, -18.4 - pad);
    ctx.quadraticCurveTo(2.0, -20.8 - pad, 4.2 + pad, -16.4 - pad);
    ctx.lineTo(6.2 + pad, -9.2 - pad);
    ctx.quadraticCurveTo(19.0 + pad, -6.2, 19.2 + pad, -0.3);
    ctx.quadraticCurveTo(19.2 + pad, 1.6 + pad, 15.4 + pad, 1.8 + pad);
    ctx.lineTo(-8.4 - pad, 1.8 + pad);
    ctx.quadraticCurveTo(-9.4 - pad, 1.4 + pad, -9.0 - pad, -4.0);
    ctx.closePath();
    ctx.fill();

    if (!isOutlinePass) {
      // Subtle ice-blue heel counter cel shadow
      ctx.fillStyle = '#D6E2EC';
      ctx.beginPath();
      ctx.moveTo(-8.2, -18.4);
      ctx.lineTo(-3.8, -18.2);
      ctx.lineTo(-4.4, -2.0);
      ctx.lineTo(-8.4, -2.0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.44;
      ctx.beginPath();
      ctx.moveTo(-8.2, -18.8);
      ctx.quadraticCurveTo(-4.6, -19.6, -0.6, -18.4);
      ctx.quadraticCurveTo(2.0, -20.8, 4.2, -16.4);
      ctx.lineTo(6.2, -9.2);
      ctx.quadraticCurveTo(19.0, -6.2, 19.2, -0.3);
      ctx.quadraticCurveTo(19.2, 1.6, 15.4, 1.8);
      ctx.lineTo(-8.4, 1.8);
      ctx.quadraticCurveTo(-9.4, 1.4, -9.0, -4.0);
      ctx.closePath();
      ctx.stroke();

      // Slim slate outsole & contoured toe cap with subtle tread ticks + top bevel
      ctx.fillStyle = '#C4D3DE';
      ctx.beginPath();
      ctx.moveTo(-8.4, -2.0);
      ctx.lineTo(18.6, -1.8);
      ctx.quadraticCurveTo(18.6, 1.5, 15.2, 1.6);
      ctx.lineTo(-8.2, 1.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#F7FBFE';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-7.2, -1.3);
      ctx.lineTo(16.8, -1.2);
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-8.4, -2.0);
      ctx.lineTo(18.6, -1.8);
      for (const tx of [-3.5, 2.5, 8.5, 13.5]) {
        ctx.moveTo(tx, 0.2);
        ctx.lineTo(tx, 1.4);
      }
      ctx.stroke();

      // Horizontal ankle velcro strap seated cleanly across high-top collar with silver buckle glint
      ctx.fillStyle = '#DCE6EE';
      ctx.beginPath();
      ctx.roundRect(-7.6, -14.8, 11.4, 3.0, 0.8);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-7.0, -14.2);
      ctx.lineTo(2.4, -14.2);
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.roundRect(-7.6, -14.8, 11.4, 3.0, 0.8);
      ctx.stroke();
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(1.8, -14.7, 2.2, 2.8);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(2.1, -14.3, 1.0, 1.4);

      // Toe rim highlight & lace bars
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-0.2, -18.6);
      ctx.quadraticCurveTo(1.8, -19.8, 3.2, -16.8);
      ctx.moveTo(8.0, -6.6);
      ctx.quadraticCurveTo(14.8, -5.2, 17.6, -2.4);
      ctx.stroke();
      ctx.strokeStyle = '#596576';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(3.0, -9.8);
      ctx.lineTo(7.4, -8.8);
      ctx.moveTo(5.6, -7.2);
      ctx.lineTo(9.8, -6.2);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }

    ctx.restore();
  },

  drawHandCuff(ctx, pal, isOutlinePass, pad) {
    // Matte-black leather wrist cuff ringed with pointed conical faceted gold studs (lorena.jpg)
    const drawEdgeSpike = (cx: number, dirY: -1 | 1, p: number) => {
      const baseY = dirY * 5.2;
      const tipY = dirY * (8.4 + p * 0.65);
      ctx.beginPath();
      ctx.moveTo(cx - 1.9 - p * 0.35, baseY);
      ctx.lineTo(cx, tipY);
      ctx.lineTo(cx + 1.9 + p * 0.35, baseY);
      ctx.closePath();
    };

    for (const sx of [-6.4, -2.0]) {
      ctx.fillStyle = isOutlinePass ? pal.outline : '#ECC25C';
      drawEdgeSpike(sx, -1, pad);
      ctx.fill();
      drawEdgeSpike(sx, 1, pad);
      ctx.fill();
    }

    ctx.fillStyle = isOutlinePass ? pal.outline : '#22242B';
    ctx.beginPath();
    ctx.roundRect(-9.4 - pad, -5.6 - pad, 10.8 + pad * 2, 11.2 + pad * 2, 2.8);
    ctx.fill();

    if (!isOutlinePass) {
      ctx.fillStyle = '#121318';
      ctx.beginPath();
      ctx.roundRect(-9.2, 1.2, 10.4, 4.2, 1.8);
      ctx.fill();
      ctx.fillStyle = '#2F3440';
      ctx.beginPath();
      ctx.roundRect(-8.8, -4.8, 9.6, 2.6, 1.1);
      ctx.fill();
      ctx.strokeStyle = pal.warmBounce ?? '#5B6474';
      ctx.globalAlpha = pal.warmBounce ? 0.36 : 1;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-8.2, 4.4);
      ctx.lineTo(0.0, 4.4);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#6B7486';
      ctx.lineWidth = 1.02;
      ctx.beginPath();
      ctx.moveTo(-8.2, -4.4);
      ctx.lineTo(0.0, -4.4);
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.38;
      ctx.beginPath();
      ctx.roundRect(-9.4, -5.6, 10.8, 11.2, 2.8);
      ctx.stroke();

      // Outline & specular facet on pointed outer rim spikes
      for (const sx of [-6.4, -2.0]) {
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.0;
        drawEdgeSpike(sx, -1, 0);
        ctx.stroke();
        drawEdgeSpike(sx, 1, 0);
        ctx.stroke();
        ctx.fillStyle = '#FFF9D6';
        ctx.beginPath();
        ctx.moveTo(sx - 0.9, -5.5);
        ctx.lineTo(sx, -7.8);
        ctx.lineTo(sx + 0.2, -5.5);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sx - 0.9, 5.5);
        ctx.lineTo(sx, 7.8);
        ctx.lineTo(sx + 0.2, 5.5);
        ctx.closePath();
        ctx.fill();
      }

      // Three evenly spaced conical/faceted gold face studs along leather cuff band
      for (const sy of [-3.4, 0.0, 3.4]) {
        ctx.fillStyle = '#ECC25C';
        ctx.beginPath();
        ctx.moveTo(-5.8, sy);
        ctx.lineTo(-4.0, sy - 1.55);
        ctx.lineTo(-2.1, sy);
        ctx.lineTo(-4.0, sy + 1.55);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#9D701B';
        ctx.beginPath();
        ctx.moveTo(-4.0, sy);
        ctx.lineTo(-2.1, sy);
        ctx.lineTo(-4.0, sy + 1.55);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-4.4, sy - 0.35, 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.02;
        ctx.beginPath();
        ctx.moveTo(-5.8, sy);
        ctx.lineTo(-4.0, sy - 1.55);
        ctx.lineTo(-2.1, sy);
        ctx.lineTo(-4.0, sy + 1.55);
        ctx.closePath();
        ctx.stroke();
      }
    }
  },

  drawOpenHandPath(ctx, r) {
    // Crisp martial knife-hand with gently rounded stepped fingertips & tucked thumb (portrait_dd955a5a, strictly unarmed)
    ctx.moveTo(-r * 0.72, r * 0.56);
    ctx.lineTo(-r * 0.90, -r * 0.64);
    ctx.quadraticCurveTo(-r * 0.52, -r * 0.98, -r * 0.22, -r * 0.50);
    ctx.quadraticCurveTo(-r * 0.08, -r * 1.42, r * 0.42, -r * 2.02);
    ctx.quadraticCurveTo(r * 0.74, -r * 2.26, r * 1.02, -r * 1.98);
    ctx.quadraticCurveTo(r * 1.24, -r * 1.60, r * 1.16, -r * 0.92);
    ctx.quadraticCurveTo(r * 1.12, -r * 0.16, r * 0.96, r * 0.36);
    ctx.quadraticCurveTo(r * 0.72, r * 0.80, 0.5, r * 0.92);
    ctx.closePath();
  },

  drawOpenHandDetails(ctx, pal) {
    ctx.fillStyle = pal.skinHighlight;
    ctx.beginPath();
    ctx.ellipse(2.0, -7.2, 2.3, 4.0, 0.32, 0, Math.PI * 2);
    ctx.ellipse(-3.6, -3.2, 1.05, 2.2, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Hypothenar palm-heel two-tone shadow cushion
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.ellipse(-1.8, 2.2, 2.2, 3.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.beginPath();
    ctx.ellipse(-2.3, 2.7, 1.3, 2.1, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.28;
    ctx.beginPath();
    ctx.moveTo(0.8, -10.4);
    ctx.lineTo(1.8, -3.2);
    ctx.moveTo(2.7, -10.2);
    ctx.lineTo(3.4, -2.8);
    ctx.moveTo(4.3, -8.8);
    ctx.lineTo(4.7, -2.0);
    ctx.moveTo(-2.1, -3.6);
    ctx.quadraticCurveTo(-0.2, -1.6, 0.2, 1.5);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.56;
    ctx.lineWidth = 0.90;
    ctx.beginPath();
    ctx.moveTo(0.9, -10.0);
    ctx.lineTo(1.8, -4.4);
    ctx.moveTo(2.8, -9.8);
    ctx.lineTo(3.3, -3.8);
    ctx.moveTo(4.3, -8.4);
    ctx.lineTo(4.6, -3.2);
    ctx.stroke();
    // Crisp open martial knife-hand outer palm-edge rim & thumb ridge highlight
    ctx.strokeStyle = '#FFE8CE';
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 1.02;
    ctx.beginPath();
    ctx.moveTo(5.2, -9.8);
    ctx.quadraticCurveTo(6.6, -5.6, 5.4, -0.8);
    ctx.moveTo(-4.0, -5.0);
    ctx.lineTo(-3.4, -1.4);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
  },

  drawTorsoDetails(ctx, len, wBot, wTop, pal) {
    // High gold-trimmed royal-blue Mandarin collar with crisp curved center-front V-slit notch (portrait_dd955a5a)
    ctx.fillStyle = pal.shirt;
    ctx.beginPath();
    ctx.roundRect(-8.0, -len - 7.0, 16, 9.0, 2.2);
    ctx.fill();
    ctx.strokeStyle = '#ECC25C';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-7.5, -len - 7.0);
    ctx.lineTo(0.4, -len - 7.0);
    ctx.quadraticCurveTo(1.8, -len - 6.6, 2.2, -len + 1.2);
    ctx.moveTo(7.5, -len - 7.0);
    ctx.lineTo(3.6, -len - 7.0);
    ctx.quadraticCurveTo(2.6, -len - 6.6, 2.4, -len + 1.2);
    ctx.stroke();
    // Crisp dark ink collar-slit notch separation
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.08;
    ctx.beginPath();
    ctx.moveTo(2.3, -len - 6.9);
    ctx.lineTo(2.3, -len + 0.8);
    ctx.stroke();
    ctx.strokeStyle = '#FFF9D6';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-6.2, -len - 7.0);
    ctx.lineTo(0.0, -len - 7.0);
    ctx.moveTo(3.9, -len - 7.0);
    ctx.lineTo(6.4, -len - 7.0);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.42;
    ctx.beginPath();
    ctx.roundRect(-8.0, -len - 7.0, 16, 9.0, 2.2);
    ctx.stroke();

    // Gold waist sash with two-tone lower cel shadow & satin crease sheen (lorena.jpg)
    ctx.fillStyle = '#ECC25C';
    ctx.fillRect(-wBot + 0.5, -3, wBot * 2 - 1, 7.2);
    ctx.fillStyle = '#C79634';
    ctx.fillRect(-wBot + 0.5, 1.4, wBot * 2 - 1, 2.8);
    ctx.strokeStyle = '#FFF9D6';
    ctx.lineWidth = 0.98;
    ctx.beginPath();
    ctx.moveTo(-wBot + 1.8, -2.1);
    ctx.lineTo(wBot - 1.8, -2.1);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-wBot + 0.5, -3, wBot * 2 - 1, 7.2);

    // Bust/chest two-tone cel curve + warm under-bust bounce & crisp pec specular
    ctx.strokeStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.lineWidth = 2.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -len * 0.50);
    ctx.quadraticCurveTo(8, -len * 0.42, 14, -len * 0.53);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtShadow;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-2, -len * 0.53);
    ctx.quadraticCurveTo(8, -len * 0.45, 14, -len * 0.56);
    ctx.stroke();
    ctx.strokeStyle = '#FF8AC4';
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.46);
    ctx.quadraticCurveTo(7.5, -len * 0.39, 12.8, -len * 0.49);
    ctx.moveTo(3.5, -len * 0.68);
    ctx.quadraticCurveTo(9.5, -len * 0.64, 13.5, -len * 0.58);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';

    // Diagonal gold qipao Mandarin lapel + twin parallel gold frog-clasp bars (=) matching lorena.jpg
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 3.7;
    ctx.beginPath();
    ctx.moveTo(-6.5, -len + 1.5);
    ctx.lineTo(9.2, -len + 11.2);
    ctx.stroke();
    ctx.strokeStyle = '#ECC25C';
    ctx.lineWidth = 2.35;
    ctx.beginPath();
    ctx.moveTo(-6.5, -len + 1.5);
    ctx.lineTo(9.2, -len + 11.2);
    ctx.moveTo(-2.2, -len + 7.2);
    ctx.lineTo(2.4, -len + 3.2);
    ctx.moveTo(1.6, -len + 10.4);
    ctx.lineTo(6.2, -len + 6.4);
    ctx.stroke();
    ctx.strokeStyle = '#FFF9D6';
    ctx.globalAlpha = 0.76;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-5.2, -len + 1.8);
    ctx.lineTo(7.8, -len + 9.8);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Crisp dark ink separation around twin frog clasps & warm imperial-gold knot beads
    ctx.fillStyle = '#F7DC88';
    for (const [kx, ky] of [
      [-2.2, -len + 7.2],
      [2.4, -len + 3.2],
      [1.6, -len + 10.4],
      [6.2, -len + 6.4],
    ]) {
      ctx.beginPath();
      ctx.arc(kx, ky, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 0.68;
      ctx.stroke();
    }

    // Gold armhole trim around black undershirt cap sleeves (both shoulders)
    ctx.strokeStyle = '#ECC25C';
    ctx.lineWidth = 2.35;
    ctx.beginPath();
    ctx.arc(-wTop + 2.5, -len + 5, 8.4, -0.7, 2.0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(wTop - 2.5, -len + 5, 8.4, Math.PI - 2.0, Math.PI + 0.7);
    ctx.stroke();

    // Black short-sleeve undershirt caps with crisp shoulder rim highlight
    ctx.fillStyle = pal.pants;
    ctx.beginPath();
    ctx.arc(-wTop + 2.5, -len + 5, 7.4, 0, Math.PI * 2);
    ctx.arc(wTop - 2.5, -len + 5, 7.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4A5262';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(-wTop + 2.5, -len + 5, 5.4, -2.2, -0.6);
    ctx.arc(wTop - 2.5, -len + 5, 5.4, -2.5, -0.9);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.28;
    ctx.beginPath();
    ctx.arc(-wTop + 2.5, -len + 5, 7.4, 0, Math.PI * 2);
    ctx.arc(wTop - 2.5, -len + 5, 7.4, 0, Math.PI * 2);
    ctx.stroke();
  },

  drawHeadBeforeBase(ctx, pal, isOutlinePass, pad, animTick, motion) {
    // Lorena's twin buns, tied ribbon bow & two notched royal-blue ribbon tails driven by normalized motion phase (clamped safely inside cell bounds)
    const rawWave = motion
      ? motion.loop
        ? Math.sin(motion.phase) * 3.8 + motion.torsoLean * 6.5
        : Math.sin(motion.t * Math.PI) * 4.6 + motion.torsoLean * 6.5
      : Math.sin(animTick * 0.35) * 4.0;
    const wave = Math.max(-5, Math.min(5, rawWave));
    const rawTrailX = motion
      ? (motion.loop ? Math.cos(motion.phase) * 1.4 : Math.sin(motion.t * Math.PI) * 2.0) - motion.torsoLean * 7.5
      : 0;
    const trailX = Math.max(-3.5, Math.min(8, rawTrailX));

    const drawRibbonTail = (sx: number, sy: number, ex: number, ey: number, halfW: number) => {
      const mx = (sx + ex) * 0.5 - 3.5;
      const my = (sy + ey) * 0.5;
      ctx.beginPath();
      ctx.moveTo(sx - halfW * 0.7, sy);
      ctx.quadraticCurveTo(mx - halfW, my, ex - halfW - pad, ey + pad);
      ctx.lineTo(ex, ey - 3.2 + pad * 0.4);
      ctx.lineTo(ex + halfW + pad, ey + pad);
      ctx.quadraticCurveTo(mx + halfW, my, sx + halfW * 0.7, sy);
      ctx.closePath();
      ctx.fillStyle = isOutlinePass ? pal.outline : pal.shirt;
      ctx.fill();
      if (!isOutlinePass) {
        // Crisp center fold shadow + satin edge highlight along notched ribbon tail
        ctx.strokeStyle = pal.shirtShadow;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 2);
        ctx.quadraticCurveTo(mx, my, ex, ey - 4.2);
        ctx.stroke();
        ctx.strokeStyle = '#FF8CC4';
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(sx + halfW * 0.42, sy + 2);
        ctx.quadraticCurveTo(mx + halfW * 0.58, my, ex + halfW * 0.55, ey - 2.6);
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(sx - halfW * 0.7, sy);
        ctx.quadraticCurveTo(mx - halfW, my, ex - halfW, ey);
        ctx.lineTo(ex, ey - 3.2);
        ctx.lineTo(ex + halfW, ey);
        ctx.quadraticCurveTo(mx + halfW, my, sx + halfW * 0.7, sy);
        ctx.closePath();
        ctx.stroke();
      }
    };

    const hasRaster = headSheetRegistry.hasHead('lorena');
    // Anchor notched ribbon tails directly beneath the elevated rear bun bow knot
    if (hasRaster) {
      drawRibbonTail(-20.4, -17.4, -29.0 + trailX, 12.3 + wave, 2.65);
      drawRibbonTail(-17.4, -16.8, -21.8 + trailX * 0.75, 13.6 + wave * 0.7, 2.35);
      if (isOutlinePass) {
        // Outer outline pass for the tied bow anchored directly at rear bun blue band
        ctx.fillStyle = pal.outline;
        ctx.beginPath();
        ctx.ellipse(-23.6, -18.6, 4.6 + pad * 0.65, 2.2 + pad * 0.55, -0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-18.4, -14.6, 4.1 + pad * 0.65, 2.0 + pad * 0.55, 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-20.4, -17.2, 2.35 + pad * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    drawRibbonTail(-20.6, -18.8, -29.8 + trailX, 12.5 + wave, 2.7);
    drawRibbonTail(-17.4, -17.8, -22.2 + trailX * 0.75, 14.0 + wave * 0.7, 2.4);

    // High twin ox-horn hair buns
    ctx.fillStyle = isOutlinePass ? pal.outline : pal.hair;
    ctx.beginPath();
    ctx.arc(-14.2, -26.4, 11.4 + pad, 0, Math.PI * 2);
    ctx.arc(10.4, -27.2, 10.8 + pad, 0, Math.PI * 2);
    ctx.fill();

    if (!isOutlinePass) {
      // Deep underside bun cel shadow crescents + sunlit chestnut highlight crescents
      ctx.fillStyle = pal.hairShadow;
      ctx.beginPath();
      ctx.arc(-14.2, -26.4, 11.1, 0.2, Math.PI - 0.1);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10.4, -27.2, 10.5, 0.2, Math.PI - 0.1);
      ctx.fill();

      ctx.fillStyle = pal.hairHighlight;
      ctx.beginPath();
      ctx.ellipse(-16.2, -29.6, 5.0, 2.6, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(8.6, -30.4, 4.6, 2.4, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#D29E79';
      ctx.lineWidth = 1.38;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-14.2, -26.4, 9.5, -Math.PI * 0.78, -Math.PI * 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10.4, -27.2, 8.9, -Math.PI * 0.78, -Math.PI * 0.25);
      ctx.stroke();
      if (pal.warmBounce) {
        ctx.strokeStyle = pal.warmBounce;
        ctx.globalAlpha = 0.34;
        ctx.lineWidth = 1.08;
        ctx.beginPath();
        ctx.arc(-14.2, -26.4, 9.6, Math.PI * 0.35, Math.PI * 0.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(10.4, -27.2, 9.0, Math.PI * 0.35, Math.PI * 0.85);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.lineCap = 'butt';

      // Subtle coiled hair swirl lines inside twin buns
      ctx.strokeStyle = pal.hairShadow;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(-14.2, -26.4, 6.2, 0.4, 2.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10.4, -27.2, 5.8, 0.5, 2.5);
      ctx.stroke();

      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.54;
      ctx.beginPath();
      ctx.arc(-14.2, -26.4, 11.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10.4, -27.2, 10.8, 0, Math.PI * 2);
      ctx.stroke();

      // Curved royal-blue crescent ribbon bands contouring flush around the roots of both twin buns (portrait_dd955a5a)
      const drawCurvedBunBand = (
        x1: number,
        y1: number,
        cx: number,
        cy: number,
        x2: number,
        y2: number,
        nx: number,
        ny: number
      ) => {
        ctx.fillStyle = '#EC2179';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.lineTo(x2 + nx, y2 + ny);
        ctx.quadraticCurveTo(cx + nx, cy + ny, x1 + nx, y1 + ny);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FF8CC4';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(x1 + nx * 0.42, y1 + ny * 0.42);
        ctx.quadraticCurveTo(cx + nx * 0.42, cy + ny * 0.42, x2 + nx * 0.42, y2 + ny * 0.42);
        ctx.stroke();
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.24;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.lineTo(x2 + nx, y2 + ny);
        ctx.quadraticCurveTo(cx + nx, cy + ny, x1 + nx, y1 + ny);
        ctx.closePath();
        ctx.stroke();
      };

      // Rear bun curved blue ribbon collar (hugging lower-right arc of rear bun)
      drawCurvedBunBand(-21.2, -17.6, -10.2, -20.8, -5.8, -31.8, 3.0, 2.2);
      // Front bun curved blue ribbon collar (hugging upper-left arc of front bun)
      drawCurvedBunBand(2.6, -31.4, 9.2, -23.0, 17.6, -20.6, -2.0, 2.9);

      // Two-loop tied bow + knot anchored directly at rear curved ribbon edge with satin pleats
      ctx.fillStyle = '#EC2179';
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.28;
      ctx.beginPath();
      ctx.ellipse(-23.6, -20.2, 4.6, 2.2, -0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-18.4, -16.2, 4.1, 2.0, 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#9E0B49';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-22.2, -19.2);
      ctx.lineTo(-24.8, -19.8);
      ctx.moveTo(-19.2, -17.2);
      ctx.lineTo(-17.4, -16.0);
      ctx.stroke();
      ctx.strokeStyle = '#FF8CC4';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-25.6, -20.8);
      ctx.lineTo(-22.2, -19.6);
      ctx.moveTo(-19.2, -16.8);
      ctx.lineTo(-16.8, -15.4);
      ctx.stroke();
      ctx.fillStyle = '#EC2179';
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.28;
      ctx.beginPath();
      ctx.arc(-20.4, -18.8, 2.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFAAD3';
      ctx.beginPath();
      ctx.arc(-21.0, -19.3, 0.68, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  drawHeadAfterBase(ctx, pal, isOutlinePass) {
    if (isOutlinePass || !headSheetRegistry.hasHead('lorena')) return;
    // Tied pink bow + knot sitting right in front of the rear bun's pink ribbon collar
    ctx.fillStyle = '#EC2179';
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.26;
    ctx.beginPath();
    ctx.ellipse(-23.6, -18.6, 4.5, 2.1, -0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-18.4, -14.6, 4.0, 1.95, 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#9E0B49';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-22.2, -17.6);
    ctx.lineTo(-24.8, -18.2);
    ctx.moveTo(-19.2, -15.6);
    ctx.lineTo(-17.4, -14.4);
    ctx.stroke();
    ctx.strokeStyle = '#FF8CC4';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-25.6, -19.2);
    ctx.lineTo(-22.2, -18.0);
    ctx.moveTo(-19.2, -15.2);
    ctx.lineTo(-16.8, -13.8);
    ctx.stroke();
    ctx.fillStyle = '#EC2179';
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.26;
    ctx.beginPath();
    ctx.arc(-20.4, -17.2, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFAAD3';
    ctx.beginPath();
    ctx.arc(-21.0, -17.7, 0.65, 0, Math.PI * 2);
    ctx.fill();
  },

  traceHeadBase(ctx, r, pad) {
    // Graceful slender heart-shaped face tapering smoothly to a gentle chin (portrait_dd955a5a)
    const rx = r * 0.85 + pad;
    const ry = r * 1.03 + pad;
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 0.94, -ry, rx * 0.96, -ry * 0.14, rx * 0.88, ry * 0.36);
    ctx.bezierCurveTo(rx * 0.74, ry * 0.84, rx * 0.32, ry * 1.02, rx * 0.04, ry * 1.0);
    ctx.bezierCurveTo(-rx * 0.52, ry * 1.0, -rx * 0.94, ry * 0.66, -rx * 0.94, 0);
    ctx.bezierCurveTo(-rx * 0.94, -ry * 0.7, -rx * 0.64, -ry, 0, -ry);
    ctx.closePath();
  },

  drawHeadOutline(ctx, pad) {
    ctx.beginPath();
    ctx.ellipse(-1, -11, 16.2 + pad, 9.2 + pad, 0, 0, Math.PI * 2);
    ctx.fill();
  },

  drawJawAndFaceShading(ctx, pal) {
    // Delicate temple & jawline cel shadow, bang forehead overhang shadow & warm cheekbone highlight (lorena.jpg)
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.moveTo(-14.8, -6.5);
    ctx.quadraticCurveTo(-7.2, -4.5, -5.0, 4.5);
    ctx.quadraticCurveTo(-3.2, 13.5, 2.5, 17.5);
    ctx.quadraticCurveTo(-12.8, 16.0, -15.4, 2.0);
    ctx.closePath();
    ctx.fill();

    // Soft hairline overhang shadow beneath feathered chestnut bangs
    ctx.fillStyle = pal.skinShadow;
    ctx.globalAlpha = 0.36;
    ctx.beginPath();
    ctx.moveTo(-12.6, -7.2);
    ctx.quadraticCurveTo(-1.0, -4.4, 12.0, -5.6);
    ctx.lineTo(12.0, -10.5);
    ctx.quadraticCurveTo(-1.0, -11.8, -12.8, -9.8);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = pal.skinHighlight;
    ctx.beginPath();
    ctx.ellipse(-0.2, 3.2, 3.8, 1.9, -0.15, 0, Math.PI * 2);
    ctx.ellipse(6.4, 15.6, 2.1, 0.85, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.skinHighlight;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(9.4, 9.8);
    ctx.quadraticCurveTo(9.8, 13.0, 6.4, 15.8);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
  },

  drawHairAndBeard(ctx, pal) {
    // Smooth feathered center-parted warm brown bangs & curved cheek-framing lock (portrait_dd955a5a)
    const traceLorenaBangs = () => {
      ctx.beginPath();
      ctx.moveTo(-15.2, 5.4);
      ctx.quadraticCurveTo(-16.1, -1.6, -15.4, -5.2);
      ctx.quadraticCurveTo(-14.6, -20.6, 13.0, -17.2);
      ctx.quadraticCurveTo(15.8, -8.8, 12.8, -2.4);
      ctx.quadraticCurveTo(10.8, -5.6, 7.8, -6.6);
      ctx.quadraticCurveTo(6.2, -9.4, 5.0, -11.2);
      ctx.quadraticCurveTo(3.8, -7.4, 1.0, -5.2);
      ctx.quadraticCurveTo(-0.4, -8.6, -1.2, -12.0);
      ctx.quadraticCurveTo(-3.8, -6.8, -8.4, -5.2);
      ctx.quadraticCurveTo(-11.4, -6.4, -12.2, -7.8);
      ctx.quadraticCurveTo(-12.6, -1.8, -13.1, 4.0);
      ctx.quadraticCurveTo(-14.3, 5.8, -15.2, 5.4);
      ctx.closePath();
    };

    traceLorenaBangs();
    ctx.fillStyle = pal.hair;
    ctx.fill();

    // Subtle warm chestnut bang shadow & feathered strand curves
    ctx.fillStyle = pal.hairShadow;
    ctx.beginPath();
    ctx.moveTo(-15.2, 5.4);
    ctx.quadraticCurveTo(-16.1, -1.6, -15.4, -5.2);
    ctx.quadraticCurveTo(-14.6, -12.8, -8.4, -16.8);
    ctx.quadraticCurveTo(-12.6, -11.0, -12.2, -7.8);
    ctx.quadraticCurveTo(-12.6, -1.8, -13.1, 4.0);
    ctx.quadraticCurveTo(-14.3, 5.8, -15.2, 5.4);
    ctx.closePath();
    ctx.fill();

    traceLorenaBangs();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.60;
    ctx.stroke();

    ctx.strokeStyle = pal.hairShadow;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.28;
    ctx.beginPath();
    ctx.moveTo(-1.4, -12.0);
    ctx.quadraticCurveTo(-2.2, -9.0, -3.8, -7.2);
    ctx.moveTo(5.0, -11.2);
    ctx.quadraticCurveTo(5.8, -8.6, 7.0, -7.2);
    ctx.stroke();

    ctx.strokeStyle = pal.hairHighlight;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-9.0, -14.2);
    ctx.quadraticCurveTo(-1.0, -16.4, 7.2, -13.2);
    ctx.moveTo(-6.5, -10.4);
    ctx.quadraticCurveTo(-3.5, -12.2, -1.6, -11.8);
    ctx.stroke();
    ctx.strokeStyle = '#D9A681';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(5.6, -10.8);
    ctx.quadraticCurveTo(8.2, -10.2, 9.8, -7.8);
    ctx.moveTo(-7.2, -15.2);
    ctx.quadraticCurveTo(-0.5, -17.2, 5.4, -15.0);
    ctx.moveTo(-13.8, -4.0);
    ctx.quadraticCurveTo(-13.8, -0.5, -13.6, 2.5);
    ctx.stroke();
    ctx.lineCap = 'butt';
  },

  drawAfterEyes(ctx, nearX, farX, eyeY, pal, hurt) {
    // Lorena's expressive winged upper eyelashes, outer lower flick & subtle peach-rose cheek blush (portrait_dd955a5a)
    if (!hurt) {
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.96;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(nearX - 4.9, eyeY - 1.2);
      ctx.quadraticCurveTo(nearX, eyeY - 3.9, nearX + 4.9, eyeY - 1.5);
      ctx.moveTo(nearX - 4.6, eyeY - 1.0);
      ctx.lineTo(nearX - 7.0, eyeY - 2.9);
      ctx.moveTo(nearX - 4.3, eyeY + 1.0);
      ctx.lineTo(nearX - 5.5, eyeY + 1.5);
      ctx.moveTo(farX - 3.2, eyeY - 1.2);
      ctx.quadraticCurveTo(farX, eyeY - 3.5, farX + 4.1, eyeY - 1.6);
      ctx.moveTo(farX + 3.8, eyeY - 1.5);
      ctx.lineTo(farX + 5.1, eyeY - 2.6);
      ctx.stroke();
      ctx.lineCap = 'butt';

      ctx.fillStyle = 'rgba(235, 118, 126, 0.21)';
      ctx.beginPath();
      ctx.ellipse(0.4, 4.4, 3.4, 1.75, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  drawNose(ctx) {
    // Petite upturned nose with soft bridge curve (portrait_dd955a5a)
    ctx.moveTo(8.4, -0.3);
    ctx.quadraticCurveTo(10.6, 2.2, 7.7, 3.3);
  },

  drawHappyMouth(ctx, pal) {
    // Bright radiant open-tooth smile with soft pink lower lip cushion matching portrait_dd955a5a
    const traceSmile = () => {
      ctx.beginPath();
      ctx.moveTo(2.4, 6.8);
      ctx.quadraticCurveTo(6.8, 6.4, 11.4, 6.6);
      ctx.quadraticCurveTo(7.0, 13.0, 2.4, 6.8);
      ctx.closePath();
    };
    traceSmile();
    ctx.fillStyle = '#6E1D28';
    ctx.fill();
    ctx.save();
    traceSmile();
    ctx.clip();
    // Crisp white curved upper teeth row
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(1.5, 5.4);
    ctx.lineTo(12.5, 5.4);
    ctx.lineTo(12.5, 8.2);
    ctx.quadraticCurveTo(7.0, 9.2, 1.5, 8.2);
    ctx.closePath();
    ctx.fill();
    // Soft rose tongue
    ctx.fillStyle = '#E86B7B';
    ctx.beginPath();
    ctx.ellipse(6.8, 11.8, 3.4, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    traceSmile();
    ctx.strokeStyle = pal?.outline ?? '#200B16';
    ctx.lineWidth = 1.44;
    ctx.stroke();
    ctx.strokeStyle = pal?.outline ?? '#200B16';
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(2.1, 6.7);
    ctx.lineTo(1.7, 7.1);
    ctx.moveTo(11.6, 6.5);
    ctx.lineTo(12.0, 6.9);
    ctx.stroke();
    // Soft pink lower lip cushion & subtle lip highlight matching portrait_dd955a5a
    ctx.strokeStyle = '#E4838E';
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(4.6, 11.6);
    ctx.quadraticCurveTo(6.9, 12.6, 9.2, 11.4);
    ctx.stroke();
    ctx.strokeStyle = '#FFC2CE';
    ctx.lineWidth = 0.92;
    ctx.beginPath();
    ctx.moveTo(5.6, 11.9);
    ctx.quadraticCurveTo(6.9, 12.3, 8.2, 11.8);
    ctx.stroke();
    ctx.lineCap = 'butt';
  },

  drawCalmOrFierceMouth(ctx) {
    // Confident warm martial-artist grin across combat stances
    ctx.lineCap = 'round';
    ctx.moveTo(3.4, 8.2);
    ctx.quadraticCurveTo(7.6, 10.6, 11.0, 7.6);
    ctx.stroke();
    ctx.lineCap = 'butt';
  },

  drawBackLegDetails(ctx, { bHip, backLeg, pal }) {
    // Crisp dark-slate legging athletic quad & knee cel highlight + warm bounce (portrait_dd955a5a)
    ctx.strokeStyle = '#424A58';
    ctx.lineWidth = 2.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bHip.x + 2, bHip.y + 8);
    ctx.quadraticCurveTo(backLeg.mid.x + 2, (bHip.y + backLeg.mid.y) * 0.5, backLeg.mid.x + 3.5, backLeg.mid.y - 5);
    ctx.stroke();
    if (pal.warmBounce) {
      ctx.strokeStyle = pal.warmBounce;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(bHip.x - 5.2, bHip.y + 12);
      ctx.quadraticCurveTo(backLeg.mid.x - 5.6, (bHip.y + backLeg.mid.y) * 0.5, backLeg.mid.x - 4.8, backLeg.mid.y - 6);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.lineCap = 'butt';
  },

  drawFrontLegDetails(ctx, { fHip, frontLeg, pal }) {
    // Crisp dark-slate legging athletic sheen on near quad, knee & shin + subtle knee crease
    ctx.strokeStyle = '#485263';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fHip.x + 1, fHip.y + 10);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1.5, (fHip.y + frontLeg.mid.y) * 0.5, frontLeg.mid.x + 2.5, frontLeg.mid.y - 4);
    ctx.moveTo(frontLeg.mid.x + 1, frontLeg.mid.y + 6);
    ctx.quadraticCurveTo(frontLeg.end.x + 1, (frontLeg.mid.y + frontLeg.end.y) * 0.5, frontLeg.end.x + 1.5, frontLeg.end.y - 16);
    ctx.stroke();
    ctx.strokeStyle = '#6A778C';
    ctx.globalAlpha = 0.64;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(fHip.x + 1.6, fHip.y + 13);
    ctx.quadraticCurveTo(frontLeg.mid.x + 2.2, (fHip.y + frontLeg.mid.y) * 0.5, frontLeg.mid.x + 2.8, frontLeg.mid.y - 8);
    ctx.stroke();
    if (pal.warmBounce) {
      ctx.strokeStyle = pal.warmBounce;
      ctx.globalAlpha = 0.36;
      ctx.lineWidth = 1.14;
      ctx.beginPath();
      ctx.moveTo(fHip.x - 6.8, fHip.y + 14);
      ctx.quadraticCurveTo(frontLeg.mid.x - 7.0, (fHip.y + frontLeg.mid.y) * 0.5, frontLeg.mid.x - 6.2, frontLeg.mid.y - 6);
      ctx.moveTo(frontLeg.mid.x - 5.2, frontLeg.mid.y + 7);
      ctx.quadraticCurveTo(frontLeg.end.x - 5.0, (frontLeg.mid.y + frontLeg.end.y) * 0.5, frontLeg.end.x - 4.2, frontLeg.end.y - 18);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(frontLeg.mid.x - 4.0, frontLeg.mid.y + 0.5);
    ctx.quadraticCurveTo(frontLeg.mid.x + 0.5, frontLeg.mid.y + 2.2, frontLeg.mid.x + 4.4, frontLeg.mid.y + 1.2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
  },

  drawOverLegs(ctx, pelvis, chest, pal, isOutlinePass, extraPad, motion) {
    drawLorenaQipaoFlap(ctx, pelvis, chest, pal, isOutlinePass, extraPad, motion);
  },
};
