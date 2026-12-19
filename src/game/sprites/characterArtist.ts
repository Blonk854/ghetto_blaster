import { AnimationId, CharacterId } from '../types';
import {
  drawDefaultNose,
  drawJointCrease,
  drawNeck,
  drawSingleEye,
  drawSmear,
  drawTaperedSegment,
  drawWristAnkleAnchor,
} from './artistPrimitives';
import {
  CharacterPalette,
  CharacterPose,
  CharacterSpriteProfile,
  Expression,
  MotionPhaseContext,
  Pt,
  lerp,
  solveTwoBone,
} from './artistTypes';
import { drawDamianFrame } from './damianSheets';
import { drawDylanFrame } from './dylanSheets';
import { drawLorenaFrame } from './lorenaSheets';
import { drawSoyPunchFrame } from './soyPunchSheets';
import { buildPose } from './poseBuilder';
import { bodyPartRegistry } from './bodyPartRegistry';
import { headSheetRegistry } from './headSheetRegistry';
import { CHARACTER_PROFILES } from './profiles';
import {
  animationFor,
  SPRITE_ANIMATIONS,
  SPRITE_BAKE_SCALE,
  SPRITE_FOOT_X,
  SPRITE_FOOT_Y,
  SPRITE_FRAME_H,
  SPRITE_FRAME_W,
} from './spriteMetadata';

function drawFootShoe(
  ctx: CanvasRenderingContext2D,
  profile: CharacterSpriteProfile,
  ankle: Pt,
  pal: CharacterPalette,
  isOutlinePass: boolean,
  extraPad: number,
  isNearSide: boolean,
  footTilt = 0,
  shoeScaleX = 1
) {
  const pad = isOutlinePass ? extraPad : 0;
  ctx.save();
  ctx.translate(ankle.x, ankle.y);
  if (footTilt !== 0) {
    ctx.rotate(footTilt);
  }
  if (shoeScaleX !== 1) ctx.scale(shoeScaleX, 1);
  if (bodyPartRegistry.drawRasterShoe(ctx, profile.id, isNearSide, isOutlinePass, pad)) {
    if (!bodyPartRegistry.hasLimb(profile.id, 'shin')) {
      profile.drawShoeAnkleCuff?.(ctx, pal, isOutlinePass, pad, isNearSide);
    }
    ctx.restore();
    return;
  }
  profile.drawFootShoe(ctx, pal, isOutlinePass, pad, isNearSide);
  ctx.restore();
}

function drawHand(
  ctx: CanvasRenderingContext2D,
  profile: CharacterSpriteProfile,
  hand: Pt,
  pal: CharacterPalette,
  open: boolean,
  isOutlinePass: boolean,
  extraPad: number,
  wristAngle = 0,
  isNearSide = false,
  worldAlignedOverride?: boolean
) {
  const pad = isOutlinePass ? extraPad : 0;
  const r = profile.handRadius + pad;

  ctx.save();
  ctx.translate(hand.x, hand.y);

  if (bodyPartRegistry.hasHand(profile.id, open, isNearSide)) {
    ctx.save();
    const useWorldAligned = worldAlignedOverride ?? !!profile.openHandWorldAligned;
    const effAngle =
      open && useWorldAligned && profile.id === 'soy'
        ? (profile.openHandAngleOffset ?? -0.20)
        : wristAngle;
    ctx.rotate(effAngle);
    const usesDedicatedFarHand =
      !isNearSide && bodyPartRegistry.hasDedicatedFarHand(profile.id, open);
    const mirrorFarHangingOpen =
      !usesDedicatedFarHand && profile.id !== 'lorena' && open && !isNearSide && wristAngle > 0.65;
    bodyPartRegistry.drawRasterHand(
      ctx,
      profile.id,
      open,
      isOutlinePass,
      pad,
      mirrorFarHangingOpen,
      isNearSide
    );
    if (profile.drawHandCuff) {
      profile.drawHandCuff(ctx, pal, isOutlinePass, pad);
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  if (profile.drawHandCuff) {
    ctx.save();
    ctx.rotate(wristAngle);
    profile.drawHandCuff(ctx, pal, isOutlinePass, pad);
    ctx.restore();
  }

  ctx.fillStyle = isOutlinePass ? pal.outline : pal.skin;
  if (open) {
    ctx.save();
    const useWorldAligned = worldAlignedOverride ?? !!profile.openHandWorldAligned;
    if (!useWorldAligned) {
      ctx.rotate(wristAngle * 0.45 + (profile.openHandAngleOffset ?? 0));
    } else if (profile.openHandAngleOffset) {
      ctx.rotate(profile.openHandAngleOffset);
    }
    ctx.beginPath();
    if (profile.drawOpenHandPath) {
      profile.drawOpenHandPath(ctx, r, pad);
    } else {
      ctx.ellipse(2, -1, r * 1.18, r * 0.88, -0.3, 0, Math.PI * 2);
    }
    ctx.fill();

    if (!isOutlinePass) {
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.45;
      ctx.stroke();

      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.2;
      if (profile.drawOpenHandDetails) {
        profile.drawOpenHandDetails(ctx, pal);
      } else {
        // Default open hand details: thenar highlight, palm-heel shadow, warm bounce & crisp 4-finger creases
        ctx.fillStyle = pal.skinHighlight;
        ctx.beginPath();
        ctx.ellipse(-1.2, -3.4, r * 0.48, r * 0.28, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.skinShadow;
        ctx.beginPath();
        ctx.ellipse(-1.5, 2.0, r * 0.65, r * 0.42, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.warmBounce ?? pal.skinHighlight;
        ctx.globalAlpha = pal.warmBounce ? 0.42 : 0.34;
        ctx.lineWidth = 1.05;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-0.4, 4.6);
        ctx.quadraticCurveTo(2.4, 5.2, 5.8, 4.4);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.24;
        ctx.beginPath();
        ctx.moveTo(3, -4.5);
        ctx.lineTo(8.5, -4.5);
        ctx.moveTo(3.5, -1.5);
        ctx.lineTo(9.2, -1.5);
        ctx.moveTo(3.5, 1.5);
        ctx.lineTo(8.8, 1.5);
        ctx.moveTo(2.5, 4.5);
        ctx.lineTo(7.5, 4.5);
        ctx.moveTo(-3.2, -0.4);
        ctx.quadraticCurveTo(-1.0, 1.4, -0.6, 3.6);
        ctx.stroke();
        ctx.lineCap = 'butt';
      }
    }
    ctx.restore();
  } else if (isNearSide) {
    // Camera-near closed fist: sculpted 4-knuckle crests, back-of-hand highlight & wrapped lower thumb ridge
    ctx.save();
    ctx.rotate(wristAngle * 0.58);

    const traceNearFist = () => {
      ctx.beginPath();
      ctx.moveTo(-r * 0.88, -r * 0.54);
      ctx.quadraticCurveTo(-r * 0.22, -r * 1.04, r * 0.44, -r * 0.94);
      // 4 subtle scalloped proximal phalanx crests down front fist edge
      ctx.quadraticCurveTo(r * 0.96, -r * 0.80, r * 1.12, -r * 0.40);
      ctx.quadraticCurveTo(r * 1.24, -r * 0.14, r * 1.18, r * 0.10);
      ctx.quadraticCurveTo(r * 1.24, r * 0.36, r * 1.06, r * 0.58);
      ctx.quadraticCurveTo(r * 0.98, r * 0.78, r * 0.80, r * 0.86);
      ctx.quadraticCurveTo(r * 0.12, r * 1.06, -r * 0.68, r * 0.84);
      ctx.quadraticCurveTo(-r * 1.1, r * 0.28, -r * 0.88, -r * 0.54);
      ctx.closePath();
    };
    traceNearFist();
    ctx.fill();

    if (!isOutlinePass) {
      // Two-tone lower palm & curled knuckle-front cel shadow
      ctx.fillStyle = pal.skinShadow;
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, r * 0.16);
      ctx.quadraticCurveTo(r * 0.12, r * 0.16, r * 0.82, -r * 0.16);
      ctx.quadraticCurveTo(r * 1.18, r * 0.28, r * 0.8, r * 0.8);
      ctx.quadraticCurveTo(r * 0.1, r * 1.02, -r * 0.66, r * 0.8);
      ctx.closePath();
      ctx.fill();

      if (pal.skinDeepShadow) {
        ctx.fillStyle = pal.skinDeepShadow;
        ctx.beginPath();
        ctx.moveTo(-r * 0.62, r * 0.56);
        ctx.quadraticCurveTo(r * 0.18, r * 0.62, r * 0.92, r * 0.34);
        ctx.quadraticCurveTo(r * 0.95, r * 0.64, r * 0.78, r * 0.80);
        ctx.quadraticCurveTo(r * 0.1, r * 1.00, -r * 0.64, r * 0.78);
        ctx.closePath();
        ctx.fill();
      }

      // Broad sunlit back-of-hand & knuckle crest cel highlight planes
      ctx.fillStyle = pal.skinHighlight;
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, -r * 0.52);
      ctx.quadraticCurveTo(r * 0.08, -r * 0.94, r * 0.54, -r * 0.74);
      ctx.quadraticCurveTo(r * 0.34, -r * 0.26, -r * 0.38, -r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-r * 0.08, r * 0.42, r * 0.24, r * 0.11, -0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.68;
      traceNearFist();
      ctx.stroke();

      // Forward-facing curled finger ridges along front edge + tucked thumb bottom wrap
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.42;
      ctx.beginPath();
      ctx.moveTo(r * 0.36, -r * 0.66);
      ctx.quadraticCurveTo(r * 0.78, -r * 0.46, r * 1.10, -r * 0.38);
      ctx.moveTo(r * 0.48, -r * 0.16);
      ctx.quadraticCurveTo(r * 0.86, -r * 0.03, r * 1.15, 0.08);
      ctx.moveTo(r * 0.44, r * 0.28);
      ctx.quadraticCurveTo(r * 0.78, r * 0.38, r * 1.02, r * 0.48);
      // Lower tucked thumb contour + crisp thumb pad rim + wrist crease tick
      ctx.lineWidth = 1.56;
      ctx.moveTo(-r * 0.52, r * 0.50);
      ctx.quadraticCurveTo(r * 0.06, r * 0.24, r * 0.48, r * 0.50);
      ctx.lineWidth = 1.14;
      ctx.moveTo(-r * 0.66, -r * 0.14);
      ctx.quadraticCurveTo(-r * 0.50, r * 0.08, -r * 0.60, r * 0.34);
      ctx.moveTo(-r * 0.26, -r * 0.50);
      ctx.quadraticCurveTo(r * 0.06, -r * 0.48, r * 0.30, -r * 0.40);
      ctx.stroke();

      // Sunlit back-of-hand & curled knuckle specular rim + individual proximal knuckle glints
      ctx.strokeStyle = pal.skinHighlight;
      ctx.globalAlpha = 0.88;
      ctx.lineWidth = 1.22;
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.74);
      ctx.quadraticCurveTo(r * 0.06, -r * 0.94, r * 0.54, -r * 0.72);
      ctx.moveTo(r * 0.54, -r * 0.50);
      ctx.quadraticCurveTo(r * 0.88, -r * 0.38, r * 0.96, -r * 0.22);
      ctx.stroke();
      ctx.fillStyle = pal.skinHighlight;
      ctx.globalAlpha = 0.65;
      for (const [kx, ky] of [[r * 0.56, -r * 0.68], [r * 0.76, -r * 0.30], [r * 0.78, r * 0.14]]) {
        ctx.beginPath();
        ctx.arc(kx, ky, r * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = pal.warmBounce ?? pal.skinHighlight;
      ctx.globalAlpha = pal.warmBounce ? 0.42 : 0.36;
      ctx.lineWidth = 1.12;
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, r * 0.78);
      ctx.quadraticCurveTo(r * 0.14, r * 0.92, r * 0.66, r * 0.70);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineCap = 'butt';
    }

    ctx.restore();
  } else {
    // Camera-far lead fist: inward-facing curled fingers, scalloped knuckle peaks & wrapped tucked thumb
    ctx.save();
    ctx.rotate(wristAngle * 0.65);

    const traceFarFist = () => {
      ctx.beginPath();
      ctx.moveTo(-r * 0.86, -r * 0.52);
      ctx.quadraticCurveTo(-r * 0.48, -r * 0.98, -r * 0.12, -r * 1.06);
      ctx.quadraticCurveTo(r * 0.28, -r * 1.12, r * 0.56, -r * 0.94);
      ctx.quadraticCurveTo(r * 0.92, -r * 0.72, r * 1.12, -r * 0.34);
      ctx.quadraticCurveTo(r * 1.24, -r * 0.02, r * 1.14, r * 0.26);
      ctx.quadraticCurveTo(r * 1.12, r * 0.56, r * 0.88, r * 0.72);
      ctx.quadraticCurveTo(r * 0.16, r * 1.02, -r * 0.68, r * 0.82);
      ctx.quadraticCurveTo(-r * 1.12, r * 0.24, -r * 0.86, -r * 0.52);
      ctx.closePath();
    };
    traceFarFist();
    ctx.fill();

    if (!isOutlinePass) {
      // Two-tone lower palm & curled-finger cel shadow
      ctx.fillStyle = pal.skinShadow;
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, r * 0.2);
      ctx.quadraticCurveTo(0, r * 0.05, r * 0.72, -r * 0.18);
      ctx.quadraticCurveTo(r * 1.1, r * 0.25, r * 0.82, r * 0.68);
      ctx.quadraticCurveTo(r * 0.14, r * 0.98, -r * 0.64, r * 0.78);
      ctx.closePath();
      ctx.fill();

      if (pal.skinDeepShadow) {
        ctx.fillStyle = pal.skinDeepShadow;
        ctx.beginPath();
        ctx.moveTo(-r * 0.45, r * 0.48);
        ctx.quadraticCurveTo(r * 0.15, r * 0.50, r * 0.86, r * 0.28);
        ctx.quadraticCurveTo(r * 0.92, r * 0.56, r * 0.76, r * 0.70);
        ctx.quadraticCurveTo(r * 0.14, r * 0.96, -r * 0.60, r * 0.76);
        ctx.closePath();
        ctx.fill();
      }

      // Crisp upper-knuckle & tucked thumb ridge cel highlights matching portrait hand lighting
      ctx.fillStyle = pal.skinHighlight;
      ctx.beginPath();
      ctx.moveTo(-r * 0.38, -r * 0.85);
      ctx.quadraticCurveTo(r * 0.2, -r * 0.98, r * 0.52, -r * 0.8);
      ctx.quadraticCurveTo(r * 0.18, -r * 0.6, -r * 0.25, -r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-r * 0.12, -r * 0.22, r * 0.22, r * 0.10, -0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.64;
      traceFarFist();
      ctx.stroke();

      // Tucked thumb wrap with distinct knuckle bend and tapered inner-crease line hierarchy
      ctx.lineWidth = 1.54;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, -r * 0.16);
      ctx.quadraticCurveTo(-r * 0.10, -r * 0.50, r * 0.36, -r * 0.14);
      ctx.quadraticCurveTo(r * 0.20, r * 0.34, -r * 0.24, r * 0.30);
      ctx.stroke();

      ctx.lineWidth = 1.28;
      ctx.beginPath();
      // Thumb knuckle crease + wrist heel line
      ctx.moveTo(-r * 0.34, -r * 0.30);
      ctx.lineTo(-r * 0.16, -r * 0.08);
      ctx.moveTo(-r * 0.56, r * 0.38);
      ctx.quadraticCurveTo(-r * 0.32, r * 0.50, -r * 0.12, r * 0.42);
      // 3 Knuckle valleys separating the 4 curled fingers
      ctx.moveTo(r * 0.44, -r * 0.52);
      ctx.lineTo(r * 0.96, -r * 0.36);
      ctx.moveTo(r * 0.54, -r * 0.02);
      ctx.lineTo(r * 1.00, r * 0.10);
      ctx.moveTo(r * 0.46, r * 0.40);
      ctx.lineTo(r * 0.88, r * 0.46);
      ctx.stroke();

      // Vivid top-knuckle rim, thumb-knuckle glint, scalloped knuckle speculars & warm lower-knuckle bounce
      ctx.strokeStyle = pal.skinHighlight;
      ctx.globalAlpha = 0.88;
      ctx.lineWidth = 1.18;
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, -r * 0.86);
      ctx.quadraticCurveTo(r * 0.18, -r * 0.98, r * 0.56, -r * 0.76);
      ctx.moveTo(-r * 0.36, -r * 0.24);
      ctx.quadraticCurveTo(-r * 0.04, -r * 0.36, r * 0.22, -r * 0.18);
      ctx.stroke();
      ctx.fillStyle = pal.skinHighlight;
      ctx.globalAlpha = 0.68;
      for (const [kx, ky] of [[r * 0.58, -r * 0.68], [r * 0.80, -r * 0.22], [r * 0.82, r * 0.18]]) {
        ctx.beginPath();
        ctx.arc(kx, ky, r * 0.085, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = pal.warmBounce ?? pal.skinHighlight;
      ctx.globalAlpha = pal.warmBounce ? 0.42 : 0.36;
      ctx.lineWidth = 1.08;
      ctx.beginPath();
      ctx.moveTo(-r * 0.36, r * 0.74);
      ctx.quadraticCurveTo(r * 0.18, r * 0.88, r * 0.68, r * 0.64);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineCap = 'butt';
    }

    ctx.restore();
  }
  ctx.restore();
}

function drawPelvisBridge(
  ctx: CanvasRenderingContext2D,
  profile: CharacterSpriteProfile,
  pelvis: Pt,
  fHip: Pt,
  bHip: Pt,
  frontLeg: { mid: Pt; end: Pt },
  backLeg: { mid: Pt; end: Pt },
  pal: CharacterPalette,
  isOutlinePass: boolean,
  pad: number,
  skipInternalInk = false
) {
  const cfg = profile.rig.hipBridge ?? { crotchDrop: 13.0, fullness: 1.0, foldIntensity: 0.9 };
  const drop = cfg.crotchDrop;
  const full = cfg.fullness;
  const foldInt = cfg.foldIntensity ?? 0.9;

  // Points a short distance down each upper thigh so the bridge merges seamlessly into both legs
  const tFront = 0.26;
  const tBack = 0.26;
  const hipHalfW = Math.max(pal.torsoW, Math.abs(bHip.x - fHip.x) * 0.5 + pal.legThick * 0.72) * full;
  const leftWaistX = pelvis.x - hipHalfW * 0.94 - pad;
  const rightWaistX = pelvis.x + hipHalfW * 0.94 + pad;
  const waistY = pelvis.y - 1.5;

  // Clamp upper hip anchor points below waistY so high kicks never invert the pelvic curve
  const fUpper: Pt = {
    x: lerp(fHip.x, frontLeg.mid.x, tFront),
    y: Math.max(waistY + 3.5, lerp(fHip.y, frontLeg.mid.y, tFront)),
  };
  const bUpper: Pt = {
    x: lerp(bHip.x, backLeg.mid.x, tBack),
    y: Math.max(waistY + 3.5, lerp(bHip.y, backLeg.mid.y, tBack)),
  };

  // Crotch nadir follows average upper-thigh drop gently so kicks and squats deform cleanly
  const avgUpperY = (fUpper.y + bUpper.y) * 0.5;
  const crotchX = pelvis.x + (bUpper.x - fUpper.x) * 0.06;
  const crotchY = Math.min(pelvis.y + drop + 5, Math.max(pelvis.y + drop * 0.78, avgUpperY + 2.5)) + pad;

  const traceBridge = () => {
    ctx.beginPath();
    ctx.moveTo(leftWaistX, waistY);
    ctx.lineTo(rightWaistX, waistY);
    ctx.quadraticCurveTo(
      bHip.x + pal.legThick * 0.82 * full + pad,
      pelvis.y + drop * 0.46,
      bUpper.x + pal.legThick * 0.45 + pad * 0.5,
      bUpper.y + pad * 0.4
    );
    ctx.quadraticCurveTo(
      lerp(bUpper.x, crotchX, 0.5),
      crotchY + 1.4,
      crotchX,
      crotchY
    );
    ctx.quadraticCurveTo(
      lerp(fUpper.x, crotchX, 0.5),
      crotchY + 1.4,
      fUpper.x - pal.legThick * 0.45 - pad * 0.5,
      fUpper.y + pad * 0.4
    );
    ctx.quadraticCurveTo(
      fHip.x - pal.legThick * 0.82 * full - pad,
      pelvis.y + drop * 0.46,
      leftWaistX,
      waistY
    );
    ctx.closePath();
  };

  if (isOutlinePass) {
    traceBridge();
    ctx.fillStyle = pal.outline;
    ctx.fill();
    return;
  }

  // Seamless trouser fill bridging both hips cleanly
  traceBridge();
  ctx.fillStyle = pal.pants;
  ctx.fill();

  // Hard-edged two-tone under-crotch & far-hip cel shadow planes
  ctx.save();
  traceBridge();
  ctx.clip();
  ctx.fillStyle = pal.pantsShadow;
  ctx.beginPath();
  ctx.moveTo(crotchX - 2.5, waistY + 4);
  ctx.quadraticCurveTo(crotchX + 3.5, crotchY - 3, rightWaistX + 4, crotchY + 6);
  ctx.lineTo(leftWaistX - 4, crotchY + 8);
  ctx.quadraticCurveTo(crotchX - 8, crotchY - 1.5, crotchX - 2.5, waistY + 4);
  ctx.closePath();
  ctx.fill();

  if (pal.pantsDeepShadow) {
    ctx.fillStyle = pal.pantsDeepShadow;
    ctx.beginPath();
    ctx.moveTo(crotchX - 1.5, crotchY - 4.2);
    ctx.quadraticCurveTo(crotchX + 4.5, crotchY - 2.2, rightWaistX + 2, crotchY + 5);
    ctx.lineTo(leftWaistX - 2, crotchY + 6);
    ctx.quadraticCurveTo(crotchX - 5.5, crotchY - 2.0, crotchX - 1.5, crotchY - 4.2);
    ctx.closePath();
    ctx.fill();
  }

  // Left-side rear hip cel shadow matching leg shadow side
  ctx.fillStyle = pal.pantsShadow;
  ctx.beginPath();
  ctx.moveTo(leftWaistX - 2, waistY);
  ctx.lineTo(fHip.x - pal.legThick * 0.12, waistY);
  ctx.lineTo(fUpper.x - pal.legThick * 0.1, fUpper.y + 8);
  ctx.lineTo(leftWaistX - 4, fUpper.y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle outer-hip cel rim, warm under-crotch bounce & crisp comic crotch arch ink line
  ctx.strokeStyle = pal.warmBounce ?? pal.skinHighlight;
  ctx.globalAlpha = pal.warmBounce ? 0.36 : 0.26;
  ctx.lineWidth = 1.24;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bHip.x + pal.legThick * 0.64, pelvis.y + drop * 0.42);
  ctx.quadraticCurveTo(bUpper.x + pal.legThick * 0.44, bUpper.y - 1.5, bUpper.x + pal.legThick * 0.34, bUpper.y + 1.2);
  ctx.moveTo(lerp(fUpper.x, crotchX, 0.35), crotchY - 1.2);
  ctx.quadraticCurveTo(crotchX, crotchY + 0.2, lerp(bUpper.x, crotchX, 0.35), crotchY - 1.2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  if (!skipInternalInk) {
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.76;
    ctx.beginPath();
    ctx.moveTo(bUpper.x + pal.legThick * 0.08, bUpper.y + 1.5);
    ctx.quadraticCurveTo(lerp(bUpper.x, crotchX, 0.52), crotchY + 0.6, crotchX, crotchY - 0.3);
    ctx.quadraticCurveTo(lerp(fUpper.x, crotchX, 0.52), crotchY + 0.6, fUpper.x - pal.legThick * 0.08, fUpper.y + 1.5);
    ctx.stroke();
  }

  // Bold tapered hand-inked comic trouser V-drape folds radiating from the crotch apex
  if (!skipInternalInk && foldInt > 0.2) {
    ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
    ctx.globalAlpha = Math.min(0.95, 0.90 * foldInt);
    ctx.lineWidth = 2.15;
    ctx.beginPath();
    ctx.moveTo(crotchX - 3.5, crotchY - 3.6);
    ctx.quadraticCurveTo(lerp(crotchX, fHip.x, 0.62), crotchY - drop * 0.52, fHip.x - 4.2, pelvis.y + 9.2);
    ctx.moveTo(crotchX + 3.5, crotchY - 3.4);
    ctx.quadraticCurveTo(lerp(crotchX, bHip.x, 0.62), crotchY - drop * 0.48, bHip.x + 4.8, pelvis.y + 9.5);
    ctx.stroke();

    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = Math.min(0.92, 0.78 * foldInt);
    ctx.lineWidth = 1.46;
    ctx.beginPath();
    // Primary V-drape lines sweeping outward toward each hip
    ctx.moveTo(crotchX - 1.2, crotchY - 1.8);
    ctx.quadraticCurveTo(lerp(crotchX, fHip.x, 0.55), crotchY - drop * 0.36, fHip.x - 1.5, pelvis.y + 6.5);
    ctx.moveTo(crotchX + 1.4, crotchY - 1.8);
    ctx.quadraticCurveTo(lerp(crotchX, bHip.x, 0.55), crotchY - drop * 0.34, bHip.x + 2.5, pelvis.y + 7.2);
    ctx.stroke();

    ctx.globalAlpha = Math.min(0.62, 0.52 * foldInt);
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(crotchX - 2.0, crotchY - 4.6);
    ctx.quadraticCurveTo(lerp(crotchX, fHip.x, 0.48), crotchY - drop * 0.58, fHip.x - 6.0, pelvis.y + 11.4);
    ctx.stroke();

    // Subtle sunlit ridge above forward V-drape fold for crisp fabric step
    ctx.strokeStyle = pal.skinHighlight;
    ctx.globalAlpha = Math.min(0.24, 0.20 * foldInt);
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(crotchX + 3.2, crotchY - 5.4);
    ctx.quadraticCurveTo(lerp(crotchX, bHip.x, 0.58), crotchY - drop * 0.62, bHip.x + 3.5, pelvis.y + 7.4);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.lineCap = 'butt';
}

function drawTorso(
  ctx: CanvasRenderingContext2D,
  profile: CharacterSpriteProfile,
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
  const len = Math.hypot(dx, dy);

  ctx.save();
  ctx.translate(pelvis.x, pelvis.y);
  ctx.rotate(ang);

  if (bodyPartRegistry.drawRasterTorso(ctx, profile.id, len, isOutlinePass, pad)) {
    ctx.restore();
    return;
  }

  const wBot = pal.torsoW + pad;
  const wTop = pal.shoulderW + pad;
  const bulge = pal.bellyBulge;
  const mode = profile.rig.torsoCurveMode ?? 'athletic';

  profile.drawTorsoBeforeBody?.(ctx, len, pal, isOutlinePass, pad);

  // Torso silhouette modes:
  // - 'hoodieBell': sloped yoke flaring into a round lower belly above the ribbed waist hem
  // - 'hourglass': tailored bust curve cinching into a narrow waist above the sash
  // - 'athletic': V-tapered waist flaring to rounded deltoid caps
  const top = -len - pad * 0.6;
  const armpitY = mode === 'hoodieBell' ? -len * 0.62 : -len * 0.72;
  const traceSide = (s: 1 | -1) => {
    if (mode === 'hoodieBell') {
      const bellyW = wBot + bulge;
      const yokeW = wTop * 0.94;
      ctx.bezierCurveTo(
        s * (wBot + bulge * 1.15),
        -len * 0.16,
        s * (bellyW + 1.5),
        -len * 0.42,
        s * yokeW,
        armpitY
      );
      ctx.bezierCurveTo(
        s * (wTop * 0.92),
        -len * 0.84,
        s * (wTop * 0.72),
        top + 2,
        s * (wTop * 0.46),
        top
      );
    } else if (mode === 'hourglass') {
      const waistW = Math.max(8, wBot + bulge);
      ctx.bezierCurveTo(
        s * waistW,
        -len * 0.24,
        s * (wTop * 1.06),
        -len * 0.56,
        s * (wTop * 0.95),
        armpitY
      );
      ctx.bezierCurveTo(
        s * (wTop * 1.02),
        -len * 0.86,
        s * (wTop * 0.96),
        top + 1,
        s * (wTop * 0.56),
        top - 1
      );
    } else {
      // Waist -> armpit -> over the shoulder cap to the neckline, on side s.
      ctx.quadraticCurveTo(s * (wBot + bulge), -len * 0.4, s * wTop * 0.93, armpitY);
      ctx.bezierCurveTo(s * wTop * 1.03, -len * 0.86, s * wTop * 0.99, top + 1, s * wTop * 0.6, top - 1);
    }
  };
  ctx.beginPath();
  ctx.moveTo(-wBot, 5 + pad);
  traceSide(-1);
  ctx.quadraticCurveTo(0, top - 4, wTop * (mode === 'hoodieBell' ? 0.46 : 0.6), mode === 'hoodieBell' ? top : top - 1);
  if (mode === 'hoodieBell') {
    const bellyW = wBot + bulge;
    const yokeW = wTop * 0.94;
    ctx.bezierCurveTo(wTop * 0.72, top + 2, wTop * 0.92, -len * 0.84, yokeW, armpitY);
    ctx.bezierCurveTo(bellyW + 1.5, -len * 0.42, wBot + bulge * 1.15, -len * 0.16, wBot, 5 + pad);
  } else if (mode === 'hourglass') {
    const waistW = Math.max(8, wBot + bulge);
    ctx.bezierCurveTo(wTop * 0.96, top + 1, wTop * 1.02, -len * 0.86, wTop * 0.95, armpitY);
    ctx.bezierCurveTo(wTop * 1.06, -len * 0.56, waistW, -len * 0.24, wBot, 5 + pad);
  } else {
    ctx.bezierCurveTo(wTop * 0.99, top + 1, wTop * 1.03, -len * 0.86, wTop * 0.93, armpitY);
    ctx.quadraticCurveTo(wBot + bulge, -len * 0.4, wBot, 5 + pad);
  }
  ctx.closePath();
  ctx.fillStyle = isOutlinePass ? pal.outline : pal.shirt;
  ctx.fill();

  if (!isOutlinePass) {
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.72;
    ctx.stroke();

    // Variable-weight comic ink emphasis on rear/shadow-side torso edge
    ctx.lineWidth = 2.02;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-wBot, 4);
    traceSide(-1);
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Crisp two-tone cel shadow on back/left half of torso, following the same silhouette
    ctx.beginPath();
    ctx.moveTo(-wBot + 1, 4);
    traceSide(-1);
    ctx.quadraticCurveTo(-wTop * 0.25, top - 3, 0.5, top - 2.5);
    ctx.quadraticCurveTo(-wBot * 0.28, -len * 0.45, -1.5, 4);
    ctx.closePath();
    ctx.fillStyle = pal.shirtShadow;
    ctx.fill();

    if (pal.shirtDeepShadow) {
      ctx.beginPath();
      ctx.moveTo(-wBot + 1, 4);
      traceSide(-1);
      ctx.quadraticCurveTo(-wTop * 0.56, top - 2, -wTop * 0.36, top - 1);
      ctx.quadraticCurveTo(-wBot * 0.64, -len * 0.45, -wBot * 0.48, 4);
      ctx.closePath();
      ctx.fillStyle = pal.shirtDeepShadow;
      ctx.globalAlpha = 0.84;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Crisp hard-edged chest/shoulder cel highlight plane + sunlit deltoid rim light
    ctx.fillStyle = pal.shirtHighlight;
    ctx.globalAlpha = pal.chestHighlightAlpha ?? 0.88;
    ctx.beginPath();
    ctx.moveTo(wTop * 0.08, -len * 0.88);
    ctx.quadraticCurveTo(wTop * 0.68, -len * 0.94, wTop * 0.85, -len * 0.66);
    ctx.quadraticCurveTo(wTop * 0.54, -len * 0.42, wTop * 0.14, -len * 0.54);
    ctx.quadraticCurveTo(wTop * 0.02, -len * 0.72, wTop * 0.08, -len * 0.88);
    ctx.closePath();
    ctx.fill();

    // Secondary crisp upper-deltoid highlight cap + warm lateral rib bounce
    ctx.fillStyle = (pal.chestHighlightAlpha ?? 0.88) < 0.65 ? pal.shirtHighlight : '#FFFFFF';
    ctx.globalAlpha = Math.min(0.28, (pal.chestHighlightAlpha ?? 0.88) * 0.28);
    ctx.beginPath();
    ctx.ellipse(wTop * 0.56, -len * 0.76, wTop * 0.19, len * 0.095, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.shirtHighlight;
    ctx.globalAlpha = Math.min(0.98, (pal.chestHighlightAlpha ?? 0.88) * 0.92);
    ctx.lineWidth = 1.48;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wTop * 0.54, top + 0.5);
    ctx.quadraticCurveTo(wTop * 0.97, top + 3.0, wTop * 0.92, -len * 0.72);
    ctx.stroke();

    // Warm ground-bounce rim along shaded rear/underarm torso contour + sunlit front edge rim
    if (pal.warmBounce) {
      ctx.strokeStyle = pal.warmBounce;
      ctx.globalAlpha = 0.36;
      ctx.lineWidth = 1.24;
      ctx.beginPath();
      ctx.moveTo(-wBot * 0.82, -4.5);
      ctx.quadraticCurveTo(-wBot * 0.94 - bulge * 0.45, -len * 0.34, -wTop * 0.82, -len * 0.62);
      ctx.moveTo(-wBot * 0.56, 2.2);
      ctx.quadraticCurveTo(0, 3.6, wBot * 0.52, 2.2);
      ctx.stroke();
    }
    ctx.strokeStyle = pal.shirtHighlight;
    ctx.globalAlpha = Math.min(0.60, (pal.chestHighlightAlpha ?? 0.88) * 0.48);
    ctx.lineWidth = 1.24;
    ctx.beginPath();
    ctx.moveTo(wTop * 0.84, -len * 0.62);
    ctx.quadraticCurveTo(wBot * 0.92 + bulge * 0.45, -len * 0.34, wBot * 0.84, -2.5);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;

    profile.drawTorsoDetails(ctx, len, wBot, wTop, pal, motion);
  }

  ctx.restore();
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  profile: CharacterSpriteProfile,
  headPos: Pt,
  headTilt: number,
  pal: CharacterPalette,
  expression: Expression,
  isOutlinePass: boolean,
  extraPad: number,
  animTick: number,
  motion?: MotionPhaseContext
) {
  // The head is authored at full size and scaled down around its center; the
  // outline pad is divided back out so the silhouette outline keeps its weight.
  const headScale = profile.rig.headScale;
  const pad = isOutlinePass ? extraPad / headScale : 0;
  const r = pal.headR;

  ctx.save();
  ctx.translate(headPos.x, headPos.y);
  ctx.rotate(headTilt);
  ctx.scale(headScale, headScale);

  profile.drawHeadBeforeBase?.(ctx, pal, isOutlinePass, pad, animTick, motion);

  if (headSheetRegistry.drawRasterHead(ctx, profile.id, expression, isOutlinePass, pad)) {
    profile.drawHeadAfterBase?.(ctx, pal, isOutlinePass, pad, animTick, motion);
    ctx.restore();
    return;
  }

  // Head base
  ctx.fillStyle = isOutlinePass ? pal.outline : pal.skin;
  ctx.beginPath();
  profile.traceHeadBase(ctx, r, pad);
  ctx.fill();

  if (isOutlinePass) {
    ctx.fillStyle = pal.outline;
    profile.drawHeadOutline(ctx, pad);
    ctx.restore();
    return;
  }

  // Outer head ink ring + portrait-style jaw/cheek cel shading + warm underside jaw bounce
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 1.72;
  ctx.stroke();

  if (profile.drawJawAndFaceShading) {
    profile.drawJawAndFaceShading(ctx, pal, expression);
  } else {
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.arc(-5.8, 2.8, r * 0.6, Math.PI * 0.52, Math.PI * 1.46);
    ctx.fill();
  }
  if (pal.warmBounce) {
    ctx.strokeStyle = pal.warmBounce;
    ctx.globalAlpha = 0.36;
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 1.6, r * 0.85, Math.PI * 0.52, Math.PI * 0.95);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
  }
  // Subtle sunlit brow-ridge & cheekbone rim filament along upper-front face contour
  ctx.strokeStyle = pal.skinHighlight;
  ctx.globalAlpha = 0.56;
  ctx.lineWidth = 1.05;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(1.2, -0.6, r * 0.80, -Math.PI * 0.36, -Math.PI * 0.04);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.globalAlpha = 1;

  // Hair & facial hair (drawn behind/around ear cleanly)
  profile.drawHairAndBeard(ctx, pal);

  // Proportional ear with outer helix, antihelix Y-ridge, anti-tragus notch & lobe highlight (rendered cleanly in front of temple/fade)
  const face = profile.face;
  const earX = face.earX ?? -11.8;
  const earY = face.earY ?? 1.4;
  const earS = face.earScale ?? 1;
  ctx.save();
  ctx.translate(earX, earY);
  ctx.scale(earS, earS);
  ctx.fillStyle = pal.skin;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 1.50;
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.35, 4.7, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = pal.skinShadow;
  ctx.beginPath();
  ctx.ellipse(-0.35, 0.3, 1.9, 2.8, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.skinDeepShadow ?? pal.skinShadow;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(-0.45, 0.45, 1.1, 1.65, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.skinHighlight;
  ctx.globalAlpha = 0.76;
  ctx.beginPath();
  ctx.ellipse(0.3, 3.1, 1.05, 0.78, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.skinHighlight;
  ctx.globalAlpha = 0.70;
  ctx.lineWidth = 0.95;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0.0, -0.2, 2.65, -Math.PI * 0.82, -Math.PI * 0.16);
  ctx.stroke();
  ctx.strokeStyle = pal.outline;
  ctx.globalAlpha = 0.92;
  ctx.lineWidth = 1.08;
  ctx.beginPath();
  ctx.arc(0.1, 0.0, 1.85, -0.95, 1.55);
  ctx.moveTo(-0.4, -1.7);
  ctx.quadraticCurveTo(0.8, -0.3, 0.0, 1.4);
  ctx.moveTo(0.8, 1.5);
  ctx.lineTo(1.5, 1.1);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.globalAlpha = 1;
  ctx.restore();

  // 3/4 Perspective Dual Eyes (Near eye + Far eye across the nose bridge)
  const hurt = expression === 'hurt';
  const nearX = face.eyeNearX ?? 3.2;
  const farX = face.eyeFarX ?? 12.2;
  const eyeY = -1.6 + (face.eyeYOffset ?? 0);

  const squint = expression === 'fierce' || expression === 'shout' ? (face.eyeSquint ?? 0) : 0;
  const eyeOpts = {
    tilt: face.eyeTilt ?? 0,
    almond: face.eyeAlmond ?? true,
    irisRingColor: face.irisRingColor,
    irisBounceColor: face.irisBounceColor,
    upperLidWeight: face.eyeUpperLidWeight,
    lowerLidWeight: face.eyeLowerLidWeight,
    catchlightScale: face.eyeCatchlightScale,
  };

  drawSingleEye(ctx, nearX, eyeY, face.eyeNearW, face.eyeH, pal, hurt, face.largeEyeOutline, squint, eyeOpts);
  drawSingleEye(
    ctx,
    farX,
    eyeY - 0.3,
    face.eyeFarW,
    face.eyeFarH ?? face.eyeH * 0.88,
    pal,
    hurt,
    face.largeEyeOutline,
    squint,
    eyeOpts
  );

  profile.drawAfterEyes?.(ctx, nearX, farX, eyeY, pal, hurt);

  // Expressive sculpted tapered eyebrows over both eyes
  const browColor = face.browColorFromHairShadow ? pal.hairShadow : pal.outline;
  const browTaper = face.browTaper ?? 1;
  const drawTaperedBrow = (xStart: number, yStart: number, cx: number, cy: number, xEnd: number, yEnd: number, halfStart: number, halfEnd: number) => {
    ctx.beginPath();
    ctx.moveTo(xStart, yStart - halfStart);
    ctx.quadraticCurveTo(cx, cy - (halfStart + halfEnd) * 0.48, xEnd, yEnd - halfEnd);
    ctx.lineTo(xEnd, yEnd + halfEnd);
    ctx.quadraticCurveTo(cx, cy + (halfStart + halfEnd) * 0.42, xStart, yStart + halfStart);
    ctx.closePath();
    ctx.fill();
  };

  ctx.fillStyle = browColor;
  const bw = face.browWidth;
  if (
    expression === 'fierce' ||
    expression === 'shout' ||
    (expression === 'happy' && !!face.happyBrowSlanted)
  ) {
    const nOuterY = eyeY - (face.fierceBrowNearOuterY ?? 5.2);
    const nInnerY = eyeY - (face.fierceBrowNearInnerY ?? 2.9);
    const fInnerY = eyeY - (face.fierceBrowFarInnerY ?? 3.1);
    const fOuterY = eyeY - (face.fierceBrowFarOuterY ?? 5.0);
    drawTaperedBrow(nearX - 4.6, nOuterY, nearX - 0.2, Math.min(nOuterY, nInnerY) - 1.1, nearX + 4.3, nInnerY, bw * 0.28 * browTaper, bw * 0.62);
    drawTaperedBrow(farX - 2.7, fInnerY, farX + 0.6, Math.min(fInnerY, fOuterY) - 1.0, farX + 3.7, fOuterY, bw * 0.56, bw * 0.24 * browTaper);
  } else if (expression === 'hurt') {
    drawTaperedBrow(nearX - 4.1, eyeY - 3.0, nearX, eyeY - 4.4, nearX + 4.1, eyeY - 5.2, bw * 0.28 * browTaper, bw * 0.54);
    drawTaperedBrow(farX - 2.6, eyeY - 5.0, farX + 0.5, eyeY - 4.3, farX + 3.6, eyeY - 3.3, bw * 0.5, bw * 0.24 * browTaper);
  } else {
    drawTaperedBrow(nearX - 4.3, eyeY - 4.6, nearX - 0.2, eyeY - 6.0, nearX + 4.0, eyeY - 4.3, bw * 0.28 * browTaper, bw * 0.56);
    drawTaperedBrow(farX - 2.6, eyeY - 4.4, farX + 0.6, eyeY - 5.7, farX + 3.6, eyeY - 4.6, bw * 0.52, bw * 0.24 * browTaper);
  }

  // Brow-ridge cel depth, outer brow highlight & glabella tension crease on combat/hurt expressions
  if (expression === 'fierce' || expression === 'shout' || expression === 'hurt') {
    ctx.save();
    if (expression !== 'hurt') {
      ctx.strokeStyle = pal.skinHighlight;
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.05;
      ctx.globalAlpha = 0.58;
      ctx.beginPath();
      ctx.moveTo(nearX - 4.0, eyeY - (face.fierceBrowNearOuterY ?? 5.2) - 1.3);
      ctx.quadraticCurveTo(nearX - 0.6, eyeY - (face.fierceBrowNearOuterY ?? 5.2) - 1.9, nearX + 2.4, eyeY - (face.fierceBrowNearInnerY ?? 2.9) - 1.5);
      ctx.stroke();
    }
    ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.42;
    ctx.globalAlpha = 0.84;
    ctx.beginPath();
    ctx.moveTo(nearX + 3.6, eyeY - 3.4);
    ctx.lineTo(nearX + 4.3, eyeY - 1.1);
    if (expression === 'hurt') {
      ctx.moveTo(nearX + 5.2, eyeY - 4.2);
      ctx.lineTo(nearX + 5.9, eyeY - 1.9);
      ctx.moveTo(nearX - 2.6, eyeY + 2.8);
      ctx.quadraticCurveTo(nearX, eyeY + 3.8, nearX + 2.6, eyeY + 2.7);
    }
    ctx.stroke();
    ctx.restore();
  }

  profile.drawAfterBrows?.(ctx, nearX, farX, eyeY, pal, expression);

  // Nose bridge highlight + underside cel shadow + nose tip rim + tailored portrait nose ink
  ctx.fillStyle = pal.skinShadow;
  ctx.beginPath();
  ctx.moveTo(8.1, -0.6);
  ctx.lineTo(10.8, 3.1);
  ctx.lineTo(7.4, 4.5);
  ctx.quadraticCurveTo(6.6, 2.6, 8.1, -0.6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = pal.skinHighlight;
  ctx.globalAlpha = 0.78;
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8.0, -0.9);
  ctx.lineTo(10.1, 2.0);
  ctx.stroke();
  ctx.fillStyle = pal.skinHighlight;
  ctx.globalAlpha = 0.58;
  ctx.beginPath();
  ctx.arc(10.1, 2.3, 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 1.48;
  ctx.beginPath();
  if (profile.drawNose) {
    profile.drawNose(ctx);
  } else {
    drawDefaultNose(ctx);
  }
  ctx.stroke();
  ctx.lineCap = 'butt';

  profile.drawBeforeMouth?.(ctx, pal);

  // Mouth
  const mX = 6.6 + (face.mouthXOffset ?? 0);
  const mY = 9.6 + (face.mouthYOffset ?? 0);
  const mS = face.mouthScale ?? 1;

  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  if (expression === 'shout') {
    ctx.save();
    ctx.translate(mX, mY);
    ctx.scale(mS, mS);
    const traceShout = () => {
      ctx.beginPath();
      ctx.moveTo(-4.4, -1.6);
      ctx.quadraticCurveTo(0.2, -2.5, 4.4, -1.4);
      ctx.quadraticCurveTo(5.0, 2.6, 0.2, 3.2);
      ctx.quadraticCurveTo(-4.6, 2.8, -4.4, -1.6);
      ctx.closePath();
    };
    traceShout();
    ctx.fillStyle = '#58121A';
    ctx.fill();

    ctx.save();
    traceShout();
    ctx.clip();

    // Crisp upper cel tooth band + subtle lower teeth rim + tongue cel arc
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-4.8, -2.7, 9.8, 2.05);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-4.8, -2.7, 9.8, 0.65);
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.68;
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(-4.6, -0.65);
    ctx.lineTo(4.8, -0.65);
    ctx.moveTo(0.2, -2.4);
    ctx.lineTo(0.2, -0.7);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#D95B66';
    ctx.beginPath();
    ctx.ellipse(0.1, 2.5, 3.4, 1.45, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#EDF2F7';
    ctx.fillRect(-3.6, 2.5, 7.2, 1.1);
    ctx.restore();

    traceShout();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.54;
    ctx.stroke();

    ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.lineWidth = 1.18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-4.9, 0.2, 1.4, Math.PI * 0.65, Math.PI * 1.35);
    ctx.moveTo(-5.8, -2.8);
    ctx.quadraticCurveTo(-5.2, -1.1, -5.6, 0.4);
    ctx.moveTo(5.1, -1.6);
    ctx.quadraticCurveTo(5.5, 0.0, 5.0, 1.4);
    ctx.stroke();
    ctx.strokeStyle = pal.skinHighlight;
    ctx.globalAlpha = 0.76;
    ctx.lineWidth = 1.12;
    ctx.beginPath();
    ctx.moveTo(-2.4, 4.1);
    ctx.quadraticCurveTo(0.2, 4.7, 2.8, 4.0);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
    ctx.restore();
  } else if (expression === 'happy') {
    if (profile.drawHappyMouth) {
      profile.drawHappyMouth(ctx, pal);
    } else {
      ctx.moveTo(3.5, 8.6);
      ctx.quadraticCurveTo(7.8, 10.8, 11.4, 8.0);
      ctx.stroke();
    }
  } else if (expression === 'hurt') {
    // Gritty comic clenched-teeth wince grimace with cheek crease & warm lower lip rim
    ctx.save();
    ctx.translate(mX, mY);
    ctx.scale(mS, mS);
    const traceWince = () => {
      ctx.beginPath();
      ctx.moveTo(-4.0, 0.4);
      ctx.quadraticCurveTo(-1.2, -1.6, 1.4, -0.5);
      ctx.quadraticCurveTo(3.0, -1.4, 4.1, 0.3);
      ctx.quadraticCurveTo(2.4, 1.9, 0.2, 1.3);
      ctx.quadraticCurveTo(-2.2, 2.1, -4.0, 0.4);
      ctx.closePath();
    };
    traceWince();
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.48;
    ctx.stroke();
    ctx.lineWidth = 0.80;
    ctx.beginPath();
    ctx.moveTo(-3.2, 0.4);
    ctx.quadraticCurveTo(0.2, -0.1, 3.3, 0.3);
    ctx.moveTo(-0.2, -0.7);
    ctx.lineTo(-0.1, 1.35);
    ctx.moveTo(-2.0, -0.6);
    ctx.lineTo(-1.9, 1.25);
    ctx.moveTo(1.8, -0.5);
    ctx.lineTo(1.8, 1.2);
    ctx.stroke();
    ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.lineWidth = 1.06;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-4.7, 0.4, 1.35, Math.PI * 0.62, Math.PI * 1.38);
    ctx.moveTo(-5.6, -2.0);
    ctx.quadraticCurveTo(-5.2, -0.6, -5.5, 0.6);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.restore();
  } else if (profile.drawCalmOrFierceMouth) {
    profile.drawCalmOrFierceMouth(ctx, pal, expression);
  } else {
    ctx.moveTo(3.5, 9.8);
    ctx.lineTo(9.8, 9.4);
    ctx.stroke();
  }

  ctx.restore();
}

function renderCharacterPoseToCell(
  ctx: CanvasRenderingContext2D,
  cellX: number,
  cellY: number,
  charId: CharacterId,
  pose: CharacterPose,
  frameIdx: number,
  motion?: MotionPhaseContext,
  showRigOverlay = false
) {
  const painted =
    !!motion &&
    ((charId === 'soy' && drawSoyPunchFrame(ctx, motion.animId, frameIdx, cellX, cellY)) ||
      (charId === 'damian' && drawDamianFrame(ctx, motion.animId, frameIdx, cellX, cellY)) ||
      (charId === 'dylan' && drawDylanFrame(ctx, motion.animId, frameIdx, cellX, cellY)) ||
      (charId === 'lorena' && drawLorenaFrame(ctx, motion.animId, frameIdx, cellX, cellY)));
  if (painted && !showRigOverlay) return;

  const profile = CHARACTER_PROFILES[charId];
  const pal = profile.palette;
  const rig = profile.rig;
  const arms = profile.arms;
  const isLongSleeve = arms.mode === 'longSleeve';
  const thighLen = rig.legSeg * pal.scaleY;
  const shinLen = rig.legSeg * pal.scaleY;
  const upperArmLen = rig.armSeg * pal.scaleY;
  const forearmLen = rig.armSeg * pal.scaleY;
  const forearmStartMul = arms.forearmStartMul;
  const forearmEndMul = arms.forearmEndMul;

  let yShift = 0;
  if (pose.groundFeet) {
    const lowestFootY = Math.max(pose.frontFoot.y, pose.backFoot.y);
    yShift = -lowestFootY;
  }

  // Pose targets were authored for 28px leg segments. Longer legs lift the whole
  // upper body (pelvis + hands) by the extra leg length so grounded stances keep
  // their taller stature. Airborne poses attenuate that ground-leg lift and clamp
  // vertical overshoot against each fighter's hair-crown extent so tall pompadours
  // and buns never clip the top of the 192x200 sprite cell.
  const pelvisHeight = -(pose.pelvis.y - (pose.groundFeet ? Math.max(pose.frontFoot.y, pose.backFoot.y) : 0));
  const liftT = Math.max(0, Math.min(1, (pelvisHeight - 18) / 36));
  const airborneLiftMul = pose.groundFeet ? 1.0 : 0.44;
  const rawLift = pose.projectedJoints ? 0 : (rig.legSeg - 28) * 2 * 0.92 * liftT * airborneLiftMul;

  const neckMul = rig.neckLengthMul ?? 1;
  const headDist = (pal.headR * rig.headScale + 3) * neckMul;
  const headOffsetX = rig.headOffsetX ?? 0;
  const crownExtent = (rig.hairTopExtent ?? pal.headR * 1.45) * rig.headScale + 4;
  const estHeadTopY =
    pose.pelvis.y +
    yShift -
    rawLift -
    Math.cos(pose.torsoLean) * pal.torsoH -
    Math.cos(pose.torsoLean * 0.7) * headDist -
    crownExtent;
  const ceilingY = -SPRITE_FOOT_Y + 4;
  const headroomExcess = Math.max(0, ceilingY - estHeadTopY);
  const lift = Math.max(0, rawLift - headroomExcess);
  // Painted joint coordinates already include the sheet's headroom. Dropping just
  // the hips and extremities would detach them from the projected knees and elbows.
  const airDrop = !pose.groundFeet && !(painted && pose.projectedJoints)
    ? Math.max(0, headroomExcess - rawLift) : 0;

  const pelvis: Pt = { x: pose.pelvis.x, y: pose.pelvis.y + yShift - lift + airDrop };
  const frontFoot: Pt = { x: pose.frontFoot.x, y: pose.frontFoot.y + yShift + airDrop };
  const backFoot: Pt = { x: pose.backFoot.x, y: pose.backFoot.y + yShift + airDrop };
  const frontHand: Pt = { x: pose.frontHand.x, y: pose.frontHand.y + yShift - lift + airDrop };
  const backHand: Pt = { x: pose.backHand.x, y: pose.backHand.y + yShift - lift + airDrop };

  const chest: Pt = pose.projectedJoints?.chest ?? {
    x: pelvis.x + Math.sin(pose.torsoLean) * pal.torsoH,
    y: pelvis.y - Math.cos(pose.torsoLean) * pal.torsoH,
  };
  const headPos: Pt = pose.projectedJoints?.head ?? {
    x: chest.x + Math.sin(pose.torsoLean * 0.7) * headDist + headOffsetX,
    y: chest.y - Math.cos(pose.torsoLean * 0.7) * headDist,
  };

  const hasRasterTorso = bodyPartRegistry.hasTorso(profile.id);
  const hasRasterPelvis = bodyPartRegistry.hasPelvis(profile.id);
  const hasUpperArm = bodyPartRegistry.hasLimb(profile.id, 'upperArm');
  const hasForearm = bodyPartRegistry.hasLimb(profile.id, 'forearm');
  const hasThigh = bodyPartRegistry.hasLimb(profile.id, 'thigh');
  const hasShin = bodyPartRegistry.hasLimb(profile.id, 'shin');

  const sDrop = rig.shoulderDrop ?? 0;
  const isLorena = profile.id === 'lorena';
  const rawFShDx = -pal.shoulderW * 0.55 * (1 - pose.chestTurn * (hasRasterTorso ? (isLorena ? 0.04 : 0.16) : 0.45));
  const rawBShDx = pal.shoulderW * 0.52 * (1 - pose.chestTurn * (hasRasterTorso ? (isLorena ? 0.04 : 0.10) : 0.25));
  let fShoulder: Pt;
  let bShoulder: Pt;
  if (pose.projectedJoints) {
    fShoulder = pose.projectedJoints.nearShoulder;
    bShoulder = pose.projectedJoints.farShoulder;
  } else if (hasUpperArm && hasRasterTorso) {
    const isSoy = profile.id === 'soy';
    const fDx = isLorena ? -13.3 - pose.chestTurn * 0.6 : rawFShDx - (isSoy ? 1.4 : 0.5);
    const fDy = isLorena ? 11.1 : 5 + sDrop + (isSoy ? -2.6 : 0.7);
    const bDx = isLorena ? 13.8 - pose.chestTurn * 0.5 : rawBShDx - (isSoy ? 0 : 1.2);
    const bDy = isLorena ? 10.8 : 4 + sDrop + (isSoy ? -2.2 : 1.0);
    const rotAng = isLorena
      ? Math.atan2(chest.y - pelvis.y, chest.x - pelvis.x) + Math.PI / 2
      : pose.torsoLean * 0.85;
    const cl = Math.cos(rotAng);
    const sl = Math.sin(rotAng);
    fShoulder = { x: chest.x + fDx * cl - fDy * sl, y: chest.y + fDx * sl + fDy * cl };
    bShoulder = { x: chest.x + bDx * cl - bDy * sl, y: chest.y + bDx * sl + bDy * cl };
  } else {
    fShoulder = { x: chest.x + rawFShDx, y: chest.y + 5 + sDrop };
    bShoulder = { x: chest.x + rawBShDx, y: chest.y + 4 + sDrop };
  }

  let fHip: Pt;
  let bHip: Pt;
  if (hasThigh && hasRasterTorso) {
    const fHipDx = isLorena ? -pal.torsoW * 0.44 : -pal.torsoW * 0.39;
    const bHipDx = isLorena ? pal.torsoW * 0.40 : pal.torsoW * 0.36;
    const hipDy = 2.8;
    const hipRot = hasRasterPelvis
      ? pose.torsoLean * 0.35
      : isLorena
        ? Math.atan2(chest.y - pelvis.y, chest.x - pelvis.x) + Math.PI / 2
        : pose.torsoLean * 0.88;
    const cl = Math.cos(hipRot);
    const sl = Math.sin(hipRot);
    fHip = { x: pelvis.x + fHipDx * cl - hipDy * sl, y: pelvis.y + fHipDx * sl + hipDy * cl };
    bHip = { x: pelvis.x + bHipDx * cl - hipDy * sl, y: pelvis.y + bHipDx * sl + hipDy * cl };
  } else {
    fHip = { x: pelvis.x - pal.torsoW * 0.36, y: pelvis.y + 2 };
    bHip = { x: pelvis.x + pal.torsoW * 0.36, y: pelvis.y + 2 };
  }

  const thighBulge = rig.limbCurvature?.thighOutBulge ?? 0;
  const calfBulge = rig.limbCurvature?.calfOutBulge ?? 0;
  const sleeveBulge = rig.limbCurvature?.sleeveMidBulge ?? 0;
  const forearmBulge = rig.limbCurvature?.forearmBulge ?? 0;
  const cuffMul = arms.sleeveCuffMul ?? 1;

  // The body is drawn in a 3/4 view turned toward the camera: the limbs drawn on
  // top ("front*" below, rooted at the -x shoulder/hip) are the camera-near side,
  // and the limbs drawn behind the torso ("back*", rooted at +x) are the far side.
  // The near side is the rear of the fighting stance, so near limbs reach for the
  // pose's rear targets and far limbs for the lead targets. Rooting each limb on
  // the side it reaches toward keeps arms and legs from crossing over the body.
  const frontLeg = pose.projectedJoints
    ? { mid: pose.projectedJoints.nearKnee, end: backFoot }
    : solveTwoBone(fHip, backFoot, thighLen, shinLen, pose.backKneeBias);
  const backLeg = pose.projectedJoints
    ? { mid: pose.projectedJoints.farKnee, end: frontFoot }
    : solveTwoBone(bHip, frontFoot, thighLen, shinLen, pose.frontKneeBias);
  const frontArm = pose.projectedJoints
    ? { mid: pose.projectedJoints.nearElbow, end: backHand }
    : solveTwoBone(fShoulder, backHand, upperArmLen, forearmLen, pose.backElbowBend);
  const backArm = pose.projectedJoints
    ? { mid: pose.projectedJoints.farElbow, end: frontHand }
    : solveTwoBone(bShoulder, frontHand, upperArmLen, forearmLen, pose.frontElbowBend);
  // Shins end one cap-radius above the foot so the rounded cap sits inside the shoe
  // instead of poking out underneath it.
  const ankleOf = (leg: { mid: Pt; end: Pt }, capR: number): Pt => {
    const dx = leg.mid.x - leg.end.x;
    const dy = leg.mid.y - leg.end.y;
    const d = Math.hypot(dx, dy) || 1;
    return { x: leg.end.x + (dx / d) * capR, y: leg.end.y + (dy / d) * capR };
  };

  ctx.save();
  ctx.lineJoin = 'round';
  const meta = motion && animationFor(charId, motion.animId);
  ctx.translate(cellX + (meta?.footPivotX ?? SPRITE_FOOT_X), cellY + (meta?.footPivotY ?? SPRITE_FOOT_Y));

  if (pose.bodySpin) {
    ctx.translate(pelvis.x, pelvis.y);
    ctx.rotate(pose.bodySpin);
    ctx.translate(-pelvis.x, -pelvis.y);
  }

  for (let pass = 0; !painted && pass < 2; pass++) {
    const isOutline = pass === 0;
    const pad = isOutline ? 3.2 : 0;
    const passPal = isOutline && pal.outerOutline ? { ...pal, outline: pal.outerOutline } : pal;

    // 1. Back Arm (with realistic short-sleeve cutoffs & bare forearms or baggy long sleeves)
    const blendBackElbow =
      !isOutline && hasUpperArm && hasForearm && bodyPartRegistry.hasSeamBlend(profile.id, 'forearm');
    const blendBackWrist =
      !isOutline && hasForearm && bodyPartRegistry.hasHandSeamBlend(profile.id, !!pose.handOpenFront, false);
    const elbowDiscR = isLorena ? 4.4 : Math.min(7.4, pal.armThick * 0.68);
    const wristDiscR = isLorena ? 4.4 : profile.id === 'soy' ? 3.4 : Math.min(5.2, pal.armThick * 0.48);
    const elbowCreaseThick = isLorena ? 6.4 : Math.min(7.8, pal.armThick * 0.78);
    const kneeDiscR = isLorena ? 5.6 : Math.min(9.4, pal.legThick * 0.74);
    const kneeCreaseThick = isLorena ? 7.2 : Math.min(10.2, pal.legThick * 0.76);
    if (blendBackElbow) {
      ctx.save();
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.arc(backArm.mid.x, backArm.mid.y, elbowDiscR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(20, 10, 28, 0.16)';
      ctx.fill();
      ctx.restore();
    }
    if (hasUpperArm) {
      bodyPartRegistry.drawRasterLimb(ctx, profile.id, 'upperArm', bShoulder, backArm.mid, isOutline, pad, false, pose.lightFarSleeve);
    } else if (!isLongSleeve) {
      const cut = arms.sleeveCut ?? 0.5;
      const sleeveEnd: Pt = {
        x: lerp(bShoulder.x, backArm.mid.x, cut),
        y: lerp(bShoulder.y, backArm.mid.y, cut),
      };
      const sleeveMidR = lerp(pal.armThick * 0.94, pal.armThick * 0.86, cut);
      const backElbowR = forearmStartMul != null ? pal.armThick * Math.min(0.8, forearmStartMul * 1.04) : pal.armThick * 0.8;
      drawTaperedSegment(
        ctx,
        sleeveEnd,
        backArm.mid,
        sleeveMidR * (arms.backBareBicepMul ?? 0.88) + pad,
        backElbowR + pad,
        isOutline ? passPal.outline : pal.skinShadow,
        isOutline ? undefined : pal.skinDeepShadow,
        pal.outline,
        !isOutline,
        !isOutline && !!pal.leadLimbHighlight,
        'none',
        0,
        isOutline ? undefined : pal.leadLimbHighlight ? pal.skin : undefined,
        undefined,
        isOutline ? undefined : pal.warmBounce
      );
      if (!isOutline) {
        // Subtle cast shadow under short/cap sleeve edge onto bare far bicep
        const baLen = Math.hypot(backArm.mid.x - bShoulder.x, backArm.mid.y - bShoulder.y) || 1;
        const bx = (backArm.mid.x - bShoulder.x) / baLen;
        const by = (backArm.mid.y - bShoulder.y) / baLen;
        ctx.save();
        ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
        ctx.globalAlpha = 0.62;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sleeveEnd.x + bx * 2.2 - by * (sleeveMidR * 0.68), sleeveEnd.y + by * 2.2 + bx * (sleeveMidR * 0.68));
        ctx.lineTo(sleeveEnd.x + bx * 2.2 + by * (sleeveMidR * 0.68), sleeveEnd.y + by * 2.2 - bx * (sleeveMidR * 0.68));
        ctx.stroke();
        ctx.restore();
      }
      drawTaperedSegment(
        ctx,
        bShoulder,
        sleeveEnd,
        pal.armThick * (arms.backSleeveStartMul ?? 0.96) + pad,
        sleeveMidR * (arms.backSleeveEndMul ?? 1.02) + pad,
        isOutline ? passPal.outline : arms.backSleeveFill ?? pal.shirtShadow,
        isOutline ? undefined : arms.backSleeveFill ? pal.pantsShadow : pal.shirtDeepShadow,
        pal.outline,
        !isOutline,
        false,
        'end',
        0,
        isOutline ? undefined : arms.backSleeveFill ? undefined : pal.leadLimbHighlight ? pal.shirt : undefined,
        undefined,
        isOutline ? undefined : pal.warmBounce
      );
    } else {
      drawTaperedSegment(
        ctx,
        bShoulder,
        backArm.mid,
        pal.armThick * 0.96 + pad,
        pal.armThick * 0.92 + pad,
        isOutline ? passPal.outline : pal.shirtShadow,
        isOutline ? undefined : pal.shirtDeepShadow,
        pal.outline,
        !isOutline,
        false,
        'none',
        sleeveBulge,
        undefined,
        undefined,
        isOutline ? undefined : pal.warmBounce
      );
    }
    if (blendBackWrist) {
      ctx.save();
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.arc(backArm.end.x, backArm.end.y, wristDiscR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(20, 10, 28, 0.16)';
      ctx.fill();
      ctx.restore();
    }
    if (hasForearm) {
      bodyPartRegistry.drawRasterLimb(ctx, profile.id, 'forearm', backArm.mid, backArm.end, isOutline, pad, false);
    } else {
      drawTaperedSegment(
        ctx,
        backArm.mid,
        backArm.end,
        pal.armThick * (isLongSleeve ? 0.92 : (forearmStartMul != null ? forearmStartMul * 0.96 : 0.8)) + pad,
        pal.armThick * (isLongSleeve ? 0.65 * cuffMul : (forearmEndMul ?? 0.65)) + pad,
        isOutline ? passPal.outline : isLongSleeve ? pal.shirtShadow : pal.skinShadow,
        isOutline ? undefined : isLongSleeve ? pal.shirtDeepShadow : pal.skinDeepShadow,
        pal.outline,
        !isOutline,
        !isOutline && !isLongSleeve,
        'none',
        forearmBulge,
        isOutline || isLongSleeve ? undefined : pal.leadLimbHighlight ? pal.skinHighlight : pal.skin,
        isOutline ? undefined : isLongSleeve ? pal.shirtDeepShadow : pal.skinDeepShadow,
        isOutline ? undefined : pal.warmBounce
      );
    }
    const backWristAng =
      Math.atan2(backArm.end.y - backArm.mid.y, backArm.end.x - backArm.mid.x) +
      (pose.frontWristTilt ?? 0);
    if (!isOutline) {
      if (!hasUpperArm && !hasForearm) {
        drawJointCrease(
          ctx,
          bShoulder,
          backArm.mid,
          backArm.end,
          pal.armThick * (isLongSleeve ? 0.88 : (forearmStartMul != null ? forearmStartMul * 1.02 : 0.78)),
          pal.outline,
          isLongSleeve ? pal.shirtShadow : pal.skinShadow,
          isLongSleeve ? 'fabric' : 'bareElbow'
        );
      } else if (blendBackElbow) {
        drawJointCrease(
          ctx,
          bShoulder,
          backArm.mid,
          backArm.end,
          elbowCreaseThick,
          pal.outline,
          pal.skinDeepShadow ?? pal.skinShadow,
          'bareElbow',
          { intensity: 0.44, skipOuterDimple: true }
        );
      }
      if (!hasForearm && !profile.drawHandCuff) {
        drawWristAnkleAnchor(
          ctx,
          backArm.mid,
          backArm.end,
          pal.armThick * (isLongSleeve ? 0.65 * cuffMul : (forearmEndMul ?? 0.65)),
          pal.outline,
          isLongSleeve ? pal.shirtDeepShadow ?? pal.shirtShadow : pal.skinDeepShadow ?? pal.skinShadow,
          pal.warmBounce,
          'wrist'
        );
      } else if (blendBackWrist && Math.abs(pose.frontWristTilt ?? 0) > 0.1) {
        const wLen = Math.hypot(backArm.end.x - backArm.mid.x, backArm.end.y - backArm.mid.y) || 1;
        const ux = (backArm.end.x - backArm.mid.x) / wLen;
        const uy = (backArm.end.y - backArm.mid.y) / wLen;
        ctx.save();
        ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
        ctx.globalAlpha = 0.30;
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(backArm.end.x - ux * 2.2 - uy * 3.0, backArm.end.y - uy * 2.2 + ux * 3.0);
        ctx.quadraticCurveTo(backArm.end.x - ux * 1.4, backArm.end.y - uy * 1.4, backArm.end.x - ux * 2.2 + uy * 2.4, backArm.end.y - uy * 2.2 - ux * 2.4);
        ctx.stroke();
        ctx.restore();
      }
    }
    const drawLeadHand = () => drawHand(
      ctx,
      profile,
      backArm.end,
      passPal,
      !!pose.handOpenFront,
      isOutline,
      pad,
      backWristAng,
      false,
      pose.openHandWorldAligned
    );
    if (!pose.leadHandOverHead) drawLeadHand();

    // 2. Back Leg
    const blendBackKnee = !isOutline && hasThigh && hasShin && bodyPartRegistry.hasSeamBlend(profile.id, 'shin');
    if (blendBackKnee) {
      ctx.save();
      ctx.fillStyle = pal.pants;
      ctx.beginPath();
      ctx.arc(backLeg.mid.x, backLeg.mid.y, kneeDiscR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(20, 10, 28, 0.16)';
      ctx.fill();
      ctx.restore();
    }
    if (hasThigh) {
      bodyPartRegistry.drawRasterLimb(ctx, profile.id, 'thigh', bHip, backLeg.mid, isOutline, pad, false);
    } else {
      drawTaperedSegment(
        ctx,
        bHip,
        backLeg.mid,
        pal.legThick + pad,
        pal.legThick * 0.86 + pad,
        isOutline ? passPal.outline : pal.pantsShadow,
        isOutline ? undefined : pal.pantsDeepShadow,
        pal.outline,
        !isOutline,
        false,
        'none',
        thighBulge,
        undefined,
        undefined,
        isOutline ? undefined : pal.warmBounce
      );
    }
    const backCollar = hasShin
      ? bodyPartRegistry.getShoeCollarTarget(profile.id, backLeg.end, false, pose.frontFootTilt ?? 0, pose.frontShoeScaleX)
      : null;
    const shinUnderShoe = bodyPartRegistry.hasShinUnderShoe(profile.id);
    if (hasShin && backCollar) {
      if (!shinUnderShoe) {
        drawFootShoe(ctx, profile, backLeg.end, passPal, isOutline, pad, false, pose.frontFootTilt ?? 0, pose.frontShoeScaleX);
      }
      bodyPartRegistry.drawRasterLimb(ctx, profile.id, 'shin', backLeg.mid, backCollar, isOutline, pad, false, pose.blendFarKnee);
      if (blendBackKnee) {
        drawJointCrease(
          ctx,
          bHip,
          backLeg.mid,
          backLeg.end,
          kneeCreaseThick,
          pal.outline,
          pal.pantsShadow,
          'fabric',
          { intensity: 0.45, skipOuterDimple: true }
        );
      }
      if (shinUnderShoe) {
        drawFootShoe(ctx, profile, backLeg.end, passPal, isOutline, pad, false, pose.frontFootTilt ?? 0, pose.frontShoeScaleX);
      }
    } else {
      if (hasShin) {
        bodyPartRegistry.drawRasterLimb(
          ctx,
          profile.id,
          'shin',
          backLeg.mid,
          ankleOf(backLeg, 8.5),
          isOutline,
          pad,
          false
        );
      } else {
        drawTaperedSegment(
          ctx,
          backLeg.mid,
          ankleOf(backLeg, pal.legThick * 0.7 + 2.2),
          pal.legThick * 0.86 + pad,
          pal.legThick * 0.7 + pad,
          isOutline ? passPal.outline : pal.pantsShadow,
          isOutline ? undefined : pal.pantsDeepShadow,
          pal.outline,
          !isOutline,
          false,
          'none',
          calfBulge,
          undefined,
          undefined,
          isOutline ? undefined : pal.warmBounce
        );
      }
      if (!isOutline) {
        if (!hasThigh && !hasShin) {
          drawJointCrease(
            ctx,
            bHip,
            backLeg.mid,
            backLeg.end,
            pal.legThick * 0.86,
            pal.outline,
            pal.pantsShadow,
            'fabric'
          );
        }
        if (!hasThigh) {
          profile.drawBackLegDetails?.(ctx, { bHip, fHip, backLeg, frontLeg, pal });
        }
        if (!hasShin) {
          drawWristAnkleAnchor(
            ctx,
            backLeg.mid,
            backLeg.end,
            pal.legThick * 0.7,
            pal.outline,
            pal.pantsDeepShadow ?? pal.pantsShadow,
            pal.warmBounce,
            'ankle'
          );
        }
      }
      drawFootShoe(ctx, profile, backLeg.end, passPal, isOutline, pad, false, pose.frontFootTilt ?? 0, pose.frontShoeScaleX);
    }

    // 3. Front Leg + Seamless Pelvis/Crotch Trouser Bridge (bridge drawn beneath raster thigh & torso belt)
    if (hasThigh && hasRasterTorso) {
      drawPelvisBridge(ctx, profile, pelvis, fHip, bHip, frontLeg, backLeg, passPal, isOutline, pad, true);
    }
    const blendFrontKnee = !isOutline && hasThigh && hasShin && bodyPartRegistry.hasSeamBlend(profile.id, 'shin');
    if (blendFrontKnee) {
      ctx.save();
      ctx.fillStyle = pal.pants;
      ctx.beginPath();
      ctx.arc(frontLeg.mid.x, frontLeg.mid.y, kneeDiscR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const drawNearThigh = () =>
      bodyPartRegistry.drawRasterLimb(ctx, profile.id, 'thigh', fHip, frontLeg.mid, isOutline, pad, true);
    if (hasThigh) {
      if (!pose.tuckNearShin) drawNearThigh();
    } else {
      drawTaperedSegment(
        ctx,
        fHip,
        frontLeg.mid,
        pal.legThick + pad,
        pal.legThick * 0.88 + pad,
        isOutline ? passPal.outline : pal.pants,
        isOutline ? undefined : pal.pantsShadow,
        pal.outline,
        !isOutline,
        false,
        'none',
        thighBulge,
        isOutline ? undefined : pal.pantsHighlight,
        isOutline ? undefined : pal.pantsDeepShadow,
        isOutline ? undefined : pal.warmBounce
      );
    }
    if (!isOutline && hasThigh && hasRasterTorso && bodyPartRegistry.hasSeamBlend(profile.id, 'thigh')) {
      const drawHipDrape = (hipPt: Pt, kneePt: Pt, sideSign: number) => {
        const dx = kneePt.x - hipPt.x;
        const dy = kneePt.y - hipPt.y;
        const l = Math.hypot(dx, dy) || 1;
        // Flex factor rises when thigh swings upward (kicks, crouch, walk lift)
        const liftFactor = Math.max(0, Math.min(1, (0.86 - dy / l) / 0.55));
        if (liftFactor < 0.08) return;
        const ux = dx / l;
        const uy = dy / l;
        ctx.save();
        ctx.strokeStyle = pal.pantsDeepShadow ?? pal.pantsShadow;
        ctx.globalAlpha = 0.24 + liftFactor * 0.24;
        ctx.lineWidth = 1.18;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const sx = hipPt.x + ux * 3.5 + sideSign * 2.5;
        const sy = hipPt.y + uy * 3.5 + 1.5;
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + ux * 4.5 - sideSign * 2.0, sy + uy * 3.2 + 2.2, sx + ux * 7.8 - sideSign * 4.2, sy + uy * 5.2 + 3.2);
        ctx.stroke();
        ctx.restore();
      };
      drawHipDrape(bHip, backLeg.mid, 1);
      drawHipDrape(fHip, frontLeg.mid, -1);
    }
    const frontCollar = hasShin
      ? bodyPartRegistry.getShoeCollarTarget(profile.id, frontLeg.end, true, pose.backFootTilt ?? 0, pose.backShoeScaleX)
      : null;
    if (hasShin && frontCollar) {
      if (!(hasThigh && hasRasterTorso)) {
        drawPelvisBridge(ctx, profile, pelvis, fHip, bHip, frontLeg, backLeg, passPal, isOutline, pad);
      }
      if (!shinUnderShoe) {
        drawFootShoe(ctx, profile, frontLeg.end, passPal, isOutline, pad, true, pose.backFootTilt ?? 0, pose.backShoeScaleX);
      }
      bodyPartRegistry.drawRasterLimb(ctx, profile.id, 'shin', frontLeg.mid, frontCollar, isOutline, pad, true);
      if (blendFrontKnee) {
        drawJointCrease(
          ctx,
          fHip,
          frontLeg.mid,
          frontLeg.end,
          kneeCreaseThick,
          pal.outline,
          pal.pantsShadow,
          'fabric',
          { intensity: 0.45, skipOuterDimple: true }
        );
      }
      if (shinUnderShoe) {
        drawFootShoe(ctx, profile, frontLeg.end, passPal, isOutline, pad, true, pose.backFootTilt ?? 0, pose.backShoeScaleX);
      }
    } else {
      if (hasShin) {
        bodyPartRegistry.drawRasterLimb(
          ctx,
          profile.id,
          'shin',
          frontLeg.mid,
          ankleOf(frontLeg, 8.5),
          isOutline,
          pad,
          true
        );
      } else {
        drawTaperedSegment(
          ctx,
          frontLeg.mid,
          ankleOf(frontLeg, pal.legThick * 0.7 + 2.2),
          pal.legThick * 0.88 + pad,
          pal.legThick * 0.7 + pad,
          isOutline ? passPal.outline : pal.pants,
          isOutline ? undefined : pal.pantsShadow,
          pal.outline,
          !isOutline,
          false,
          'none',
          calfBulge,
          isOutline ? undefined : pal.pantsHighlight,
          isOutline ? undefined : pal.pantsDeepShadow,
          isOutline ? undefined : pal.warmBounce
        );
      }
      drawPelvisBridge(ctx, profile, pelvis, fHip, bHip, frontLeg, backLeg, passPal, isOutline, pad);
      if (!isOutline) {
        if (!hasThigh && !hasShin) {
          drawJointCrease(
            ctx,
            fHip,
            frontLeg.mid,
            frontLeg.end,
            pal.legThick * 0.88,
            pal.outline,
            pal.pantsShadow,
            'fabric'
          );
        }
        if (!hasThigh) {
          profile.drawFrontLegDetails?.(ctx, { bHip, fHip, backLeg, frontLeg, pal });
        }
        if (!hasShin) {
          drawWristAnkleAnchor(
            ctx,
            frontLeg.mid,
            frontLeg.end,
            pal.legThick * 0.7,
            pal.outline,
            pal.pantsDeepShadow ?? pal.pantsShadow,
            pal.warmBounce,
            'ankle'
          );
        }
      }
      drawFootShoe(ctx, profile, frontLeg.end, passPal, isOutline, pad, true, pose.backFootTilt ?? 0, pose.backShoeScaleX);
    }

    // In a kneel, the folded calf passes behind the pocketed outer thigh.
    if (hasThigh && pose.tuckNearShin) drawNearThigh();

    // 4. Neck & Torso (belts, hoodie waist hems & drawstrings sit crisply over the unified trousers)
    if (hasRasterPelvis) {
      ctx.save();
      ctx.translate(pelvis.x, pelvis.y);
      // Let the ribcage lean above a planted pelvis; the hip roots use this same rotation.
      ctx.rotate(pose.torsoLean * 0.35);
      bodyPartRegistry.drawRasterPelvis(ctx, profile.id, isOutline, pad);
      ctx.restore();
    }
    if (neckMul > 0.3) {
      const effNeckW = bodyPartRegistry.hasBoxSeamBlend(profile.id, 'torso')
        ? profile.neckWidth * 0.66
        : profile.neckWidth;
      drawNeck(ctx, effNeckW, rig.headScale, chest, headPos, passPal, isOutline, pad);
    }
    drawTorso(ctx, profile, pelvis, chest, passPal, isOutline, pad, motion);

    if (!bodyPartRegistry.hasTorso(profile.id)) {
      profile.drawOverLegs?.(ctx, pelvis, chest, passPal, isOutline, pad, motion);
    }

    // 5. Head & Hair
    drawHead(
      ctx,
      profile,
      headPos,
      pose.headTilt + pose.torsoLean * 0.35,
      passPal,
      pose.expression,
      isOutline,
      pad,
      frameIdx,
      motion
    );

    if (pose.leadHandOverHead) drawLeadHand();

    // 6. Front Arm (bare lower bicep drawn cleanly before crisp short-sleeve cuff overlap)
    const blendFrontElbow =
      !isOutline && hasUpperArm && hasForearm && bodyPartRegistry.hasSeamBlend(profile.id, 'forearm');
    const blendFrontWrist =
      !isOutline && hasForearm && bodyPartRegistry.hasHandSeamBlend(profile.id, !!pose.handOpenBack, true);
    if (blendFrontElbow) {
      ctx.save();
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.arc(frontArm.mid.x, frontArm.mid.y, elbowDiscR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (hasUpperArm) {
      bodyPartRegistry.drawRasterLimb(ctx, profile.id, 'upperArm', fShoulder, frontArm.mid, isOutline, pad, true);
    } else if (!isLongSleeve) {
      const cut = arms.sleeveCut ?? 0.5;
      const sleeveEnd: Pt = {
        x: lerp(fShoulder.x, frontArm.mid.x, cut),
        y: lerp(fShoulder.y, frontArm.mid.y, cut),
      };
      const sleeveMidR = lerp(pal.armThick * 1.04, pal.armThick * 0.92, cut);
      const frontElbowR = forearmStartMul != null ? pal.armThick * Math.min(0.85, forearmStartMul * 1.08) : pal.armThick * 0.85;
      drawTaperedSegment(
        ctx,
        sleeveEnd,
        frontArm.mid,
        sleeveMidR * (arms.frontBareBicepMul ?? 0.88) + pad,
        frontElbowR + pad,
        isOutline ? passPal.outline : pal.skin,
        isOutline ? undefined : pal.skinShadow,
        pal.outline,
        !isOutline,
        !isOutline,
        'none',
        0,
        isOutline ? undefined : pal.skinHighlight,
        isOutline ? undefined : pal.skinDeepShadow,
        isOutline ? undefined : pal.warmBounce
      );
      if (!isOutline) {
        // Soft sleeve-cuff underside cast shadow onto near bare bicep
        const faLen = Math.hypot(frontArm.mid.x - fShoulder.x, frontArm.mid.y - fShoulder.y) || 1;
        const fx = (frontArm.mid.x - fShoulder.x) / faLen;
        const fy = (frontArm.mid.y - fShoulder.y) / faLen;
        ctx.save();
        ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sleeveEnd.x + fx * 2.2 - fy * (sleeveMidR * 0.72), sleeveEnd.y + fy * 2.2 + fx * (sleeveMidR * 0.72));
        ctx.lineTo(sleeveEnd.x + fx * 2.2 + fy * (sleeveMidR * 0.72), sleeveEnd.y + fy * 2.2 - fx * (sleeveMidR * 0.72));
        ctx.stroke();
        ctx.restore();
      }
      const sleeveStart: Pt =
        hasRasterTorso && arms.mode === 'capSleeve'
          ? { x: lerp(fShoulder.x, frontArm.mid.x, 0.14), y: lerp(fShoulder.y, frontArm.mid.y, 0.14) }
          : fShoulder;
      drawTaperedSegment(
        ctx,
        sleeveStart,
        sleeveEnd,
        pal.armThick * (arms.frontSleeveStartMul ?? 1.06) + pad,
        sleeveMidR * (arms.frontSleeveEndMul ?? 1.02) + pad,
        isOutline ? passPal.outline : arms.frontSleeveFill ?? pal.shirt,
        isOutline ? undefined : arms.frontSleeveShadow ?? pal.shirtShadow,
        pal.outline,
        !isOutline,
        false,
        hasRasterTorso ? 'sleeveSeamless' : 'end',
        0,
        isOutline ? undefined : pal.shirtHighlight,
        isOutline ? undefined : pal.shirtDeepShadow,
        isOutline ? undefined : pal.warmBounce
      );
      if (!isOutline) {
        profile.drawFrontSleeveDetails?.(ctx, {
          fShoulder,
          elbow: frontArm.mid,
          sleeveEnd,
          sleeveMidR,
          pal,
        });
      }
    } else {
      drawTaperedSegment(
        ctx,
        fShoulder,
        frontArm.mid,
        pal.armThick * 1.04 + pad,
        pal.armThick * 0.96 + pad,
        isOutline ? passPal.outline : pal.shirt,
        isOutline ? undefined : pal.shirtShadow,
        pal.outline,
        !isOutline,
        false,
        'none',
        sleeveBulge,
        isOutline ? undefined : pal.shirtHighlight,
        isOutline ? undefined : pal.shirtDeepShadow,
        isOutline ? undefined : pal.warmBounce
      );
    }
    if (blendFrontWrist) {
      ctx.save();
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.arc(frontArm.end.x, frontArm.end.y, wristDiscR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (hasForearm) {
      bodyPartRegistry.drawRasterLimb(ctx, profile.id, 'forearm', frontArm.mid, frontArm.end, isOutline, pad, true);
    } else {
      drawTaperedSegment(
        ctx,
        frontArm.mid,
        frontArm.end,
        pal.armThick * (isLongSleeve ? 0.96 : (forearmStartMul ?? 0.85)) + pad,
        pal.armThick * (isLongSleeve ? 0.66 * cuffMul : (forearmEndMul ?? 0.66)) + pad,
        isOutline ? passPal.outline : isLongSleeve ? pal.shirt : pal.skin,
        isOutline ? undefined : isLongSleeve ? pal.shirtShadow : pal.skinShadow,
        pal.outline,
        !isOutline,
        !isOutline && !isLongSleeve,
        'none',
        forearmBulge,
        isOutline ? undefined : isLongSleeve ? pal.shirtHighlight : pal.skinHighlight,
        isOutline ? undefined : isLongSleeve ? pal.shirtDeepShadow : pal.skinDeepShadow,
        isOutline ? undefined : pal.warmBounce
      );
    }
    const frontWristAng =
      Math.atan2(frontArm.end.y - frontArm.mid.y, frontArm.end.x - frontArm.mid.x) +
      (pose.backWristTilt ?? 0);
    if (!isOutline) {
      if (!hasUpperArm && !hasForearm) {
        drawJointCrease(
          ctx,
          fShoulder,
          frontArm.mid,
          frontArm.end,
          pal.armThick * (isLongSleeve ? 0.94 : (forearmStartMul != null ? forearmStartMul * 1.06 : 0.82)),
          pal.outline,
          isLongSleeve ? pal.shirtShadow : pal.skinShadow,
          isLongSleeve ? 'fabric' : 'bareElbow'
        );
      } else if (blendFrontElbow) {
        drawJointCrease(
          ctx,
          fShoulder,
          frontArm.mid,
          frontArm.end,
          elbowCreaseThick,
          pal.outline,
          pal.skinShadow,
          'bareElbow',
          { intensity: 0.44, skipOuterDimple: true }
        );
      }
      if (!hasForearm && !profile.drawHandCuff) {
        drawWristAnkleAnchor(
          ctx,
          frontArm.mid,
          frontArm.end,
          pal.armThick * (isLongSleeve ? 0.66 * cuffMul : (forearmEndMul ?? 0.66)),
          pal.outline,
          isLongSleeve ? pal.shirtShadow : pal.skinShadow,
          pal.warmBounce,
          'wrist'
        );
      } else if (blendFrontWrist && Math.abs(pose.backWristTilt ?? 0) > 0.1) {
        const wLen = Math.hypot(frontArm.end.x - frontArm.mid.x, frontArm.end.y - frontArm.mid.y) || 1;
        const ux = (frontArm.end.x - frontArm.mid.x) / wLen;
        const uy = (frontArm.end.y - frontArm.mid.y) / wLen;
        ctx.save();
        ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(frontArm.end.x - ux * 2.2 - uy * 3.0, frontArm.end.y - uy * 2.2 + ux * 3.0);
        ctx.quadraticCurveTo(frontArm.end.x - ux * 1.4, frontArm.end.y - uy * 1.4, frontArm.end.x - ux * 2.2 + uy * 2.4, frontArm.end.y - uy * 2.2 - ux * 2.4);
        ctx.stroke();
        ctx.restore();
      }
    }
    drawHand(
      ctx,
      profile,
      frontArm.end,
      passPal,
      !!pose.handOpenBack,
      isOutline,
      pad,
      frontWristAng,
      true,
      pose.openHandWorldAligned
    );
  }

  if (!painted && pose.smear) {
    drawSmear(ctx, pose.smear, pal.accent);
  }

  if (showRigOverlay) {
    const frontCollarTarget = hasShin
      ? bodyPartRegistry.getShoeCollarTarget(profile.id, frontLeg.end, true, pose.backFootTilt ?? 0, pose.backShoeScaleX)
      : null;
    const backCollarTarget = hasShin
      ? bodyPartRegistry.getShoeCollarTarget(profile.id, backLeg.end, false, pose.frontFootTilt ?? 0, pose.frontShoeScaleX)
      : null;

    ctx.save();
    // Ground & center plumb reference lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 0.85;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(-SPRITE_FOOT_X + 8, 0);
    ctx.lineTo(SPRITE_FRAME_W - SPRITE_FOOT_X - 8, 0);
    ctx.moveTo(0, -SPRITE_FOOT_Y + 8);
    ctx.lineTo(0, SPRITE_FRAME_H - SPRITE_FOOT_Y - 4);
    ctx.stroke();
    ctx.setLineDash([]);

    const drawBoneLine = (p1: Pt, p2: Pt, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    };
    const drawJointPin = (pt: Pt, color: string, radius = 2.3) => {
      ctx.fillStyle = color;
      ctx.strokeStyle = '#090B10';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    // Far-side limbs (amber/orange)
    drawBoneLine(bHip, backLeg.mid, '#F59E0B');
    drawBoneLine(backLeg.mid, backCollarTarget ?? backLeg.end, '#F59E0B');
    drawBoneLine(bShoulder, backArm.mid, '#F59E0B');
    drawBoneLine(backArm.mid, backArm.end, '#F59E0B');

    // Core spine (emerald)
    drawBoneLine(pelvis, chest, '#10B981');
    drawBoneLine(chest, headPos, '#10B981');

    // Near-side limbs (sky cyan)
    drawBoneLine(fHip, frontLeg.mid, '#38BDF8');
    drawBoneLine(frontLeg.mid, frontCollarTarget ?? frontLeg.end, '#38BDF8');
    drawBoneLine(fShoulder, frontArm.mid, '#38BDF8');
    drawBoneLine(frontArm.mid, frontArm.end, '#38BDF8');

    // Joint pins
    drawJointPin(bHip, '#F59E0B', 2.1);
    drawJointPin(backLeg.mid, '#F59E0B', 2.1);
    drawJointPin(backLeg.end, '#F59E0B', 2.1);
    if (backCollarTarget) drawJointPin(backCollarTarget, '#FBBF24', 1.8);
    drawJointPin(bShoulder, '#F59E0B', 2.1);
    drawJointPin(backArm.mid, '#F59E0B', 2.1);
    drawJointPin(backArm.end, '#F59E0B', 2.1);

    drawJointPin(pelvis, '#10B981', 2.6);
    drawJointPin(chest, '#10B981', 2.5);
    drawJointPin(headPos, '#10B981', 2.5);

    drawJointPin(fHip, '#38BDF8', 2.3);
    drawJointPin(frontLeg.mid, '#38BDF8', 2.3);
    drawJointPin(frontLeg.end, '#38BDF8', 2.3);
    if (frontCollarTarget) drawJointPin(frontCollarTarget, '#7DD3FC', 1.9);
    drawJointPin(fShoulder, '#38BDF8', 2.3);
    drawJointPin(frontArm.mid, '#38BDF8', 2.3);
    drawJointPin(frontArm.end, '#38BDF8', 2.3);
    ctx.restore();
  }

  ctx.restore();
}

export function renderCharacterInspectorFrame(
  target: HTMLCanvasElement,
  charId: CharacterId,
  animId: AnimationId,
  frameIdx: number,
  showRigOverlay: boolean,
  scale = SPRITE_BAKE_SCALE
): void {
  const meta = animationFor(charId, animId);
  const clamped = Math.max(0, Math.min(meta.frameCount - 1, frameIdx));
  const pose = buildPose(charId, animId, clamped, meta.frameCount);
  const motion: MotionPhaseContext = {
    animId,
    frameIdx: clamped,
    frameCount: meta.frameCount,
    phase: (clamped / meta.frameCount) * Math.PI * 2,
    t: meta.frameCount > 1 ? clamped / (meta.frameCount - 1) : 0,
    loop: meta.loop,
    torsoLean: pose.torsoLean,
    chestTurn: pose.chestTurn,
  };

  target.width = meta.frameWidth * scale;
  target.height = meta.frameHeight * scale;
  const ctx = target.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.save();
  ctx.scale(scale, scale);
  renderCharacterPoseToCell(ctx, 0, 0, charId, pose, clamped, motion, showRigOverlay);
  ctx.restore();
}

export interface BakedCharacterSheets {
  sheets: Record<AnimationId, HTMLCanvasElement>;
}

export function bakeCharacterSpriteSheets(charId: CharacterId): BakedCharacterSheets {
  const sheets = {} as Record<AnimationId, HTMLCanvasElement>;

  for (const animId of Object.keys(SPRITE_ANIMATIONS) as AnimationId[]) {
    const meta = animationFor(charId, animId);
    const cellW = meta.frameWidth * SPRITE_BAKE_SCALE;
    const cellH = meta.frameHeight * SPRITE_BAKE_SCALE;
    const canvas = document.createElement('canvas');
    canvas.width = cellW * meta.frameCount;
    canvas.height = cellH;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    for (let f = 0; f < meta.frameCount; f++) {
      const pose = buildPose(charId, animId, f, meta.frameCount);
      const motion: MotionPhaseContext = {
        animId,
        frameIdx: f,
        frameCount: meta.frameCount,
        phase: (f / meta.frameCount) * Math.PI * 2,
        t: meta.frameCount > 1 ? f / (meta.frameCount - 1) : 0,
        loop: meta.loop,
        torsoLean: pose.torsoLean,
        chestTurn: pose.chestTurn,
      };
      ctx.save();
      ctx.beginPath();
      ctx.rect(f * cellW, 0, cellW, cellH);
      ctx.clip();
      ctx.scale(SPRITE_BAKE_SCALE, SPRITE_BAKE_SCALE);
      renderCharacterPoseToCell(ctx, f * meta.frameWidth, 0, charId, pose, f, motion);
      ctx.restore();
    }

    sheets[animId] = canvas;
  }

  return { sheets };
}

export { SPRITE_FRAME_W, SPRITE_FRAME_H };
