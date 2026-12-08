import { CharacterPalette, CharacterPose, Pt, lerp } from './artistTypes';

function isDarkHex(color: string): boolean {
  if (!color.startsWith('#') || (color.length !== 7 && color.length !== 4)) return false;
  let r: number;
  let g: number;
  let b: number;
  if (color.length === 4) {
    r = parseInt(color[1] + color[1], 16);
    g = parseInt(color[2] + color[2], 16);
    b = parseInt(color[3] + color[3], 16);
  } else {
    r = parseInt(color.slice(1, 3), 16);
    g = parseInt(color.slice(3, 5), 16);
    b = parseInt(color.slice(5, 7), 16);
  }
  return (0.299 * r + 0.587 * g + 0.114 * b) < 95;
}

export function drawTaperedSegment(
  ctx: CanvasRenderingContext2D,
  a: Pt,
  b: Pt,
  r1: number,
  r2: number,
  fill: string,
  shadow?: string,
  outlineColor?: string,
  drawInnerBorder = false,
  drawMuscleCrease = false,
  capStroke: 'both' | 'start' | 'end' | 'none' | 'sleeveSeamless' = 'both',
  midBulge = 0,
  highlight?: string,
  deepShadow?: string,
  warmBounce?: string
) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const rawNx = -dy / len;
  const rawNy = dx / len;
  // Orient normal consistently against upper-front key light (0.45, -0.89)
  // so sunlit top-edge rims and warm underside ground-bounce never flip on raised forearms.
  const keyDot = rawNx * 0.45 + rawNy * -0.89;
  const sunSign = keyDot >= 0 ? 1 : -1;
  const nx = rawNx * sunSign;
  const ny = rawNy * sunSign;
  const angPlus = Math.atan2(ny, nx);
  const angMinus = Math.atan2(-ny, -nx);
  const anticlockwisePlusToMinus = sunSign > 0;
  const mx = (a.x + b.x) * 0.5;
  const my = (a.y + b.y) * 0.5;
  // Mid-limb muscle/sleeve swell must bulge outward equally on both +n and -n sides
  // regardless of which side faces the upper-front key light (sunSign).
  const ctrlR = (r1 + r2) * 0.5 + midBulge * 1.85;

  const lineOrCurvePlus = () => {
    if (midBulge !== 0) {
      ctx.quadraticCurveTo(mx + nx * ctrlR, my + ny * ctrlR, b.x + nx * r2, b.y + ny * r2);
    } else {
      ctx.lineTo(b.x + nx * r2, b.y + ny * r2);
    }
  };
  const lineOrCurveMinus = () => {
    if (midBulge !== 0) {
      ctx.quadraticCurveTo(mx - nx * ctrlR, my - ny * ctrlR, a.x - nx * r1, a.y - ny * r1);
    } else {
      ctx.lineTo(a.x - nx * r1, a.y - ny * r1);
    }
  };

  // Capsule outline with consistent outward-bulging end caps regardless of sunSign.
  const traceCapsule = () => {
    ctx.beginPath();
    ctx.moveTo(a.x + nx * r1, a.y + ny * r1);
    lineOrCurvePlus();
    ctx.arc(b.x, b.y, r2, angPlus, angMinus, anticlockwisePlusToMinus);
    lineOrCurveMinus();
    ctx.arc(a.x, a.y, r1, angMinus, angPlus, anticlockwisePlusToMinus);
    ctx.closePath();
  };

  traceCapsule();
  ctx.fillStyle = fill;
  ctx.fill();

  if (highlight) {
    const hlStart = capStroke === 'sleeveSeamless' ? 0.56 : 0.10;
    const hlRimStart = capStroke === 'sleeveSeamless' ? 0.58 : 0.12;
    ctx.save();
    traceCapsule();
    ctx.clip();
    // Broad secondary sunlit cel plane along upper limb crest
    ctx.beginPath();
    ctx.moveTo(lerp(a.x, b.x, hlStart) + nx * lerp(r1, r2, hlStart) * 0.40, lerp(a.y, b.y, hlStart) + ny * lerp(r1, r2, hlStart) * 0.40);
    ctx.quadraticCurveTo(
      mx + nx * (ctrlR * 0.70),
      my + ny * (ctrlR * 0.70),
      lerp(a.x, b.x, 0.88) + nx * r2 * 0.42,
      lerp(a.y, b.y, 0.88) + ny * r2 * 0.42
    );
    ctx.lineTo(lerp(a.x, b.x, 0.84) + nx * r2 * 1.04, lerp(a.y, b.y, 0.84) + ny * r2 * 1.04);
    ctx.quadraticCurveTo(
      mx + nx * (ctrlR * 1.08),
      my + ny * (ctrlR * 1.08),
      lerp(a.x, b.x, hlStart + 0.04) + nx * lerp(r1, r2, hlStart + 0.04) * 1.04,
      lerp(a.y, b.y, hlStart + 0.04) + ny * lerp(r1, r2, hlStart + 0.04) * 1.04
    );
    ctx.closePath();
    ctx.fillStyle = highlight;
    ctx.globalAlpha = 0.86;
    ctx.fill();

    if (capStroke !== 'sleeveSeamless') {
      // Inner bright specular core ribbon + crisp top-edge comic rim-light filament
      ctx.beginPath();
      ctx.moveTo(lerp(a.x, b.x, 0.20) + nx * r1 * 0.66, lerp(a.y, b.y, 0.20) + ny * r1 * 0.66);
      ctx.quadraticCurveTo(
        mx + nx * (ctrlR * 0.88),
        my + ny * (ctrlR * 0.88),
        lerp(a.x, b.x, 0.80) + nx * r2 * 0.66,
        lerp(a.y, b.y, 0.80) + ny * r2 * 0.66
      );
      ctx.lineTo(lerp(a.x, b.x, 0.76) + nx * r2 * 0.96, lerp(a.y, b.y, 0.76) + ny * r2 * 0.96);
      ctx.quadraticCurveTo(
        mx + nx * (ctrlR * 1.04),
        my + ny * (ctrlR * 1.04),
        lerp(a.x, b.x, 0.22) + nx * r1 * 0.96,
        lerp(a.y, b.y, 0.22) + ny * r1 * 0.96
      );
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = isDarkHex(fill) ? 0.11 : 0.30;
      ctx.fill();
    }

    ctx.strokeStyle = highlight;
    ctx.globalAlpha = 0.96;
    ctx.lineWidth = 1.28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lerp(a.x, b.x, hlRimStart) + nx * lerp(r1, r2, hlRimStart) * 0.84, lerp(a.y, b.y, hlRimStart) + ny * lerp(r1, r2, hlRimStart) * 0.84);
    ctx.quadraticCurveTo(
      mx + nx * (ctrlR * 0.92),
      my + ny * (ctrlR * 0.92),
      lerp(a.x, b.x, 0.88) + nx * r2 * 0.84,
      lerp(a.y, b.y, 0.88) + ny * r2 * 0.84
    );
    ctx.stroke();
    ctx.restore();
  }

  if (shadow) {
    // Curved hard-edged anatomical cel shadow plane
    const shadowStartT = capStroke === 'sleeveSeamless' ? 0.72 : 0;
    const sa = shadowStartT > 0 ? { x: lerp(a.x, b.x, shadowStartT), y: lerp(a.y, b.y, shadowStartT) } : a;
    const sr1 = shadowStartT > 0 ? lerp(r1, r2, shadowStartT) : r1;
    const smx = (sa.x + b.x) * 0.5;
    const smy = (sa.y + b.y) * 0.5;
    const midShadowShift = (sr1 + r2) * 0.10 + midBulge * 0.35;
    ctx.beginPath();
    ctx.moveTo(sa.x - nx * sr1 * 0.02, sa.y - ny * sr1 * 0.02);
    ctx.quadraticCurveTo(
      smx - nx * midShadowShift,
      smy - ny * midShadowShift,
      b.x - nx * r2 * 0.02,
      b.y - ny * r2 * 0.02
    );
    ctx.lineTo(b.x - nx * r2, b.y - ny * r2);
    if (shadowStartT > 0) {
      ctx.lineTo(sa.x - nx * sr1, sa.y - ny * sr1);
    } else {
      lineOrCurveMinus();
    }
    ctx.closePath();
    ctx.fillStyle = shadow;
    ctx.fill();
  }

  // Secondary deeper two-tone cel core shadow strip + warm ground-bounce under-edge accent
  if (deepShadow || warmBounce) {
    ctx.save();
    traceCapsule();
    ctx.clip();

    if (deepShadow) {
      const dsT = capStroke === 'sleeveSeamless' ? 0.76 : 0;
      const dsa = dsT > 0 ? { x: lerp(a.x, b.x, dsT), y: lerp(a.y, b.y, dsT) } : a;
      const dsr1 = dsT > 0 ? lerp(r1, r2, dsT) : r1;
      const dsmx = (dsa.x + b.x) * 0.5;
      const dsmy = (dsa.y + b.y) * 0.5;
      ctx.beginPath();
      ctx.moveTo(dsa.x - nx * dsr1 * 0.48, dsa.y - ny * dsr1 * 0.48);
      ctx.quadraticCurveTo(
        dsmx - nx * ((dsr1 + r2) * 0.34 + midBulge * 0.72),
        dsmy - ny * ((dsr1 + r2) * 0.34 + midBulge * 0.72),
        b.x - nx * r2 * 0.48,
        b.y - ny * r2 * 0.48
      );
      ctx.lineTo(b.x - nx * r2 * 1.12, b.y - ny * r2 * 1.12);
      ctx.lineTo(dsa.x - nx * dsr1 * 1.12, dsa.y - ny * dsr1 * 1.12);
      ctx.closePath();
      ctx.fillStyle = deepShadow;
      ctx.globalAlpha = 0.92;
      ctx.fill();
    }

    if (deepShadow || warmBounce) {
      // Warm ground-bounce rim inside the dark underside shadow contour (normalized across near/far limbs)
      const wbStart = capStroke === 'sleeveSeamless' ? 0.68 : 0.14;
      ctx.strokeStyle = warmBounce ?? '#F4C293';
      ctx.globalAlpha = warmBounce ? (shadow ? 0.44 : 0.36) : 0.28;
      ctx.lineWidth = 1.24;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lerp(a.x, b.x, wbStart) - nx * lerp(r1, r2, wbStart) * 0.82, lerp(a.y, b.y, wbStart) - ny * lerp(r1, r2, wbStart) * 0.82);
      ctx.quadraticCurveTo(
        mx - nx * (ctrlR * 0.86),
        my - ny * (ctrlR * 0.86),
        lerp(a.x, b.x, 0.86) - nx * r2 * 0.82,
        lerp(a.y, b.y, 0.86) - ny * r2 * 0.82
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  if (drawInnerBorder && outlineColor) {
    ctx.strokeStyle = outlineColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (capStroke === 'both') {
      if (shadow || highlight) traceCapsule();
      ctx.lineWidth = 1.26;
      ctx.stroke();
      // Tapered variable-weight emphasis along the underside shadow edge
      ctx.lineWidth = 2.12;
      ctx.beginPath();
      ctx.moveTo(b.x - nx * r2, b.y - ny * r2);
      lineOrCurveMinus();
      ctx.stroke();
    } else if (capStroke === 'sleeveSeamless') {
      // Seamless chest-to-sleeve join: ink only the outer sleeve contour past the torso rim, the cuff arc, and the underarm crease
      const outerT = 0.45;
      const innerT = 0.62;
      ctx.lineWidth = 1.18;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.moveTo(lerp(a.x, b.x, outerT) + nx * lerp(r1, r2, outerT), lerp(a.y, b.y, outerT) + ny * lerp(r1, r2, outerT));
      ctx.lineTo(b.x + nx * r2, b.y + ny * r2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.lineWidth = 1.56;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r2, angPlus, angMinus, anticlockwisePlusToMinus);
      ctx.stroke();

      ctx.lineWidth = 1.95;
      ctx.beginPath();
      ctx.moveTo(b.x - nx * r2, b.y - ny * r2);
      ctx.lineTo(lerp(a.x, b.x, innerT) - nx * lerp(r1, r2, innerT), lerp(a.y, b.y, innerT) - ny * lerp(r1, r2, innerT));
      ctx.stroke();
    } else {
      // Tapered variable-weight comic ink: razor-clean sunlit ridge (1.04px), punchy shadow contour (2.12px)
      ctx.lineWidth = 1.04;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * r1, a.y + ny * r1);
      lineOrCurvePlus();
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (capStroke === 'end') {
        ctx.lineWidth = 1.56;
        ctx.beginPath();
        ctx.arc(b.x, b.y, r2, angPlus, angMinus, anticlockwisePlusToMinus);
        ctx.stroke();
      }

      ctx.lineWidth = 2.12;
      ctx.beginPath();
      ctx.moveTo(b.x - nx * r2, b.y - ny * r2);
      lineOrCurveMinus();
      if (capStroke === 'start') {
        ctx.arc(a.x, a.y, r1, angMinus, angPlus, anticlockwisePlusToMinus);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  if (drawMuscleCrease && outlineColor) {
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 1.28;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.moveTo(lerp(a.x, b.x, 0.16) + nx * r1 * 0.28, lerp(a.y, b.y, 0.16) + ny * r1 * 0.28);
    ctx.quadraticCurveTo(
      mx + nx * (ctrlR * 0.24),
      my + ny * (ctrlR * 0.24),
      lerp(a.x, b.x, 0.80) + nx * r2 * 0.08,
      lerp(a.y, b.y, 0.80) + ny * r2 * 0.08
    );
    ctx.stroke();
    ctx.globalAlpha = 0.46;
    ctx.lineWidth = 0.90;
    ctx.beginPath();
    ctx.moveTo(lerp(a.x, b.x, 0.30) - nx * r1 * 0.14, lerp(a.y, b.y, 0.30) - ny * r1 * 0.14);
    ctx.quadraticCurveTo(
      mx - nx * (ctrlR * 0.06),
      my - ny * (ctrlR * 0.06),
      lerp(a.x, b.x, 0.74) - nx * r2 * 0.16,
      lerp(a.y, b.y, 0.74) - ny * r2 * 0.16
    );
    ctx.stroke();
    if (highlight) {
      ctx.strokeStyle = highlight;
      ctx.globalAlpha = 0.56;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(lerp(a.x, b.x, 0.22) + nx * r1 * 0.42, lerp(a.y, b.y, 0.22) + ny * r1 * 0.42);
      ctx.quadraticCurveTo(
        mx + nx * (ctrlR * 0.42),
        my + ny * (ctrlR * 0.42),
        lerp(a.x, b.x, 0.68) + nx * r2 * 0.32,
        lerp(a.y, b.y, 0.68) + ny * r2 * 0.32
      );
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
  }
}

export function drawJointCrease(
  ctx: CanvasRenderingContext2D,
  root: Pt,
  mid: Pt,
  end: Pt,
  radius: number,
  outlineColor: string,
  shadowColor: string,
  style: 'bareElbow' | 'fabric',
  opts?: { intensity?: number; skipOuterDimple?: boolean }
) {
  const v1x = root.x - mid.x;
  const v1y = root.y - mid.y;
  const v2x = end.x - mid.x;
  const v2y = end.y - mid.y;
  const l1 = Math.hypot(v1x, v1y) || 1;
  const l2 = Math.hypot(v2x, v2y) || 1;
  const u1x = v1x / l1;
  const u1y = v1y / l1;
  const u2x = v2x / l2;
  const u2y = v2y / l2;
  const dot = Math.max(-1, Math.min(1, u1x * u2x + u1y * u2y));

  // Only articulate creases when the joint is meaningfully flexed (< ~140 deg)
  if (dot < -0.76) return;
  const flexT = Math.min(1, (dot + 0.76) / 1.25);
  let bx = u1x + u2x;
  let by = u1y + u2y;
  const bLen = Math.hypot(bx, by);
  if (bLen < 0.05) return;
  bx /= bLen;
  by /= bLen;
  const px = -by;
  const py = bx;

  const span = radius * (0.48 + flexT * 0.24);
  const creaseIn = radius * (0.16 + flexT * 0.14);

  const intensity = opts?.intensity ?? 1;
  const skipOuter = opts?.skipOuterDimple ?? false;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Crisp inner-bend cel shadow wedge inside acute flexed joints
  ctx.fillStyle = shadowColor;
  ctx.globalAlpha = (style === 'fabric' ? 0.48 * flexT : 0.36 * flexT) * intensity;
  ctx.beginPath();
  ctx.moveTo(mid.x - px * span * 0.65, mid.y - py * span * 0.65);
  ctx.quadraticCurveTo(
    mid.x + bx * (creaseIn * 2.2),
    mid.y + by * (creaseIn * 2.2),
    mid.x + px * span * 0.65,
    mid.y + py * span * 0.65
  );
  ctx.quadraticCurveTo(
    mid.x + bx * (creaseIn * 0.4),
    mid.y + by * (creaseIn * 0.4),
    mid.x - px * span * 0.65,
    mid.y - py * span * 0.65
  );
  ctx.closePath();
  ctx.fill();

  // Subtle inner-bend cel shadow fold stroke
  ctx.strokeStyle = shadowColor;
  ctx.globalAlpha = (style === 'fabric' ? 0.70 * (0.5 + flexT * 0.5) : 0.58 * (0.5 + flexT * 0.5)) * intensity;
  ctx.lineWidth = style === 'fabric' ? 2.5 : 2.0;
  ctx.beginPath();
  ctx.moveTo(mid.x + bx * (creaseIn * 0.5) - px * span * 0.84, mid.y + by * (creaseIn * 0.5) - py * span * 0.84);
  ctx.quadraticCurveTo(
    mid.x + bx * (creaseIn * 1.5),
    mid.y + by * (creaseIn * 1.5),
    mid.x + bx * (creaseIn * 0.5) + px * span * 0.84,
    mid.y + by * (creaseIn * 0.5) + py * span * 0.84
  );
  ctx.stroke();

  // Bold comic inner joint ink line + outer tension dimple + deep flex crease tick
  ctx.strokeStyle = outlineColor;
  ctx.globalAlpha = (style === 'fabric' ? 0.92 * (0.45 + flexT * 0.55) : 0.82 * (0.45 + flexT * 0.55)) * intensity;
  ctx.lineWidth = style === 'fabric' ? 1.58 : 1.36;
  ctx.beginPath();
  ctx.moveTo(mid.x - px * span * 0.76, mid.y - py * span * 0.76);
  ctx.quadraticCurveTo(
    mid.x + bx * creaseIn,
    mid.y + by * creaseIn,
    mid.x + px * span * 0.76,
    mid.y + py * span * 0.76
  );
  ctx.stroke();

  if (!skipOuter && flexT > 0.30) {
    ctx.globalAlpha = 0.48 * flexT * intensity;
    ctx.lineWidth = 1.08;
    ctx.beginPath();
    ctx.moveTo(mid.x - bx * (radius * 0.74) - px * span * 0.30, mid.y - by * (radius * 0.74) - py * span * 0.30);
    ctx.quadraticCurveTo(
      mid.x - bx * (radius * 0.62),
      mid.y - by * (radius * 0.62),
      mid.x - bx * (radius * 0.74) + px * span * 0.30,
      mid.y - by * (radius * 0.74) + py * span * 0.30
    );
    ctx.stroke();
  }

  // Secondary short V-drape creases for flexed trousers/hoodie sleeves
  if (style === 'fabric' && flexT > 0.28) {
    ctx.globalAlpha = 0.52 * flexT * intensity;
    ctx.lineWidth = 1.12;
    ctx.beginPath();
    ctx.moveTo(mid.x - bx * (radius * 0.2) - px * span * 0.50, mid.y - by * (radius * 0.2) - py * span * 0.50);
    ctx.quadraticCurveTo(
      mid.x + bx * (creaseIn * 0.55),
      mid.y + by * (creaseIn * 0.55),
      mid.x - bx * (radius * 0.2) + px * span * 0.50,
      mid.y - by * (radius * 0.2) + py * span * 0.50
    );
    ctx.stroke();
    if (flexT > 0.45) {
      ctx.strokeStyle = shadowColor;
      ctx.globalAlpha = 0.48 * flexT * intensity;
      ctx.lineWidth = 1.44;
      ctx.beginPath();
      ctx.moveTo(mid.x + bx * (radius * 0.16) - px * span * 0.38, mid.y + by * (radius * 0.16) - py * span * 0.38);
      ctx.quadraticCurveTo(
        mid.x + bx * (creaseIn * 0.95),
        mid.y + by * (creaseIn * 0.95),
        mid.x + bx * (radius * 0.16) + px * span * 0.38,
        mid.y + by * (radius * 0.16) + py * span * 0.38
      );
      ctx.stroke();
    }
  } else if (style === 'bareElbow' && flexT > 0.52) {
    ctx.globalAlpha = 0.48 * flexT * intensity;
    ctx.lineWidth = 1.04;
    ctx.beginPath();
    ctx.moveTo(mid.x + bx * (radius * 0.22) - px * span * 0.36, mid.y + by * (radius * 0.22) - py * span * 0.36);
    ctx.quadraticCurveTo(
      mid.x + bx * (creaseIn * 1.1),
      mid.y + by * (creaseIn * 1.1),
      mid.x + bx * (radius * 0.22) + px * span * 0.36,
      mid.y + by * (radius * 0.22) + py * span * 0.36
    );
    ctx.stroke();
  }

  // Subtle sunlit outer-joint rim accent on flexed elbows/knees
  if (!skipOuter && flexT > 0.25) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = (style === 'fabric' ? 0.14 * flexT : 0.22 * flexT) * intensity;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(mid.x - bx * (radius * 0.82) - px * span * 0.24, mid.y - by * (radius * 0.82) - py * span * 0.24);
    ctx.quadraticCurveTo(
      mid.x - bx * (radius * 0.72),
      mid.y - by * (radius * 0.72),
      mid.x - bx * (radius * 0.82) + px * span * 0.24,
      mid.y - by * (radius * 0.82) + py * span * 0.24
    );
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws a crisp comic ink crease, shadow fold, and optional warm bounce anchor
 * at a wrist or ankle limb junction so hands and shoes seat cleanly onto limbs.
 */
export function drawWristAnkleAnchor(
  ctx: CanvasRenderingContext2D,
  from: Pt,
  to: Pt,
  radius: number,
  outlineColor: string,
  shadowColor: string,
  warmBounce?: string,
  kind: 'wrist' | 'ankle' = 'wrist'
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const anchorT = kind === 'wrist' ? 0.89 : 0.90;
  const ax = lerp(from.x, to.x, anchorT);
  const ay = lerp(from.y, to.y, anchorT);
  const halfSpan = radius * (kind === 'wrist' ? 0.62 : 0.68);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = shadowColor;
  ctx.globalAlpha = 0.56;
  ctx.lineWidth = kind === 'wrist' ? 1.55 : 1.75;
  ctx.beginPath();
  ctx.moveTo(ax - nx * halfSpan, ay - ny * halfSpan);
  ctx.quadraticCurveTo(ax + ux * 1.4, ay + uy * 1.4, ax + nx * halfSpan, ay + ny * halfSpan);
  ctx.stroke();

  ctx.strokeStyle = outlineColor;
  ctx.globalAlpha = 0.58;
  ctx.lineWidth = 1.08;
  ctx.beginPath();
  ctx.moveTo(ax - nx * (halfSpan * 0.78), ay - ny * (halfSpan * 0.78));
  ctx.quadraticCurveTo(ax + ux * 1.1, ay + uy * 1.1, ax + nx * (halfSpan * 0.42), ay + ny * (halfSpan * 0.42));
  ctx.stroke();

  if (warmBounce) {
    ctx.strokeStyle = warmBounce;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(ax - ux * 1.6 - nx * (halfSpan * 0.6), ay - uy * 1.6 - ny * (halfSpan * 0.6));
    ctx.lineTo(ax - ux * 1.6 + nx * (halfSpan * 0.5), ay - uy * 1.6 + ny * (halfSpan * 0.5));
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStandardSneakerShoe(
  ctx: CanvasRenderingContext2D,
  pal: CharacterPalette,
  isOutlinePass: boolean,
  pad: number,
  soleTrimColor: string,
  drawExtras?: (ctx: CanvasRenderingContext2D, pal: CharacterPalette, isNearSide?: boolean) => void,
  isNearSide = false
) {
  ctx.save();
  if (isNearSide) {
    // 3/4 forward-facing foreshortened near-side sneaker with sculpted tongue crest matching portraits
    ctx.fillStyle = isOutlinePass ? pal.outline : pal.shoe;
    ctx.beginPath();
    ctx.moveTo(-8.4 - pad, -10.8 - pad);
    ctx.quadraticCurveTo(-2.5, -12.4 - pad, 3.6 + pad, -10.8 - pad);
    ctx.quadraticCurveTo(10.6 + pad, -6.6, 11.2 + pad, -0.3);
    ctx.quadraticCurveTo(11.4 + pad, 2.0 + pad, 7.6 + pad, 2.2 + pad);
    ctx.lineTo(-6.6 - pad, 2.2 + pad);
    ctx.quadraticCurveTo(-10.0 - pad, 1.7 + pad, -9.4 - pad, -3.8);
    ctx.closePath();
    ctx.fill();

    if (!isOutlinePass) {
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.44;
      ctx.stroke();

      // Outsole with subtle toe-bumper rim & mid-sole crease
      ctx.fillStyle = soleTrimColor;
      ctx.beginPath();
      ctx.moveTo(-9.0, -2.0);
      ctx.lineTo(10.8, -1.8);
      ctx.quadraticCurveTo(10.8, 1.7, 7.6, 1.9);
      ctx.lineTo(-6.6, 1.9);
      ctx.quadraticCurveTo(-9.2, 1.5, -9.0, -2.0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.globalAlpha = 0.36;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-7.8, 0.2);
      ctx.lineTo(9.4, 0.2);
      for (const tx of [-4.2, -0.4, 3.4, 7.0]) {
        ctx.moveTo(tx, 0.5);
        ctx.lineTo(tx, 1.7);
      }
      ctx.stroke();
      ctx.strokeStyle = pal.warmBounce ?? '#FFF1DC';
      ctx.globalAlpha = pal.warmBounce ? 0.34 : 0.24;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-6.2, -1.3);
      ctx.lineTo(8.8, -1.2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.42;
      ctx.beginPath();
      ctx.moveTo(-9.2, -2.0);
      ctx.lineTo(11.2, -1.8);
      ctx.quadraticCurveTo(11.2, 1.8, 7.6, 2.0);
      ctx.lineTo(-6.6, 2.0);
      ctx.quadraticCurveTo(-9.4, 1.6, -9.2, -2.0);
      ctx.closePath();
      ctx.stroke();

      // Tongue crest vivid rim specular & collar side-panel lines
      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.12;
      ctx.beginPath();
      ctx.moveTo(-6.2, -9.8);
      ctx.quadraticCurveTo(-2.4, -11.0, 1.8, -9.8);
      ctx.stroke();

      ctx.strokeStyle = pal.outline;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-4.8, -10.0);
      ctx.lineTo(-5.8, -2.2);
      ctx.moveTo(4.2, -9.4);
      ctx.lineTo(6.0, -2.2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.strokeStyle = '#5B4636';
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-3.4, -7.8);
      ctx.lineTo(2.4, -7.8);
      ctx.moveTo(-3.8, -5.8);
      ctx.lineTo(3.0, -5.8);
      ctx.moveTo(-4.0, -3.8);
      ctx.lineTo(3.6, -3.8);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.58;
      for (const [ex, ey] of [[-4.1, -7.8], [3.1, -7.8], [-4.5, -5.8], [3.7, -5.8], [-4.7, -3.8], [4.3, -3.8]]) {
        ctx.beginPath();
        ctx.arc(ex, ey, 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.lineCap = 'butt';

      drawExtras?.(ctx, pal, true);
    }

    ctx.restore();
    return;
  }

  ctx.fillStyle = isOutlinePass ? pal.outline : pal.shoe;
  ctx.beginPath();
  ctx.moveTo(-8.2 - pad, -10.2 - pad);
  ctx.lineTo(5.2 + pad, -10.0 - pad);
  ctx.quadraticCurveTo(18.5 + pad, -7.2, 18.8 + pad, -0.4);
  ctx.quadraticCurveTo(18.8 + pad, 1.6 + pad, 15.2 + pad, 1.8 + pad);
  ctx.lineTo(-8.4 - pad, 1.8 + pad);
  ctx.quadraticCurveTo(-9.8 - pad, 1.4 + pad, -9.2 - pad, -3.5);
  ctx.closePath();
  ctx.fill();

  if (!isOutlinePass) {
    // Subtle heel counter cel shadow wedge & upper collar rim-light
    ctx.fillStyle = pal.outline;
    ctx.globalAlpha = 0.08;
    ctx.beginPath();
    ctx.moveTo(-8.2, -10.0);
    ctx.lineTo(-4.0, -9.8);
    ctx.quadraticCurveTo(-2.6, -5.2, -5.4, -2.1);
    ctx.lineTo(-8.8, -2.1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-7.0, -9.2);
    ctx.lineTo(4.2, -9.1);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.36;
    ctx.beginPath();
    ctx.moveTo(-8.2, -10.2);
    ctx.lineTo(5.2, -10.0);
    ctx.quadraticCurveTo(18.5, -7.2, 18.8, -0.4);
    ctx.quadraticCurveTo(18.8, 1.6, 15.2, 1.8);
    ctx.lineTo(-8.4, 1.8);
    ctx.quadraticCurveTo(-9.8, 1.4, -9.2, -3.5);
    ctx.closePath();
    ctx.stroke();

    // Subtle heel counter & toe-cap panel curves matching portrait sneakers
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-4.0, -9.8);
    ctx.quadraticCurveTo(-2.5, -5.2, -5.5, -2.0);
    ctx.moveTo(11.0, -7.4);
    ctx.quadraticCurveTo(12.2, -4.6, 11.4, -2.0);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Slim contoured sneaker outsole with mid-sole welt bevel
    ctx.fillStyle = soleTrimColor;
    ctx.beginPath();
    ctx.moveTo(-8.6, -2.1);
    ctx.lineTo(18.2, -1.9);
    ctx.quadraticCurveTo(18.2, 1.5, 15.2, 1.6);
    ctx.lineTo(-8.2, 1.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.30;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-7.2, 0.0);
    ctx.lineTo(16.6, 0.0);
    for (const tx of [-3.6, 1.4, 6.4, 11.4]) {
      ctx.moveTo(tx, 0.3);
      ctx.lineTo(tx, 1.4);
    }
    ctx.stroke();
    ctx.strokeStyle = pal.warmBounce ?? '#FFF1DC';
    ctx.globalAlpha = pal.warmBounce ? 0.32 : 0.22;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-6.4, -1.4);
    ctx.lineTo(16.2, -1.3);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.36;
    ctx.beginPath();
    ctx.moveTo(-8.6, -2.1);
    ctx.lineTo(18.2, -1.9);
    ctx.stroke();

    // Laces
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(3.2, -8.5);
    ctx.lineTo(7.4, -7.5);
    ctx.moveTo(6.0, -6.4);
    ctx.lineTo(10.2, -5.4);
    ctx.stroke();

    drawExtras?.(ctx, pal, false);
  }

  ctx.restore();
}

export function drawNeck(
  ctx: CanvasRenderingContext2D,
  neckW: number,
  headScale: number,
  chest: Pt,
  headPos: Pt,
  pal: CharacterPalette,
  isOutlinePass: boolean,
  extraPad: number
) {
  const pad = isOutlinePass ? extraPad : 0;
  drawTaperedSegment(
    ctx,
    { x: chest.x, y: chest.y + 4 },
    { x: headPos.x - 1, y: headPos.y + 6.8 * headScale },
    neckW + pad,
    neckW * 0.88 + pad,
    isOutlinePass ? pal.outline : pal.skin,
    isOutlinePass ? undefined : pal.skinShadow,
    pal.outline,
    !isOutlinePass,
    false,
    'none',
    0,
    isOutlinePass ? undefined : pal.skinHighlight,
    isOutlinePass ? undefined : pal.skinDeepShadow,
    isOutlinePass ? undefined : pal.warmBounce
  );
  if (!isOutlinePass) {
    // Two-tone sculpted sub-jaw cast shadow wedge + sternocleidomastoid & collarbone transition
    ctx.fillStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.beginPath();
    ctx.ellipse(
      headPos.x - 0.5,
      headPos.y + 8.6 * headScale,
      neckW * 0.88,
      3.7 * headScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.ellipse(
      headPos.x - 0.5,
      headPos.y + 10.6 * headScale,
      neckW * 0.76,
      2.7 * headScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Sunlit front-neck cel column & crisp sternocleidomastoid comic ink line
    ctx.fillStyle = pal.skinHighlight;
    ctx.globalAlpha = 0.56;
    ctx.beginPath();
    ctx.moveTo(headPos.x + neckW * 0.18, headPos.y + 11.4 * headScale);
    ctx.quadraticCurveTo(
      (headPos.x + chest.x) * 0.5 + neckW * 0.46,
      (headPos.y + chest.y) * 0.5 + 2.0,
      chest.x + neckW * 0.72,
      chest.y + 1.8
    );
    ctx.lineTo(chest.x + neckW * 0.36, chest.y + 2.0);
    ctx.quadraticCurveTo(
      (headPos.x + chest.x) * 0.5 + neckW * 0.20,
      (headPos.y + chest.y) * 0.5 + 2.2,
      headPos.x + neckW * 0.08,
      headPos.y + 11.6 * headScale
    );
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.skinHighlight;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 1.12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(headPos.x + neckW * 0.44, headPos.y + 11.6 * headScale);
    ctx.quadraticCurveTo(
      (headPos.x + chest.x) * 0.5 + neckW * 0.54,
      (headPos.y + chest.y) * 0.5 + 2.5,
      chest.x + neckW * 0.60,
      chest.y + 1.5
    );
    ctx.stroke();

    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.54;
    ctx.lineWidth = 1.24;
    ctx.beginPath();
    ctx.moveTo(headPos.x - neckW * 0.22, headPos.y + 10.2 * headScale);
    ctx.quadraticCurveTo(
      (headPos.x + chest.x) * 0.5 + 1.5,
      (headPos.y + chest.y) * 0.5 + 3,
      chest.x + neckW * 0.18,
      chest.y + 2
    );
    ctx.stroke();
    // Subtle suprasternal hollow notch near collarbone center
    ctx.fillStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.ellipse(chest.x + neckW * 0.10, chest.y + 0.6, neckW * 0.24, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
  }
}

export interface EyeRenderOptions {
  tilt?: number;
  almond?: boolean;
  irisRingColor?: string;
  irisBounceColor?: string;
  upperLidWeight?: number;
  lowerLidWeight?: number;
  catchlightScale?: number;
}

export function drawSingleEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  pal: CharacterPalette,
  hurt: boolean,
  largeOutline: boolean,
  squint = 0,
  opts?: EyeRenderOptions
) {
  const effRy = hurt ? 1.55 : ry;
  const tilt = opts?.tilt ?? 0;
  const almond = opts?.almond ?? true;

  ctx.save();
  ctx.translate(x, y);
  if (tilt !== 0) ctx.rotate(tilt);

  // Sclera trace (almond arcade eye vs rounded)
  const traceSclera = () => {
    ctx.beginPath();
    if (almond && !hurt) {
      ctx.moveTo(-rx * 1.04, effRy * 0.12);
      ctx.quadraticCurveTo(-rx * 0.25, -effRy * 1.16, rx * 1.02, -effRy * 0.22);
      ctx.quadraticCurveTo(rx * 0.3, effRy * 1.12, -rx * 1.04, effRy * 0.12);
      ctx.closePath();
    } else {
      ctx.ellipse(0, 0, rx, effRy, 0, 0, Math.PI * 2);
    }
  };

  traceSclera();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  if (!hurt) {
    ctx.save();
    traceSclera();
    ctx.clip();

    // Crisp subtle upper sclera shadow band under eyelid (keeps white sclera vivid on narrower eyes)
    ctx.fillStyle = '#DCE5F0';
    ctx.globalAlpha = 0.74;
    ctx.fillRect(-rx * 1.2, -effRy * 1.20, rx * 2.4, effRy * 0.32);
    ctx.globalAlpha = 1;

    const irisR = Math.min(rx * 0.66, effRy * 0.94);
    const irisX = rx * 0.14;
    const irisY = 0.05;
    const catchScale = opts?.catchlightScale ?? 1;

    // Outer dark iris ring + inner iris fill + crisp pupil + portrait catchlights
    ctx.fillStyle = opts?.irisRingColor ?? pal.outline;
    ctx.beginPath();
    ctx.arc(irisX, irisY, irisR + 0.42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.eyeColor;
    ctx.beginPath();
    ctx.arc(irisX, irisY, Math.max(0.85, irisR - 0.28), 0, Math.PI * 2);
    ctx.fill();

    // Deep upper-iris shadow crescent for illustrated comic eye depth
    ctx.fillStyle = 'rgba(10, 14, 24, 0.48)';
    ctx.beginPath();
    ctx.arc(irisX, irisY - irisR * 0.12, Math.max(0.8, irisR - 0.28), Math.PI * 1.03, Math.PI * 1.97);
    ctx.closePath();
    ctx.fill();

    // Per-fighter lower-iris bounce glow crescent matching portrait irises
    if (opts?.irisBounceColor) {
      ctx.strokeStyle = opts.irisBounceColor;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = Math.max(0.80, irisR * 0.36);
      ctx.beginPath();
      ctx.arc(irisX, irisY + irisR * 0.12, Math.max(0.65, irisR * 0.56), 0.22, Math.PI - 0.22);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = '#0D1322';
    ctx.beginPath();
    ctx.arc(irisX + 0.10, irisY, irisR * 0.46, 0, Math.PI * 2);
    ctx.fill();

    // Crisp upper-left portrait eye catchlight
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(
      irisX - irisR * 0.30,
      irisY - irisR * 0.36,
      Math.max(0.82, irisR * 0.36 * catchScale),
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Secondary tiny lower-right iris sparkle dot + specular crescent
    ctx.beginPath();
    ctx.arc(
      irisX + irisR * 0.26,
      irisY + irisR * 0.26,
      Math.max(0.44, irisR * 0.15 * catchScale),
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(irisX, irisY, irisR * 0.72, 0.42, 1.75);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Subtle medial corner tear-duct highlight glint for crisp portrait eye life
    ctx.fillStyle = '#FFF6EB';
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(-rx * 0.76, effRy * 0.1, Math.max(0.42, rx * 0.14), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  // Optional fierce upper-lid shade
  if (!hurt && squint > 0) {
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.moveTo(-rx - 0.3, -effRy * 0.12);
    ctx.quadraticCurveTo(0, -effRy * (1.06 - squint * 0.6), rx + 0.3, -effRy * 0.02);
    ctx.lineTo(rx + 0.3, -effRy * 1.25);
    ctx.lineTo(-rx - 0.3, -effRy * 1.25);
    ctx.closePath();
    ctx.fill();
  }

  // Bold tapered upper lid + clean lower contour matching comic portrait linework
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = (opts?.upperLidWeight ?? (largeOutline ? 1.86 : 1.62)) + 0.18;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (almond && !hurt) {
    ctx.moveTo(-rx * 1.14, effRy * 0.14);
    ctx.quadraticCurveTo(-rx * 0.25, -effRy * 1.20, rx * 1.08, -effRy * 0.24);
  } else if (hurt) {
    // Tight comic-book impact squeeze arch + tense inward chevron pinch for hitstun/knockdown
    ctx.moveTo(-rx * 1.08, -0.4);
    ctx.quadraticCurveTo(0, -effRy * 1.02, rx * 1.08, -0.2);
  } else {
    ctx.ellipse(0, 0, rx, effRy, 0, Math.PI * 1.03, Math.PI * 1.97);
  }
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = hurt ? 0.88 : 0.60;
  ctx.lineWidth = opts?.lowerLidWeight ?? (hurt ? 1.24 : 0.96);
  ctx.beginPath();
  if (almond && !hurt) {
    ctx.moveTo(-rx * 0.92, effRy * 0.2);
    ctx.quadraticCurveTo(rx * 0.25, effRy * 1.08, rx * 0.95, effRy * 0.08);
  } else if (hurt) {
    ctx.moveTo(-rx * 0.98, 0.75);
    ctx.quadraticCurveTo(0, effRy * 0.96, rx * 0.98, 0.70);
  } else {
    ctx.ellipse(0, 0, rx, effRy, 0, Math.PI * 0.1, Math.PI * 0.9);
  }
  ctx.stroke();

  // Expressive under-eye tension tick when hurt or squinting fiercely
  if (hurt || squint >= 0.22) {
    ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.globalAlpha = hurt ? 0.80 : 0.50;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.62, effRy + 1.15);
    ctx.quadraticCurveTo(0, effRy + (hurt ? 1.95 : 1.35), rx * 0.65, effRy + 1.05);
    ctx.stroke();
  }

  // Subtle upper eyelid socket crease above sclera for expressive comic portrait depth
  if (!hurt) {
    ctx.strokeStyle = pal.skinDeepShadow ?? pal.skinShadow;
    ctx.globalAlpha = 0.46;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.74, -effRy * 0.68);
    ctx.quadraticCurveTo(-rx * 0.08, -effRy * 1.52, rx * 0.78, -effRy * 0.72);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

export function drawDefaultNose(ctx: CanvasRenderingContext2D) {
  ctx.moveTo(8.5, -1.2);
  ctx.lineTo(11.0, 3.2);
  ctx.lineTo(7.8, 4.2);
  ctx.moveTo(6.2, 3.4);
  ctx.quadraticCurveTo(7.0, 4.0, 7.7, 3.6);
}

export function drawSmear(
  ctx: CanvasRenderingContext2D,
  smear: NonNullable<CharacterPose['smear']>,
  accentColor: string
) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.translate(smear.x, smear.y);
  ctx.rotate(smear.angle);
  const alpha = Math.min(0.95, 0.86 * smear.intensity);
  const r = smear.radius;

  if (smear.kind === 'punch' || smear.kind === 'upper') {
    // Crisp multi-layer cel speed-wedge + sharp comic burst core + motion needles
    ctx.globalAlpha = alpha * 0.42;
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(-r * 1.15, -r * 0.36);
    ctx.quadraticCurveTo(r * 0.15, -r * 0.46, r * 0.92, 0);
    ctx.quadraticCurveTo(r * 0.15, r * 0.46, -r * 1.15, r * 0.36);
    ctx.quadraticCurveTo(-r * 0.55, 0, -r * 1.15, -r * 0.36);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = alpha * 0.76;
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(-r * 0.76, -r * 0.24);
    ctx.quadraticCurveTo(r * 0.22, -r * 0.30, r * 0.82, 0);
    ctx.quadraticCurveTo(r * 0.22, r * 0.30, -r * 0.76, r * 0.24);
    ctx.quadraticCurveTo(-r * 0.28, 0, -r * 0.76, -r * 0.24);
    ctx.closePath();
    ctx.fill();

    // Crisp white cel core spear
    ctx.globalAlpha = alpha * 0.94;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.11);
    ctx.quadraticCurveTo(r * 0.25, -r * 0.14, r * 0.70, 0);
    ctx.quadraticCurveTo(r * 0.25, r * 0.14, -r * 0.42, r * 0.11);
    ctx.closePath();
    ctx.fill();

    // Comic speed-streak whiskers & crisp impact shards trailing behind impact
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = alpha * 0.88;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.moveTo(-r * 1.24, -r * 0.23);
    ctx.lineTo(-r * 0.22, -r * 0.17);
    ctx.moveTo(-r * 1.10, r * 0.21);
    ctx.lineTo(-r * 0.18, r * 0.16);
    ctx.stroke();

    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = alpha * 0.82;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(-r * 1.38, 0);
    ctx.lineTo(-r * 0.40, 0);
    ctx.moveTo(r * 0.46, -r * 0.22);
    ctx.lineTo(r * 0.96, -r * 0.34);
    ctx.moveTo(r * 0.46, r * 0.22);
    ctx.lineTo(r * 0.96, r * 0.34);
    ctx.stroke();

    // Bold comic ink leading-tip contour for high-speed impact snap
    ctx.strokeStyle = '#1E0D19';
    ctx.globalAlpha = alpha * 0.56;
    ctx.lineWidth = 1.30;
    ctx.beginPath();
    ctx.moveTo(-r * 0.32, -r * 0.27);
    ctx.quadraticCurveTo(r * 0.32, -r * 0.30, r * 0.88, 0);
    ctx.quadraticCurveTo(r * 0.32, r * 0.30, -r * 0.32, r * 0.27);
    ctx.stroke();
  } else if (smear.kind === 'kick' || smear.kind === 'flurry') {
    // Tapered cel-shaded crescent slash arcs + bright leading blade + comic ink accent edge
    const drawTaperedArc = (ox: number, oy: number, rad: number, a0: number, a1: number, maxW: number, color: string, aMul: number) => {
      const steps = 10;
      ctx.globalAlpha = alpha * aMul;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const a = a0 + (a1 - a0) * u;
        const w = Math.sin(u * Math.PI) * maxW;
        const px = ox + Math.cos(a) * (rad + w * 0.55);
        const py = oy + Math.sin(a) * (rad + w * 0.55);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let i = steps; i >= 0; i--) {
        const u = i / steps;
        const a = a0 + (a1 - a0) * u;
        const w = Math.sin(u * Math.PI) * maxW;
        const px = ox + Math.cos(a) * (rad - w * 0.45);
        const py = oy + Math.sin(a) * (rad - w * 0.45);
        ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };

    drawTaperedArc(-14, 0, r, -0.82, 0.82, 8.2, accentColor, 0.82);
    drawTaperedArc(-12, 0, r - 1.4, -0.68, 0.68, 3.8, '#FFFFFF', 0.96);

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1E0D19';
    ctx.globalAlpha = alpha * 0.54;
    ctx.lineWidth = 1.28;
    ctx.beginPath();
    ctx.arc(-14, 0, r + 4.1, -0.70, 0.70);
    ctx.stroke();

    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = alpha * 0.68;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.arc(-18, 0, r + 5.6, -0.90, 0.36);
    ctx.stroke();

    // Subtle crisp leading-arc kick sparks
    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = alpha * 0.85;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-14 + Math.cos(-0.62) * (r + 5), Math.sin(-0.62) * (r + 5));
    ctx.lineTo(-14 + Math.cos(-0.46) * (r + 11), Math.sin(-0.46) * (r + 11));
    ctx.moveTo(-14 + Math.cos(0.46) * (r + 5), Math.sin(0.46) * (r + 5));
    ctx.lineTo(-14 + Math.cos(0.62) * (r + 10), Math.sin(0.62) * (r + 10));
    ctx.stroke();

    if (smear.kind === 'flurry') {
      drawTaperedArc(-6, -13, r * 0.76, -0.60, 0.60, 5.0, accentColor, 0.74);
      drawTaperedArc(-5, -13, r * 0.74, -0.46, 0.46, 2.2, '#FFFFFF', 0.92);
      drawTaperedArc(-6, 13, r * 0.76, -0.60, 0.60, 5.0, accentColor, 0.74);
      drawTaperedArc(-5, 13, r * 0.74, -0.46, 0.46, 2.2, '#FFFFFF', 0.92);
      ctx.strokeStyle = '#1E0D19';
      ctx.globalAlpha = alpha * 0.42;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(-6, -13, r * 0.76 + 2.4, -0.52, 0.52);
      ctx.arc(-6, 13, r * 0.76 + 2.4, -0.52, 0.52);
      ctx.stroke();
    }
  } else if (smear.kind === 'slam') {
    // Crisp cel shockwave ellipse + radiating ground/impact burst shards + dark comic outer rim
    ctx.globalAlpha = alpha * 0.48;
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha * 0.92;
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.88, r * 0.40, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#1E0D19';
    ctx.globalAlpha = alpha * 0.56;
    ctx.lineWidth = 1.28;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.97, r * 0.46, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.95;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.68, r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineCap = 'round';
    for (const rayAng of [-2.4, -1.7, -1.0, -0.35, 0.35, 2.75]) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rayAng) * r * 0.44, Math.sin(rayAng) * r * 0.28);
      ctx.lineTo(Math.cos(rayAng) * r * 1.16, Math.sin(rayAng) * r * 0.66);
      ctx.stroke();
    }
  } else {
    // 'wave' or 'aura': crisp dual-ring cel energy ripple + core flash + directional sparks + comic contour ring
    ctx.globalAlpha = alpha * 0.40;
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha * 0.90;
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#1E0D19';
    ctx.globalAlpha = alpha * 0.50;
    ctx.lineWidth = 1.28;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.95, -1.5, 1.5);
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.96;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, -1.25, 1.55);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = alpha * 0.90;
    ctx.beginPath();
    ctx.arc(r * 0.08, 0, r * 0.30, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = alpha * 0.80;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-r * 0.96, -r * 0.28);
    ctx.lineTo(-r * 0.56, -r * 0.22);
    ctx.moveTo(-r * 0.96, r * 0.28);
    ctx.lineTo(-r * 0.56, r * 0.22);
    ctx.stroke();
  }

  ctx.restore();
}
