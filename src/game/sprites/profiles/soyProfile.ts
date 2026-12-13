import { soyKaratePoses } from './soyKaratePoses';
import { CharacterSpriteProfile, lerp, PoseBuildContext } from '../artistTypes';

function timeOverPose({ base }: PoseBuildContext) {
  return {
    ...base,
    pelvis: { x: 0, y: -100 },
    torsoLean: 0,
    headTilt: 0,
    chestTurn: 0,
    frontHand: { x: 16, y: -136 },
    backHand: { x: -23, y: -111 },
    frontFoot: { x: 22, y: 0 },
    backFoot: { x: -22, y: 0 },
    backShoeScaleX: -0.65,
    lightFarSleeve: true,
    projectedJoints: {
      chest: { x: 0, y: -144 }, head: { x: 3, y: -169 },
      nearShoulder: { x: -28, y: -141 }, farShoulder: { x: 28, y: -141 },
      nearElbow: { x: -36, y: -113 }, farElbow: { x: 36, y: -116 },
      nearKnee: { x: -19, y: -53 }, farKnee: { x: 19, y: -53 },
    },
  };
}

export const soyProfile: CharacterSpriteProfile = {
  id: 'soy',
  palette: {
    outline: '#220C18',
    outerOutline: '#260822',
    skin: '#E39856',
    skinShadow: '#BC7037',
    skinDeepShadow: '#924D22',
    skinHighlight: '#FABF84',
    hair: '#1E1812',
    hairShadow: '#140C09',
    hairHighlight: '#5A4333',
    hairUndercut: '#362A24',
    shirt: '#EDF5F8',
    shirtShadow: '#C6D4DE',
    shirtDeepShadow: '#9FB1BF',
    shirtHighlight: '#FFFFFF',
    chestHighlightAlpha: 0.94,
    leadLimbHighlight: true,
    pants: '#BBA26A',
    pantsShadow: '#927B4B',
    pantsDeepShadow: '#6F5B33',
    pantsHighlight: '#D4BE86',
    warmBounce: '#F2BF92',
    belt: '#4D3622',
    buckle: '#8D9C8C',
    shoe: '#1E242B',
    shoeAccent: '#343B44',
    accent: '#34D399',
    eyeColor: '#4A2616',
    torsoW: 16.4,
    shoulderW: 35.0,
    bellyBulge: 0.25,
    torsoH: 39,
    armThick: 11.4,
    legThick: 13.0,
    headR: 17.2,
    scaleY: 0.99,
  },
  rig: {
    headScale: 0.74,
    legSeg: 40,
    armSeg: 26.5,
    neckLengthMul: 1.06,
    headOffsetX: 1.7,
    shoulderDrop: 2.2,
    hairTopExtent: 40.0,
    hipBridge: {
      crotchDrop: 13.5,
      fullness: 1.06,
      foldIntensity: 1.1,
    },
    limbCurvature: {
      forearmBulge: 0.96,
      thighOutBulge: 2.85,
    },
  },
  posture: {
    crouchPelvisY: -34,
    crouchStanceHalfW: 26,
    crouchFrontHand: { x: 42, y: -62 },
    crouchBackHand: { x: 13, y: -60 },
    crouchWristTiltFront: -0.16,
    crouchWristTiltBack: 0.18,
    blockFrontHand: { x: 31, y: -104 },
    blockBackHand: { x: 15, y: -90 },
    blockCrouchFrontHand: { x: 31, y: -69 },
    blockCrouchBackHand: { x: 13, y: -58 },
    jumpFrontHand: { x: 35, y: -112 },
    jumpBackHand: { x: -16, y: -84 },
    strikeYOffset: 1,
    walkStrideScale: 0.96,
    walkArmSwingMul: 0.12,
    idleBobAmp: 1.2,
    idleSwayAmp: 1.45,
    idleShoulderRoll: 0.03,
    idleHeadStabilize: 0.86,
    idleRearHandLock: 0.90,
    idleKneeSpring: 0.72,
    idleWeightShiftX: 0.72,
    idleWristRelax: 0.82,
    walkLiftY: 9.8,
    walkBobAmp: 2.25,
    walkLeanFwd: 0.082,
    walkLeanBack: -0.045,
    walkHipShift: 2.8,
    walkHeadStabilize: 0.84,
    walkRearHandLock: 0.86,
    walkKneeDrive: 0.94,
    walkCenterOffset: 2.5,
    walkGaitWeight: 1.06,
    walkArmPhaseLag: 0.22,
    guardHandFollow: true,
    punchLeanMul: 1.18,
    kickLeanMul: 0.9,
    kickHeightOffset: -2,
    jumpPelvisOffset: 2,
  },
  neckWidth: 11.8,
  handRadius: 7.5,
  arms: {
    mode: 'shortSleeve',
    sleeveCut: 0.40,
    backBareBicepMul: 0.92,
    backSleeveStartMul: 0.96,
    backSleeveEndMul: 0.94,
    frontBareBicepMul: 0.92,
    frontSleeveStartMul: 0.90,
    frontSleeveEndMul: 0.94,
    forearmStartMul: 0.86,
    forearmEndMul: 0.56,
  },
  face: {
    eyeNearW: 3.35,
    eyeFarW: 2.55,
    eyeH: 1.88,
    eyeFarH: 1.62,
    eyeNearX: 3.5,
    eyeFarX: 12.4,
    eyeYOffset: -0.55,
    eyeTilt: -0.10,
    eyeAlmond: true,
    irisBounceColor: '#8B4D2B',
    largeEyeOutline: false,
    browColorFromHairShadow: true,
    browWidth: 3.65,
    browTaper: 0.84,
    fierceBrowNearOuterY: 6.2,
    fierceBrowNearInnerY: 1.4,
    fierceBrowFarInnerY: 1.55,
    fierceBrowFarOuterY: 5.85,
    eyeSquint: 0.38,
    eyeUpperLidWeight: 2.2,
    eyeLowerLidWeight: 1.05,
    earX: -12.1,
    earY: 1.5,
    mouthXOffset: 0.45,
    mouthYOffset: -0.95,
    mouthScale: 0.82,
  },

  getStancePose() {
    // Broad brawler guard matching portrait_7a2923e8 / soy.jpg: near fist across upper pec, lead fist raised inward, planted wide cargo stance
    return {
      pelvis: { x: -4, y: -51 },
      torsoLean: 0.145,
      headTilt: -0.04,
      chestTurn: 0.56,
      frontHand: { x: 52, y: -93 },
      backHand: { x: 14, y: -82 },
      frontWristTilt: -0.21,
      backWristTilt: 0.20,
      frontElbowBend: 1,
      backElbowBend: 1,
      frontFoot: { x: 34, y: 0 },
      backFoot: { x: -42, y: 0 },
      frontKneeBias: -1,
      // Camera-near rear leg opens outward, as in the portrait's planted stance.
      backKneeBias: 1,
      groundFeet: true,
      expression: 'fierce',
    };
  },

  poseOverrides: {
    ...soyKaratePoses,
    hitstun({ base, f }) {
      // Stunned: roll the shoulder and drop the chin over two planted shoes.
      const forward = f === 1;
      return {
        ...base,
        pelvis: { x: forward ? -3 : -8, y: -87 },
        torsoLean: forward ? 0.33 : 0.06,
        headTilt: forward ? 0.52 : 0.25,
        frontHand: { x: forward ? 54 : 43, y: -103 },
        backHand: forward ? { x: 13, y: -118 } : { x: 1, y: -115 },
        frontFoot: { x: 20, y: 0 },
        backFoot: { x: -33, y: 0 },
        backShoeScaleX: -0.65,
        lightFarSleeve: true,
        projectedJoints: {
          chest: { x: forward ? 11 : -5, y: -132 },
          head: forward ? { x: 30, y: -147 } : { x: 7, y: -151 },
          nearShoulder: forward ? { x: -3, y: -137 } : { x: -23, y: -131 },
          farShoulder: { x: forward ? 26 : 13, y: -127 },
          nearElbow: forward ? { x: -13, y: -109 } : { x: -26, y: -107 },
          farElbow: { x: forward ? 28 : 16, y: -102 },
          nearKnee: { x: forward ? -18 : -15, y: -52 },
          farKnee: { x: forward ? 24 : 21, y: -57 },
        },
        expression: 'hurt',
      };
    },
    defeat: timeOverPose,
    turnaround: timeOverPose,
  },

  buildIntroPose({ base, t }) {
    // Block Captain step-in: composed upright readiness -> shoulder roll & wide guard lock (t=1 === base)
    const stepT = Math.min(1, t / 0.55);
    const stepEase = stepT * stepT * (3 - 2 * stepT);
    const raw = Math.max(0, (t - 0.14) / 0.86);
    const raise = raw * raw * (3 - 2 * raw);
    const shoulderRoll = Math.sin(Math.min(1, t) * Math.PI) * 0.06;
    return {
      ...base,
      pelvis: {
        x: lerp(base.pelvis.x - 5, base.pelvis.x, stepEase),
        y: lerp(base.pelvis.y + 4.0, base.pelvis.y, raise),
      },
      torsoLean: lerp(0.03, base.torsoLean, raise),
      headTilt: lerp(0.02, base.headTilt, raise),
      chestTurn: lerp(0.14, base.chestTurn, raise) - shoulderRoll,
      frontHand: {
        x: lerp(28, base.frontHand.x, raise),
        y: lerp(-68, base.frontHand.y, raise) - Math.sin(raise * Math.PI) * 3.0,
      },
      backHand: {
        x: lerp(-4, base.backHand.x, raise),
        y: lerp(-68, base.backHand.y, raise),
      },
      frontWristTilt: lerp(0.06, base.frontWristTilt ?? -0.16, raise),
      backWristTilt: lerp(0.08, base.backWristTilt ?? 0.18, raise),
      frontFoot: { x: lerp(24, base.frontFoot.x, stepEase), y: 0 },
      backFoot: { x: lerp(-30, base.backFoot.x, stepEase), y: 0 },
      expression: t >= 0.45 ? 'fierce' : 'calm',
    };
  },

  buildVictoryIntroPose({ base, f, count }) {
    // Bob-and-weave slip into explosive celebratory uppercut
    if (f <= 1) {
      const dip = f === 0 ? 0.52 : 1;
      return {
        ...base,
        pelvis: { x: -7 * dip, y: lerp(base.pelvis.y, -45, dip) },
        torsoLean: lerp(base.torsoLean, 0.25, dip),
        headTilt: lerp(base.headTilt, 0.06, dip),
        frontHand: { x: lerp(base.frontHand.x, 26, dip), y: lerp(base.frontHand.y, -72, dip) },
        backHand: { x: lerp(base.backHand.x, 4, dip), y: lerp(base.backHand.y, -78, dip) },
        frontWristTilt: -0.1,
        backWristTilt: 0.14,
        frontFoot: { x: 26, y: 0 },
        backFoot: { x: -28, y: 0 },
        expression: 'fierce',
      };
    }
    const rawT = (f - 2) / Math.max(1, count - 3);
    const punchT = 1 - Math.pow(1 - rawT, 1.8);
    return {
      ...base,
      pelvis: { x: lerp(-4, 1, punchT), y: lerp(-48, -52, punchT) },
      torsoLean: lerp(0.18, -0.06, punchT),
      headTilt: lerp(0.04, -0.05, punchT),
      chestTurn: lerp(0.32, 0.48, punchT),
      frontHand: { x: lerp(30, 27, punchT), y: lerp(-90, -130, punchT) },
      backHand: { x: -17, y: -79 },
      frontWristTilt: lerp(-0.22, -0.14, punchT),
      backWristTilt: 0.12,
      frontFoot: { x: 27, y: 0 },
      backFoot: { x: -29, y: 0 },
      expression: f < count - 1 ? 'shout' : 'fierce',
      smear:
        f < count - 1
          ? {
              kind: 'upper',
              x: 34,
              y: lerp(-98, -128, punchT),
              radius: 28,
              angle: -1.15,
              intensity: 1 - punchT * 0.22,
            }
          : undefined,
    };
  },

  buildVictoryActionPose({ base, f }) {
    // Seamless follow-through from uppercut (27,-130) -> chest thump -> champion fist raise (f=5 === victoryHold)
    if (f === 0) {
      return {
        ...base,
        pelvis: { x: 1, y: -52 },
        torsoLean: -0.06,
        headTilt: -0.05,
        chestTurn: 0.48,
        frontHand: { x: 27, y: -130 },
        backHand: { x: -17, y: -79 },
        frontWristTilt: -0.14,
        backWristTilt: 0.12,
        frontFoot: { x: 27, y: 0 },
        backFoot: { x: -29, y: 0 },
        expression: 'fierce',
      };
    }
    if (f <= 3) {
      const thump = Math.sin(((f - 1) / 2) * Math.PI);
      const dropT = f === 1 ? 0.65 : 1.0;
      return {
        ...base,
        pelvis: { x: 0, y: -52 },
        torsoLean: -0.04,
        headTilt: -0.05 + thump * 0.03,
        chestTurn: 0.36 + thump * 0.08,
        frontHand: { x: lerp(27, 26 + thump * 4, dropT), y: lerp(-130, -104 + thump * 3, dropT) },
        backHand: { x: -18, y: -78 },
        frontWristTilt: -0.10,
        backWristTilt: 0.12,
        frontFoot: { x: 27, y: 0 },
        backFoot: { x: -29, y: 0 },
        expression: f === 3 ? 'shout' : 'fierce',
      };
    }
    const raiseT = f === 4 ? 0.56 : 1.0;
    const smoothRaise = raiseT * raiseT * (3 - 2 * raiseT);
    return {
      ...base,
      pelvis: { x: 0, y: -52 },
      torsoLean: lerp(-0.04, -0.05, smoothRaise),
      headTilt: lerp(-0.04, -0.06, smoothRaise),
      chestTurn: lerp(0.36, 0.44, smoothRaise),
      frontHand: { x: lerp(26, 25, smoothRaise), y: lerp(-104, -133, smoothRaise) },
      backHand: { x: -18, y: -76 },
      frontWristTilt: lerp(0.08, -0.2, smoothRaise),
      backWristTilt: 0.1,
      frontFoot: { x: 28, y: 0 },
      backFoot: { x: -30, y: 0 },
      expression: f === 4 ? 'shout' : 'fierce',
    };
  },

  buildVictoryHoldPose({ base }, breath) {
    return {
      ...base,
      pelvis: { x: 0, y: -52 + breath * 1.2 },
      torsoLean: -0.05 + breath * 0.014,
      headTilt: -0.06,
      chestTurn: 0.44,
      frontHand: { x: 25, y: -133 + breath * 1.6 },
      backHand: { x: -18, y: -76 + breath * 1.0 },
      frontWristTilt: -0.2,
      backWristTilt: 0.1,
      frontFoot: { x: 28, y: 0 },
      backFoot: { x: -30, y: 0 },
      expression: 'fierce',
    };
  },

  buildVictoryPose({ base }, lift) {
    return {
      ...base,
      pelvis: { x: 0, y: lerp(base.pelvis.y, -52, lift) },
      torsoLean: lerp(base.torsoLean, -0.05, lift),
      headTilt: lerp(base.headTilt, -0.06, lift),
      chestTurn: lerp(base.chestTurn, 0.44, lift),
      frontHand: { x: lerp(base.frontHand.x, 25, lift), y: lerp(base.frontHand.y, -133, lift) },
      backHand: { x: lerp(base.backHand.x, -18, lift), y: lerp(base.backHand.y, -76, lift) },
      frontWristTilt: lerp(base.frontWristTilt ?? -0.16, -0.2, lift),
      backWristTilt: lerp(base.backWristTilt ?? 0.18, 0.1, lift),
      frontFoot: { x: lerp(base.frontFoot.x, 28, lift), y: 0 },
      backFoot: { x: lerp(base.backFoot.x, -30, lift), y: 0 },
      expression: 'fierce',
    };
  },

  drawFootShoe(ctx, pal, isOutlinePass, pad, isNearSide) {
    // Sleek matte-charcoal street sneakers with 3/4 near-foot foreshortening & crisp laces (portrait_7a2923e8)
    ctx.save();
    if (isNearSide) {
      ctx.fillStyle = isOutlinePass ? pal.outline : pal.shoe;
      ctx.beginPath();
      ctx.moveTo(-8.4 - pad, -10.2 - pad);
      ctx.quadraticCurveTo(-2.5, -11.8 - pad, 3.6 + pad, -10.2 - pad);
      ctx.quadraticCurveTo(11.0 + pad, -6.6, 11.6 + pad, -0.3);
      ctx.quadraticCurveTo(11.8 + pad, 2.0 + pad, 7.6 + pad, 2.2 + pad);
      ctx.lineTo(-6.6 - pad, 2.2 + pad);
      ctx.quadraticCurveTo(-10.0 - pad, 1.7 + pad, -9.4 - pad, -3.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isOutlinePass ? pal.outline : pal.pants;
      ctx.beginPath();
      ctx.roundRect(-8.4 - pad, -13.6 - pad, 13.8 + pad * 2, 5.0 + pad * 2, 2.1);
      ctx.fill();

      if (!isOutlinePass) {
        // Upper sneaker cel highlight rim & collar seam
        ctx.fillStyle = '#2B323A';
        ctx.beginPath();
        ctx.moveTo(-8.2, -9.8);
        ctx.quadraticCurveTo(-2.5, -11.2, 3.4, -9.8);
        ctx.quadraticCurveTo(9.4, -6.5, 10.6, -2.2);
        ctx.lineTo(4.0, -2.4);
        ctx.quadraticCurveTo(0.2, -7.8, -8.2, -9.8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#9AA6B6';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-5.8, -10.3);
        ctx.quadraticCurveTo(-1.2, -11.4, 3.2, -9.8);
        ctx.stroke();
        ctx.lineCap = 'butt';

        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.54;
        ctx.beginPath();
        ctx.moveTo(-8.4, -10.2);
        ctx.quadraticCurveTo(-2.5, -11.8, 3.6, -10.2);
        ctx.quadraticCurveTo(11.0, -6.6, 11.6, -0.3);
        ctx.quadraticCurveTo(11.8, 2.0, 7.6, 2.2);
        ctx.lineTo(-6.6, 2.2);
        ctx.quadraticCurveTo(-10.0, 1.7, -9.4, -3.5);
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = pal.shoeAccent;
        ctx.beginPath();
        ctx.moveTo(-9.0, -2.0);
        ctx.lineTo(11.0, -1.8);
        ctx.quadraticCurveTo(11.0, 1.6, 7.6, 1.8);
        ctx.lineTo(-6.6, 1.8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.12;
        ctx.stroke();

        // Four horizontal dark-charcoal lace bars + twin eyelet glints + tongue highlight (soy.jpg)
        ctx.strokeStyle = '#586370';
        ctx.lineWidth = 1.32;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-3.0, -7.8);
        ctx.lineTo(2.2, -7.8);
        ctx.moveTo(-3.4, -6.1);
        ctx.lineTo(2.6, -6.1);
        ctx.moveTo(-3.8, -4.4);
        ctx.lineTo(3.0, -4.4);
        ctx.moveTo(-4.0, -2.8);
        ctx.lineTo(3.4, -2.8);
        ctx.stroke();
        ctx.fillStyle = '#9BA8B8';
        for (const [ex, ey] of [[-4.0, -7.8], [3.1, -7.8], [-4.3, -6.1], [3.5, -6.1], [-4.7, -4.4], [3.9, -4.4], [-4.9, -2.8], [4.3, -2.8]]) {
          ctx.beginPath();
          ctx.arc(ex, ey, 0.50, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = '#566070';
        ctx.lineWidth = 0.98;
        ctx.beginPath();
        ctx.moveTo(-6.2, -0.2);
        ctx.lineTo(8.2, -0.2);
        ctx.stroke();
        ctx.strokeStyle = pal.warmBounce ?? '#F7DFC2';
        ctx.globalAlpha = pal.warmBounce ? 0.34 : 0.24;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(-5.8, -1.4);
        ctx.lineTo(8.4, -1.3);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineCap = 'butt';

        ctx.fillStyle = pal.pantsShadow;
        ctx.beginPath();
        ctx.roundRect(-8.4, -13.4, 5.8, 5.0, 1.8);
        ctx.fill();
        ctx.strokeStyle = '#DFD096';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(-2.4, -12.6);
        ctx.lineTo(4.0, -12.6);
        ctx.stroke();
        ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
        ctx.lineWidth = 0.78;
        ctx.beginPath();
        ctx.moveTo(-6.8, -9.8);
        ctx.lineTo(3.8, -9.8);
        ctx.stroke();
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.32;
        ctx.beginPath();
        ctx.roundRect(-8.4, -13.4, 13.8, 5.0, 2.1);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    ctx.fillStyle = isOutlinePass ? pal.outline : pal.shoe;
    ctx.beginPath();
    ctx.moveTo(-8.2 - pad, -9.2 - pad);
    ctx.lineTo(5.0 + pad, -9.2 - pad);
    ctx.quadraticCurveTo(18.6 + pad, -6.5, 18.8 + pad, -0.3);
    ctx.quadraticCurveTo(18.8 + pad, 1.6 + pad, 15.4 + pad, 1.8 + pad);
    ctx.lineTo(-8.4 - pad, 1.8 + pad);
    ctx.quadraticCurveTo(-9.6 - pad, 1.4 + pad, -9.0 - pad, -3.5);
    ctx.closePath();
    ctx.fill();

    // Draped khaki cargo hem sitting neatly over sneaker collar
    ctx.fillStyle = isOutlinePass ? pal.outline : pal.pants;
    ctx.beginPath();
    ctx.roundRect(-8.6 - pad, -13.4 - pad, 15.6 + pad * 2, 5.2 + pad * 2, 2.2);
    ctx.fill();

    if (!isOutlinePass) {
      ctx.strokeStyle = '#8D98A8';
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(5.2, -8.5);
      ctx.quadraticCurveTo(12.2, -7.2, 16.4, -3.8);
      ctx.stroke();
      ctx.lineCap = 'butt';

      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.54;
      ctx.beginPath();
      ctx.moveTo(-8.2, -9.2);
      ctx.lineTo(5.0, -9.2);
      ctx.quadraticCurveTo(18.6, -6.5, 18.8, -0.3);
      ctx.quadraticCurveTo(18.8, 1.6, 15.4, 1.8);
      ctx.lineTo(-8.4, 1.8);
      ctx.quadraticCurveTo(-9.6, 1.4, -9.0, -3.5);
      ctx.closePath();
      ctx.stroke();

      // Matte dark-slate sneaker outsole, curved quarter seam, heel counter & toe cap contour
      ctx.strokeStyle = '#4B5360';
      ctx.lineWidth = 1.12;
      ctx.beginPath();
      ctx.moveTo(-4.0, -8.8);
      ctx.quadraticCurveTo(-2.5, -5.0, -5.2, -2.0);
      ctx.moveTo(-7.2, -7.8);
      ctx.lineTo(-4.5, -7.8);
      ctx.moveTo(-1.2, -4.6);
      ctx.quadraticCurveTo(4.2, -4.8, 8.2, -2.4);
      ctx.stroke();

      ctx.fillStyle = pal.shoeAccent;
      ctx.beginPath();
      ctx.moveTo(-8.4, -2.1);
      ctx.lineTo(18.2, -1.9);
      ctx.quadraticCurveTo(18.2, 1.5, 15.2, 1.6);
      ctx.lineTo(-8.2, 1.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5B6575';
      ctx.lineWidth = 0.92;
      ctx.beginPath();
      ctx.moveTo(-7.0, -0.2);
      ctx.lineTo(16.2, -0.2);
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.14;
      ctx.beginPath();
      ctx.moveTo(-8.4, -2.1);
      ctx.lineTo(18.2, -1.9);
      ctx.moveTo(9.8, -6.4);
      ctx.quadraticCurveTo(11.6, -4.6, 11.2, -2.0);
      ctx.stroke();

      // Three diagonal dark-charcoal lace bars + toe-cap bevel & warm sole bounce (portrait-strict)
      ctx.strokeStyle = '#586370';
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2.4, -8.1);
      ctx.lineTo(6.6, -7.1);
      ctx.moveTo(4.8, -6.2);
      ctx.lineTo(8.8, -5.3);
      ctx.moveTo(6.8, -4.4);
      ctx.lineTo(10.4, -3.7);
      ctx.stroke();
      ctx.strokeStyle = pal.warmBounce ?? '#F7DFC2';
      ctx.globalAlpha = pal.warmBounce ? 0.32 : 0.22;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-6.2, -1.3);
      ctx.lineTo(15.2, -1.2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineCap = 'butt';

      // Draped khaki hem shading + top cuff rim + crisp cuff outline
      ctx.fillStyle = pal.pantsShadow;
      ctx.beginPath();
      ctx.roundRect(-8.6, -13.4, 6.8, 5.2, 1.8);
      ctx.fill();
      ctx.strokeStyle = '#DFD096';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-1.4, -12.6);
      ctx.lineTo(5.6, -12.6);
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.30;
      ctx.beginPath();
      ctx.roundRect(-8.6, -13.4, 15.6, 5.2, 2.2);
      ctx.stroke();
    }

    ctx.restore();
  },

  drawShoeAnkleCuff(ctx, pal, isOutlinePass, pad, isNearSide) {
    // Khaki cargo trouser ankle hem overlapping top rim of Soy's raster sneaker collar
    const w = isNearSide ? 14.8 : 13.8;
    const x0 = isNearSide ? -7.8 : -7.4;
    const y0 = isNearSide ? -16.2 : -14.8;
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
      ctx.strokeStyle = pal.pantsHighlight ?? '#D4BE86';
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
    // Broad muscular pectorals with two-tone cel under-pec shadow, armpit folds & tucked oblique creases (soy.jpg)
    ctx.fillStyle = pal.shirtShadow;
    ctx.beginPath();
    ctx.moveTo(-1.5, -len * 0.78);
    ctx.lineTo(4.5, -len * 0.78);
    ctx.lineTo(3, -len * 0.45);
    ctx.lineTo(-0.5, -len * 0.45);
    ctx.closePath();
    ctx.fill();

    // Two-tone sculpted lower pectoral cel shadow band
    ctx.strokeStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12.5, -len * 0.54);
    ctx.quadraticCurveTo(0, -len * 0.39, 6.5, -len * 0.50);
    ctx.moveTo(6.5, -len * 0.50);
    ctx.quadraticCurveTo(15.5, -len * 0.39, 24, -len * 0.54);
    ctx.stroke();

    ctx.strokeStyle = pal.shirtShadow;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-12, -len * 0.57);
    ctx.quadraticCurveTo(0, -len * 0.42, 6.5, -len * 0.53);
    ctx.moveTo(6.5, -len * 0.53);
    ctx.quadraticCurveTo(15.5, -len * 0.42, 24, -len * 0.57);
    ctx.stroke();

    // Diagonal armpit-to-sternum tee tension folds & tucked oblique shading
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-wBot * 1.12, -len * 0.68);
    ctx.quadraticCurveTo(-5.5, -len * 0.58, 1.5, -len * 0.53);
    ctx.moveTo(-wBot + 4, -6);
    ctx.quadraticCurveTo(0, -2.5, wBot - 4, -5.8);
    ctx.moveTo(-wBot + 7, -11);
    ctx.quadraticCurveTo(-2, -8.5, 4, -10);
    ctx.moveTo(-wBot + 2.5, -18);
    ctx.quadraticCurveTo(-8.5, -16, -3.5, -15);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtHighlight;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(2.0, -14.2);
    ctx.quadraticCurveTo(9.2, -13.6, wBot - 3.0, -15.6);
    ctx.moveTo(-wBot + 6.5, -8.2);
    ctx.quadraticCurveTo(-1.0, -6.2, 6.2, -7.4);
    ctx.moveTo(11.5, -len * 0.68);
    ctx.quadraticCurveTo(19.5, -len * 0.62, 23.0, -len * 0.56);
    ctx.stroke();
    // Crisp hand-inked tucked waist-fold crease ticks directly above the belt
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.44;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-wBot + 5.5, -5.2);
    ctx.quadraticCurveTo(-2.5, -3.2, 3.8, -4.4);
    ctx.moveTo(-wBot + 8.5, -10.4);
    ctx.quadraticCurveTo(-3.2, -8.6, 1.8, -9.6);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Subtle warm bounce rim beneath lower pectoral shadow & waist hem
    ctx.strokeStyle = pal.warmBounce ?? '#FFEAD0';
    ctx.globalAlpha = pal.warmBounce ? 0.34 : 0.26;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-9.5, -len * 0.49);
    ctx.quadraticCurveTo(0, -len * 0.35, 5.5, -len * 0.45);
    ctx.moveTo(-wBot + 5.0, -3.5);
    ctx.quadraticCurveTo(0, -1.6, wBot - 5.0, -3.6);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';

    // Wide brown leather belt, stitched belt loops & brushed olive-pewter buckle (portrait_7a2923e8)
    ctx.fillStyle = pal.belt;
    ctx.fillRect(-wBot + 1, -2.5, wBot * 2 - 2, 9);
    ctx.strokeStyle = '#7C5A3E';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-wBot + 2.5, -1.2);
    ctx.lineTo(wBot - 2.5, -1.2);
    ctx.moveTo(-wBot + 2.5, 5.2);
    ctx.lineTo(wBot - 2.5, 5.2);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.42;
    ctx.strokeRect(-wBot + 1, -2.5, wBot * 2 - 2, 9);

    for (const lx of [-15.2, -10.4, 10.6]) {
      ctx.fillStyle = pal.pantsShadow;
      ctx.fillRect(lx, -2.8, 3.2, 9.5);
      ctx.strokeRect(lx, -2.8, 3.2, 9.5);
      ctx.strokeStyle = pal.pants;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(lx + 0.7, -1.8);
      ctx.lineTo(lx + 2.5, -1.8);
      ctx.moveTo(lx + 0.7, 5.7);
      ctx.lineTo(lx + 2.5, 5.7);
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.42;
    }

    // Brushed pewter buckle frame with signature emerald-sage diagonal sheen center (soy.jpg)
    ctx.fillStyle = '#94A296';
    ctx.beginPath();
    ctx.roundRect(-6.2, -3.8, 13.0, 11.4, 1.4);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-5.0, -2.8);
    ctx.lineTo(5.6, -2.8);
    ctx.lineTo(5.6, 6.2);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.roundRect(-6.2, -3.8, 13.0, 11.4, 1.4);
    ctx.stroke();
    ctx.fillStyle = '#5C9B68';
    ctx.fillRect(-3.8, -1.4, 8.2, 6.6);
    // Crisp dark sage & bright mint-sage diagonal brushed steel sheen
    ctx.fillStyle = '#477E52';
    ctx.beginPath();
    ctx.moveTo(-3.8, -1.4);
    ctx.lineTo(1.6, -1.4);
    ctx.lineTo(-1.0, 5.2);
    ctx.lineTo(-3.8, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#78BC82';
    ctx.beginPath();
    ctx.moveTo(-1.4, 5.2);
    ctx.lineTo(2.4, -1.4);
    ctx.lineTo(4.4, -1.4);
    ctx.lineTo(1.8, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#DDF3DF';
    ctx.lineWidth = 1.28;
    ctx.beginPath();
    ctx.moveTo(-2.2, 4.0);
    ctx.lineTo(2.6, -0.4);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.12;
    ctx.strokeRect(-3.8, -1.4, 8.2, 6.6);
    // Belt buckle prong pin anchored to left frame bar
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-5.2, 1.9);
    ctx.lineTo(-1.0, 1.9);
    ctx.stroke();

    // Sculpted muscular collarbone V-shadow wedge & trapezius lines inside ribbed crew-neck collar
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.moveTo(-7.2, -len - 2.6);
    ctx.quadraticCurveTo(0.8, -len + 5.2, 8.2, -len - 2.6);
    ctx.quadraticCurveTo(0.8, -len + 2.4, -7.2, -len - 2.6);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6.5, -len - 2.5);
    ctx.lineTo(0.8, -len + 2.8);
    ctx.lineTo(7.5, -len - 2.5);
    // Subtle sternocleidomastoid tension lines
    ctx.moveTo(-3.2, -len - 2.6);
    ctx.lineTo(0.3, -len + 1.4);
    ctx.moveTo(4.2, -len - 2.4);
    ctx.lineTo(1.5, -len + 1.4);
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Ribbed double-ringed white crew-neck collar band + subtle twin-needle stitch rim
    ctx.strokeStyle = pal.shirt;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(2, -len + 0.5, 11.5, 0.14, Math.PI - 0.14);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.arc(2, -len + 0.5, 10.0, 0.14, Math.PI - 0.14);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtShadow;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(2, -len + 0.5, 13.0, 0.18, Math.PI - 0.18);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtHighlight;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(2, -len + 0.4, 11.4, 0.35, Math.PI - 0.55);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.globalAlpha = 0.52;
    ctx.setLineDash([1.6, 2.0]);
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(2, -len + 0.6, 13.9, 0.28, Math.PI - 0.28);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  },

  traceHeadBase(ctx, r, pad) {
    // Tall chiseled oval head with flat temple plane and strong square jaw (portrait_7a2923e8)
    const rx = r * 0.86 + pad;
    const ry = r * 1.08 + pad;
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 0.92, -ry, rx * 1.02, -ry * 0.16, rx * 0.98, ry * 0.42);
    ctx.bezierCurveTo(rx * 0.92, ry * 0.9, rx * 0.46, ry * 1.04, rx * 0.06, ry * 1.02);
    ctx.bezierCurveTo(-rx * 0.54, ry * 1.02, -rx * 0.98, ry * 0.72, -rx * 0.98, 0);
    ctx.bezierCurveTo(-rx * 0.98, -ry * 0.72, -rx * 0.65, -ry, 0, -ry);
    ctx.closePath();
  },

  drawHeadOutline(ctx, pad) {
    // Swept-back pompadour outer silhouette (sleeker crown sweep, squared forehead crest — portrait_7a2923e8)
    ctx.beginPath();
    ctx.moveTo(-14.2 - pad, -4.2);
    ctx.quadraticCurveTo(-16.2 - pad, -23.4 - pad, -2.2, -33.4 - pad);
    ctx.quadraticCurveTo(9.2, -36.8 - pad, 14.8 + pad, -23.0);
    ctx.quadraticCurveTo(16.6 + pad, -15.4, 12.2 + pad, -9.8);
    ctx.closePath();
    ctx.fill();
  },

  drawJawAndFaceShading(ctx, pal) {
    // Sculpted temple & jaw cel shadow + warm cheek & zygomatic arch highlight (portrait_7a2923e8)
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.moveTo(-15.0, -8.5);
    ctx.quadraticCurveTo(-7.2, -7.8, -4.5, 2.2);
    ctx.lineTo(-9.5, 11.5);
    ctx.quadraticCurveTo(-15.5, 5.0, -15.0, -8.5);
    ctx.closePath();
    ctx.fill();

    // Subtle brow-ridge shadow under near eyebrow & warm front temple/cheekbone cel light planes
    ctx.fillStyle = pal.skinHighlight;
    ctx.beginPath();
    ctx.ellipse(0.4, -7.8, 5.3, 2.25, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-1.2, 2.0, 4.0, 2.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.skinHighlight;
    ctx.globalAlpha = 0.88;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10.8, 1.5);
    ctx.quadraticCurveTo(13.2, 4.4, 12.6, 7.0);
    ctx.moveTo(-10.8, -11.8);
    ctx.quadraticCurveTo(-5.2, -13.0, 2.4, -11.4);
    ctx.stroke();
    // Subtle cheek-hollow cel contour below cheekbone
    ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-5.6, 3.0);
    ctx.quadraticCurveTo(-2.4, 5.6, 0.6, 5.8);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
  },

  drawHairAndBeard(ctx, pal) {
    // Three-stage tapered brown skin-fade undercut behind ear (portrait_7a2923e8)
    ctx.fillStyle = '#AC7D56';
    ctx.beginPath();
    ctx.moveTo(-15.5, -6.5);
    ctx.quadraticCurveTo(-11.8, -11.5, -5.0, -10.5);
    ctx.lineTo(-6.8, 3.2);
    ctx.lineTo(-14.8, 2.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#6C4A33';
    ctx.beginPath();
    ctx.moveTo(-15.6, -7.8);
    ctx.quadraticCurveTo(-11.8, -13.2, -5.0, -11.2);
    ctx.lineTo(-6.8, 1.2);
    ctx.lineTo(-14.8, 0.4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.hairUndercut || '#36271D';
    ctx.beginPath();
    ctx.moveTo(-15.4, -8.5);
    ctx.quadraticCurveTo(-12.0, -13.5, -5.2, -11.5);
    ctx.lineTo(-6.8, -2.5);
    ctx.lineTo(-14.6, -2.8);
    ctx.closePath();
    ctx.fill();

    // Swept-back pompadour with crisp squared temple hairline & sculpted forehead wave crest
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-13.6, -3.6);
    ctx.quadraticCurveTo(-15.4, -22.6, -2.0, -32.4);
    ctx.quadraticCurveTo(9.0, -36.0, 14.4, -22.8);
    ctx.quadraticCurveTo(15.6, -15.4, 11.8, -10.4);
    ctx.quadraticCurveTo(6.6, -14.8, 1.8, -12.4);
    ctx.lineTo(-5.6, -11.6);
    ctx.lineTo(-9.4, -6.4);
    ctx.closePath();
    ctx.fill();

    // Deep underside pompadour cel shadow
    ctx.fillStyle = pal.hairShadow;
    ctx.beginPath();
    ctx.moveTo(-13.2, -4.8);
    ctx.quadraticCurveTo(-8.2, -15.8, 0.4, -14.6);
    ctx.quadraticCurveTo(7.4, -18.0, 13.6, -13.0);
    ctx.quadraticCurveTo(6.8, -16.0, 1.8, -12.4);
    ctx.lineTo(-5.6, -11.6);
    ctx.lineTo(-9.4, -6.4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.68;
    ctx.beginPath();
    ctx.moveTo(-13.6, -3.6);
    ctx.quadraticCurveTo(-15.4, -22.6, -2.0, -32.4);
    ctx.quadraticCurveTo(9.0, -36.0, 14.4, -22.8);
    ctx.quadraticCurveTo(15.6, -15.4, 11.8, -10.4);
    ctx.quadraticCurveTo(6.6, -14.8, 1.8, -12.4);
    ctx.lineTo(-5.6, -11.6);
    ctx.lineTo(-9.4, -6.4);
    ctx.closePath();
    ctx.stroke();

    // Layered comb-back hair wave ridges + sleek sheen matching portrait_7a2923e8
    ctx.strokeStyle = pal.hairShadow;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.72;
    ctx.beginPath();
    ctx.moveTo(11.4, -23.8);
    ctx.quadraticCurveTo(1.8, -28.6, -10.0, -20.0);
    ctx.moveTo(11.8, -17.4);
    ctx.quadraticCurveTo(3.2, -21.2, -6.2, -14.6);
    ctx.moveTo(9.2, -29.0);
    ctx.quadraticCurveTo(0.8, -32.0, -7.2, -25.8);
    ctx.stroke();

    ctx.strokeStyle = pal.hairHighlight;
    ctx.lineWidth = 2.25;
    ctx.beginPath();
    ctx.moveTo(10.2, -27.2);
    ctx.quadraticCurveTo(1.2, -31.8, -8.2, -23.4);
    ctx.moveTo(11.6, -20.8);
    ctx.quadraticCurveTo(3.6, -24.8, -4.6, -18.0);
    ctx.stroke();
    ctx.strokeStyle = '#927056';
    ctx.lineWidth = 1.54;
    ctx.beginPath();
    ctx.moveTo(7.6, -30.6);
    ctx.quadraticCurveTo(1.4, -33.6, -4.8, -29.0);
    ctx.moveTo(9.4, -23.2);
    ctx.quadraticCurveTo(2.8, -26.2, -3.2, -21.8);
    ctx.stroke();
    ctx.strokeStyle = '#C4A286';
    ctx.lineWidth = 1.24;
    ctx.beginPath();
    ctx.moveTo(4.6, -32.8);
    ctx.quadraticCurveTo(-0.4, -34.0, -4.6, -30.8);
    ctx.stroke();
    ctx.strokeStyle = '#E6C6A8';
    ctx.globalAlpha = 0.88;
    ctx.lineWidth = 1.24;
    ctx.beginPath();
    ctx.moveTo(5.8, -32.0);
    ctx.quadraticCurveTo(1.2, -34.4, -3.4, -32.0);
    ctx.stroke();
    ctx.strokeStyle = pal.warmBounce ?? '#D49E72';
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 1.08;
    ctx.beginPath();
    ctx.moveTo(-11.8, -7.2);
    ctx.quadraticCurveTo(-7.2, -13.4, 1.4, -13.4);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Crisp dark temple corner hairline only (let the vertical skin-fade blend smoothly)
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-9.6, -6.6);
    ctx.lineTo(-5.6, -11.4);
    ctx.lineTo(1.4, -12.1);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';

    // Full squared dark beard with curved concave cheek line, thick arched mustache & soul patch (portrait_7a2923e8)
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-11.2, -1.0);
    ctx.lineTo(-8.8, 2.8);
    ctx.quadraticCurveTo(-10.2, 18.4, 5.2, 19.8);
    ctx.quadraticCurveTo(14.5, 17.5, 13.5, 7.4);
    ctx.lineTo(11.4, 7.6);
    ctx.quadraticCurveTo(7.6, 5.0, 2.5, 6.8);
    ctx.lineTo(1.8, 12.2);
    ctx.quadraticCurveTo(6.7, 14.3, 11.3, 11.4);
    ctx.lineTo(11.4, 7.6);
    ctx.lineTo(10.0, 5.6);
    ctx.quadraticCurveTo(6.2, 3.5, 2.2, 5.8);
    ctx.quadraticCurveTo(-3.0, 4.0, -8.8, 2.8);
    ctx.closePath();
    ctx.fill();

    // Crisp beard jaw shadow aligned inside the outer beard contour + warm under-chin bounce sheen
    ctx.fillStyle = pal.hairShadow;
    ctx.beginPath();
    ctx.moveTo(-8.8, 2.8);
    ctx.quadraticCurveTo(-10.0, 18.2, 4.8, 19.4);
    ctx.quadraticCurveTo(-3.0, 16.2, -5.8, 3.6);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.warmBounce ?? '#5E4636';
    ctx.globalAlpha = pal.warmBounce ? 0.48 : 1;
    ctx.lineWidth = 1.56;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1.2, 17.4);
    ctx.quadraticCurveTo(6.4, 18.8, 11.6, 15.2);
    ctx.moveTo(-6.2, 7.6);
    ctx.quadraticCurveTo(-5.0, 11.8, -1.6, 14.8);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';

    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.46;
    ctx.beginPath();
    ctx.moveTo(-8.8, 2.8);
    ctx.quadraticCurveTo(-10.2, 18.4, 5.2, 19.8);
    ctx.quadraticCurveTo(14.5, 17.5, 13.5, 7.4);
    ctx.lineTo(11.4, 7.6);
    ctx.quadraticCurveTo(7.6, 5.2, 2.5, 7.0);
    ctx.lineTo(1.8, 12.2);
    ctx.quadraticCurveTo(6.7, 14.3, 11.3, 11.4);
    ctx.lineTo(11.4, 7.6);
    ctx.lineTo(10.0, 5.8);
    ctx.quadraticCurveTo(6.2, 3.7, 2.2, 6.0);
    ctx.quadraticCurveTo(-3.0, 4.2, -8.8, 2.8);
    ctx.closePath();
    ctx.stroke();

    // Framed skin pocket under arched mustache + warm sculpted lower lip + bold rectangular soul-patch (portrait_7a2923e8)
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(7.0, 9.0, 4.35, 2.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D58C5E';
    ctx.beginPath();
    ctx.ellipse(7.0, 9.75, 2.55, 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.skinHighlight;
    ctx.globalAlpha = 0.74;
    ctx.lineWidth = 0.88;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5.6, 9.65);
    ctx.quadraticCurveTo(7.0, 10.05, 8.4, 9.55);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';

    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(5.6, 10.5);
    ctx.lineTo(8.4, 10.5);
    ctx.lineTo(8.6, 13.6);
    ctx.lineTo(5.4, 13.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  },

  drawAfterBrows(ctx, _nearX, _farX, eyeY, pal, expression) {
    if (expression === 'fierce' || expression === 'shout') {
      ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
      ctx.lineWidth = 1.82;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(7.8, eyeY - 4.6);
      ctx.lineTo(8.4, eyeY - 1.3);
      ctx.stroke();
      ctx.strokeStyle = pal.skinHighlight;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(9.4, eyeY - 3.6);
      ctx.lineTo(10.0, eyeY - 1.2);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
  },

  drawNose(ctx) {
    // Chiseled nose bridge with subtle nostril flare (portrait_7a2923e8)
    ctx.moveTo(8.5, -1.4);
    ctx.lineTo(11.4, 3.2);
    ctx.lineTo(8.0, 4.3);
    ctx.moveTo(6.2, 3.5);
    ctx.quadraticCurveTo(6.9, 4.2, 7.6, 3.9);
  },

  drawCalmOrFierceMouth(ctx) {
    ctx.lineCap = 'round';
    ctx.moveTo(4.6, 8.9);
    ctx.quadraticCurveTo(7.1, 8.0, 9.7, 9.1);
    ctx.stroke();
    ctx.lineCap = 'butt';
  },

  drawBackLegDetails(ctx, { bHip, backLeg, pal }) {
    // Peeking outer cargo pocket with rounded overhanging flap along far thigh (portrait_7a2923e8 / soy.jpg)
    const backMidX = (bHip.x + backLeg.mid.x) * 0.5 + 7.2;
    const backMidY = (bHip.y + backLeg.mid.y) * 0.5;
    const backThighAng = Math.atan2(backLeg.mid.y - bHip.y, backLeg.mid.x - bHip.x) - Math.PI / 2;
    ctx.save();
    ctx.translate(backMidX, backMidY);
    ctx.rotate(backThighAng);
    ctx.fillStyle = pal.pantsShadow;
    ctx.beginPath();
    ctx.roundRect(-3.4, -7, 7.8, 13, 1.6);
    ctx.fill();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.fillStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
    ctx.beginPath();
    ctx.roundRect(-3.7, -7.4, 8.4, 4.0, 1.4);
    ctx.fill();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.restore();
  },

  drawFrontLegDetails(ctx, { fHip, frontLeg, pal }) {
    // Angled front hip slash pocket & subtle trouser fly seam (portrait_7a2923e8)
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(fHip.x - 9, fHip.y + 4);
    ctx.quadraticCurveTo(fHip.x - 3.5, fHip.y + 10.5, fHip.x + 2, fHip.y + 12.5);
    ctx.moveTo(fHip.x + 7.5, fHip.y + 1.5);
    ctx.quadraticCurveTo(fHip.x + 8.5, fHip.y + 9.5, fHip.x + 5.8, fHip.y + 13.5);
    ctx.stroke();

    // Khaki front thigh highlight & natural knee cloth drape
    ctx.strokeStyle = '#E6D69E';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(fHip.x + 2, fHip.y + 10);
    ctx.quadraticCurveTo(frontLeg.mid.x + 2, (fHip.y + frontLeg.mid.y) * 0.5, frontLeg.mid.x + 4, frontLeg.mid.y - 6);
    ctx.moveTo(frontLeg.mid.x - 4.0, frontLeg.mid.y - 4.8);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1.5, frontLeg.mid.y - 2.2, frontLeg.mid.x + 6.2, frontLeg.mid.y + 0.4);
    ctx.stroke();

    // Deep inner-thigh tension crease
    ctx.strokeStyle = pal.pantsShadow;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(fHip.x - 2, fHip.y + 12);
    ctx.quadraticCurveTo(frontLeg.mid.x - 1, (fHip.y + frontLeg.mid.y) * 0.5 + 2, frontLeg.mid.x - 3, frontLeg.mid.y - 4);
    ctx.stroke();

    // Bold hand-inked comic knee-bend & lower-shin cargo drape creases (soy.jpg)
    ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
    ctx.lineWidth = 2.15;
    ctx.beginPath();
    ctx.moveTo(frontLeg.mid.x - 5.5, frontLeg.mid.y - 1.6);
    ctx.quadraticCurveTo(frontLeg.mid.x + 2, frontLeg.mid.y + 1.1, frontLeg.mid.x + 7.5, frontLeg.mid.y + 4.1);
    ctx.stroke();
    ctx.strokeStyle = pal.pantsShadow;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(frontLeg.mid.x - 5.5, frontLeg.mid.y - 2.6);
    ctx.quadraticCurveTo(frontLeg.mid.x + 2, frontLeg.mid.y + 0.2, frontLeg.mid.x + 7.5, frontLeg.mid.y + 3.2);
    ctx.moveTo(frontLeg.mid.x - 3.5, frontLeg.mid.y + 3.6);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1.5, frontLeg.mid.y + 5.6, frontLeg.mid.x + 5.8, frontLeg.mid.y + 7.5);
    ctx.stroke();

    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.68;
    ctx.lineWidth = 1.24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(frontLeg.mid.x - 4.8, frontLeg.mid.y - 1.2);
    ctx.quadraticCurveTo(frontLeg.mid.x + 1.4, frontLeg.mid.y + 1.4, frontLeg.mid.x + 6.4, frontLeg.mid.y + 3.8);
    // Lower cargo cuff drape crease above ankle hem
    ctx.moveTo(frontLeg.end.x - 5.2, frontLeg.end.y - 15.5);
    ctx.quadraticCurveTo(frontLeg.end.x + 0.5, frontLeg.end.y - 13.2, frontLeg.end.x + 4.8, frontLeg.end.y - 15.8);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;

    // Integrated 3D beveled khaki side cargo pocket seated proud on outer thigh edge
    const midX = (fHip.x + frontLeg.mid.x) * 0.5 - 5.2;
    const midY = (fHip.y + frontLeg.mid.y) * 0.5;
    const thighAng = Math.atan2(frontLeg.mid.y - fHip.y, frontLeg.mid.x - fHip.x) - Math.PI / 2;
    ctx.save();
    ctx.translate(midX, midY);
    ctx.rotate(thighAng);
    // Subtle dark bellows underside edge offset cleanly behind enlarged pocket body
    ctx.fillStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
    ctx.beginPath();
    ctx.roundRect(-7.0, -9.0, 16.6, 18.8, 2.0);
    ctx.fill();
    // Main pocket body
    ctx.fillStyle = pal.pants;
    ctx.beginPath();
    ctx.roundRect(-8.2, -10.4, 16.4, 18.6, 1.8);
    ctx.fill();
    // Vertical cargo pocket pleat seam + sunlit pleat ridge & hard underside flap cast shadow
    ctx.strokeStyle = pal.pantsShadow;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(0, -5.6);
    ctx.lineTo(0, 7.6);
    ctx.stroke();
    ctx.strokeStyle = '#DFD19B';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(1.5, -4.6);
    ctx.lineTo(1.5, 6.6);
    ctx.stroke();
    ctx.fillStyle = pal.pantsShadow;
    ctx.fillRect(-8.0, -5.8, 16.0, 1.5);
    // Overhanging pocket flap aligned 1:1 with outer flap ink, twin-needle stitch & snap rivet
    ctx.fillStyle = pal.pantsShadow;
    ctx.beginPath();
    ctx.roundRect(-8.6, -11.2, 17.2, 5.4, 1.5);
    ctx.fill();
    ctx.fillStyle = '#EAE0AC';
    ctx.fillRect(-7.2, -10.5, 14.4, 1.4);
    ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-7.2, -6.8);
    ctx.lineTo(7.2, -6.8);
    ctx.moveTo(-6.8, 6.8);
    ctx.lineTo(6.8, 6.8);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.32;
    ctx.beginPath();
    ctx.roundRect(-8.2, -10.4, 16.4, 18.6, 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-8.6, -11.2, 17.2, 5.4, 1.5);
    ctx.stroke();
    // Subtle stitched tack bar matching portrait_7a2923e8's clean khaki pocket flap
    ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-1.4, -7.6);
    ctx.lineTo(1.4, -7.6);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.restore();
  },

  drawFrontSleeveDetails(ctx, { fShoulder, elbow, sleeveEnd, sleeveMidR, pal }) {
    // Curved tee-sleeve cuff seam, muscular deltoid cap & two-tone bicep/brachioradialis separation creases
    const armAng = Math.atan2(elbow.y - fShoulder.y, elbow.x - fShoulder.x);
    const cuffR = sleeveMidR * 1.14;
    ctx.save();
    ctx.translate(sleeveEnd.x, sleeveEnd.y);
    ctx.rotate(armAng);
    ctx.strokeStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-2.5, -cuffR + 2);
    ctx.lineTo(-2.5, cuffR - 2);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtHighlight;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-4.2, -cuffR + 3.2);
    ctx.lineTo(-4.2, 0);
    ctx.stroke();
    ctx.strokeStyle = pal.shirtDeepShadow ?? pal.shirtShadow;
    ctx.globalAlpha = 0.46;
    ctx.setLineDash([1.6, 1.8]);
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-4.8, -cuffR + 3.6);
    ctx.lineTo(-4.8, cuffR - 3.6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = pal.skinHighlight;
    ctx.globalAlpha = 0.80;
    ctx.lineWidth = 2.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4.0, -sleeveMidR * 0.56);
    ctx.quadraticCurveTo(9.0, -sleeveMidR * 0.42, 13.8, -sleeveMidR * 0.25);
    ctx.moveTo(1.8, -sleeveMidR * 0.72);
    ctx.quadraticCurveTo(7.2, -sleeveMidR * 0.66, 12.2, -sleeveMidR * 0.46);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.lineWidth = 2.15;
    ctx.beginPath();
    ctx.moveTo(3.5, -sleeveMidR * 0.36);
    ctx.quadraticCurveTo(9, 1.5, 14.4, 0.2);
    ctx.moveTo(6.5, sleeveMidR * 0.24);
    ctx.quadraticCurveTo(11.5, sleeveMidR * 0.44, 16.0, sleeveMidR * 0.28);
    ctx.stroke();
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.68;
    ctx.lineWidth = 1.24;
    ctx.beginPath();
    ctx.moveTo(4.2, -sleeveMidR * 0.28);
    ctx.quadraticCurveTo(9.2, 1.6, 13.8, 0.4);
    ctx.moveTo(7.0, sleeveMidR * 0.26);
    ctx.quadraticCurveTo(11.6, sleeveMidR * 0.44, 15.6, sleeveMidR * 0.30);
    ctx.stroke();
    ctx.strokeStyle = pal.warmBounce ?? pal.skinHighlight;
    ctx.globalAlpha = 0.40;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(4.6, sleeveMidR * 0.48);
    ctx.quadraticCurveTo(9.8, sleeveMidR * 0.58, 14.8, sleeveMidR * 0.44);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
    ctx.restore();
  },
};
