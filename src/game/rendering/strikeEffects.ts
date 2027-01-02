import { STRIKE_STYLES } from '../strikeStyles';
import type { CharacterId, HitsparkParticle, VisualEffect } from '../types';

// Local coordinates point into the defender. Taper both ends to keep the
// silhouette crisp even when the camera is zoomed out.
function crescent(ctx: CanvasRenderingContext2D, length: number, bow: number, width: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -length);
  ctx.quadraticCurveTo(bow, 0, 0, length);
  ctx.quadraticCurveTo(bow - 2 * width, 0, 0, -length);
  ctx.fill();
}

export function drawGuard(ctx: CanvasRenderingContext2D, fx: VisualEffect) {
  const p = fx.frame / fx.maxFrames;
  const perfect = fx.perfectBlock;
  const scale = (fx.scale ?? 1) * (0.67 + 0.42 * (1 - (1 - p) ** 5));
  ctx.scale(fx.facing * scale, scale);
  ctx.translate(16 - 13 * p, 0);
  ctx.globalAlpha = 0.34 * (1 - p);
  crescent(ctx, 47, -40, -31, perfect ? fx.color : '#218AFF');
  ctx.globalAlpha = 1 - p * p;
  crescent(ctx, 52, -46, -12, perfect ? '#007769' : '#12469E');
  crescent(ctx, 50, -44, -9, perfect ? fx.color : '#36CDFF');
  crescent(ctx, 47, -42, -4, '#F3FFFF');
  if (perfect) {
    ctx.globalAlpha = 1 - p;
    const r = 27 + 40 * p;
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 4 - 3 * p;
    ctx.beginPath();
    ctx.moveTo(-20, -r);
    ctx.lineTo(-20 + r * 0.7, 0);
    ctx.lineTo(-20, r);
    ctx.lineTo(-20 - r * 0.7, 0);
    ctx.closePath();
    ctx.stroke();
    crescent(ctx, 60, -72, -5, '#DFFFF6');
  }
  ctx.translate(-8 - p * 11, 0);
  ctx.globalAlpha = 0.9 * (1 - p);
  crescent(ctx, 35, -35, -2.5, '#A0F9FF');
}

export function drawSwingWake(ctx: CanvasRenderingContext2D, fx: VisualEffect) {
  const p = fx.frame / fx.maxFrames;
  const scale = fx.scale ?? 1;
  ctx.scale(fx.facing * scale, scale);
  ctx.translate(15 * p, 0);
  ctx.globalAlpha = 0.82 * (1 - p);
  if (fx.kind === 'kickWake') {
    ctx.rotate(0.55 + p * 0.22);
    ctx.translate(-20, 0);
    crescent(ctx, 46, 42, 3, fx.color);
    ctx.translate(6, -9);
    crescent(ctx, 25, 36, 1.5, fx.color);
  } else {
    ctx.rotate(Math.PI / 2);
    ctx.translate(-8, 26);
    crescent(ctx, 34, -5, 3.5, fx.color);
    ctx.translate(16, 7);
    crescent(ctx, 25, 4, 2.5, fx.color);
  }
}

// Uneven, off-axis points make the punch read as a forward blow.
function burst(ctx: CanvasRenderingContext2D, size: number, color: string) {
  ctx.save();
  ctx.scale(size, size);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(1.42, -0.18);
  ctx.lineTo(0.46, 0.12);
  ctx.lineTo(0.89, 0.66);
  ctx.lineTo(0.2, 0.33);
  ctx.lineTo(0.06, 0.98);
  ctx.lineTo(-0.15, 0.31);
  ctx.lineTo(-0.65, 0.54);
  ctx.lineTo(-0.32, 0.12);
  ctx.lineTo(-1.12, -0.05);
  ctx.lineTo(-0.25, -0.17);
  ctx.lineTo(-0.52, -0.84);
  ctx.lineTo(0.04, -0.35);
  ctx.lineTo(0.57, -1.01);
  ctx.lineTo(0.36, -0.31);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// These accents open outward while the main punch or kick contracts.
// Use the particle clock so a paused frame never flickers.
function drawSignature(ctx: CanvasRenderingContext2D, id: CharacterId, radius: number, p: number) {
  const style = STRIKE_STYLES[id];
  ctx.save();
  ctx.scale(radius, radius);
  ctx.globalAlpha = 1 - p;
  ctx.lineJoin = 'bevel';
  switch (id) {
    case 'soy': {
      // Forking arcs snap between two bends as the charge dissipates.
      const bend = 0.18 + 0.09 * Math.sin(p * 18);
      for (const angle of [-0.78, 0.64, 2.86]) {
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(0.18, 0);
        ctx.lineTo(0.92, -bend);
        ctx.lineTo(0.78, 0.06);
        ctx.lineTo(1.43, -0.1);
        ctx.lineTo(1.32, 0.12);
        ctx.lineTo(1.61, -bend);
        ctx.strokeStyle = style.rim;
        ctx.lineWidth = 0.13;
        ctx.stroke();
        ctx.strokeStyle = style.secondary;
        ctx.lineWidth = 0.075;
        ctx.stroke();
        ctx.strokeStyle = style.core;
        ctx.lineWidth = 0.032;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'damian': {
      // Split the pressure front into short, uneven tongues of flame.
      ctx.rotate(-0.15 * p);
      for (const angle of [-1.35, -0.52, 0.18, 1.14, 2.44]) {
        ctx.save();
        ctx.rotate(angle);
        ctx.scale(angle < 0 ? 1.18 : 0.94, 1);
        ctx.beginPath();
        ctx.moveTo(0.26, -0.21);
        ctx.lineTo(0.97, -0.3);
        ctx.lineTo(0.81, -0.14);
        ctx.lineTo(1.48, -0.24);
        ctx.lineTo(0.98, 0.03);
        ctx.lineTo(1.12, 0.08);
        ctx.lineTo(0.31, 0.21);
        ctx.closePath();
        ctx.fillStyle = style.primary;
        ctx.fill();
        ctx.strokeStyle = style.rim;
        ctx.lineWidth = 0.04;
        ctx.stroke();
        ctx.fillStyle = style.secondary;
        ctx.beginPath();
        ctx.moveTo(0.28, -0.09);
        ctx.lineTo(1.16, -0.15);
        ctx.lineTo(0.31, 0.14);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'dylan': {
      // Two trailing edges sweep around the same tilted disc.
      ctx.rotate(-0.33 + p * 0.25);
      for (let i = 0; i < 2; i++) {
        const start = p * 4 + i * Math.PI;
        ctx.beginPath();
        ctx.ellipse(0, 0, 1.52, 0.58, 0, start, start + 2.5);
        ctx.strokeStyle = style.rim;
        ctx.lineWidth = 0.17;
        ctx.stroke();
        ctx.strokeStyle = style.primary;
        ctx.lineWidth = 0.1;
        ctx.stroke();
        ctx.strokeStyle = style.secondary;
        ctx.lineWidth = 0.045;
        ctx.stroke();
      }
      break;
    }
    case 'lorena': {
      ctx.rotate(-0.88 + 1.3 * p);
      for (let i = 0; i < 2; i++) {
        ctx.rotate(Math.PI);
        ctx.save();
        ctx.translate(0.26, 0);
        crescent(ctx, 1.48, 1.88, 0.24, style.rim);
        crescent(ctx, 1.45, 1.84, 0.19, style.secondary);
        crescent(ctx, 1.3, 1.73, 0.07, style.core);
        ctx.restore();
      }
      break;
    }
  }
  ctx.restore();
}

export function drawStrikeShard(ctx: CanvasRenderingContext2D, sp: HitsparkParticle, id: CharacterId) {
  const p = sp.frame / sp.maxFrames;
  const style = STRIKE_STYLES[id];
  ctx.globalAlpha = 1 - p * p;
  ctx.rotate(sp.angle);
  ctx.scale(sp.length * (1 - 0.4 * p), sp.size * (1 - 0.5 * p));
  ctx.fillStyle = sp.color;
  ctx.strokeStyle = style.rim;
  ctx.lineWidth = 0.2;
  ctx.lineJoin = 'bevel';
  ctx.beginPath();
  switch (id) {
    case 'soy':
      ctx.moveTo(-1.4, 0.65);
      ctx.lineTo(0.1, -1);
      ctx.lineTo(0, -0.12);
      ctx.lineTo(1.4, -0.65);
      ctx.lineTo(-0.1, 1);
      ctx.lineTo(0, 0.12);
      break;
    case 'damian':
      ctx.fillStyle = '#53242C';
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 0.33;
      ctx.moveTo(-0.9, 0.5);
      ctx.lineTo(-0.45, -1.2);
      ctx.lineTo(0.75, -0.88);
      ctx.lineTo(1, 0.24);
      ctx.lineTo(0.13, 1.15);
      break;
    case 'dylan':
      ctx.moveTo(-1.4, 0.64);
      ctx.lineTo(-0.4, -0.64);
      ctx.lineTo(1.4, -0.64);
      ctx.lineTo(0.4, 0.64);
      break;
    case 'lorena':
      ctx.moveTo(-1.45, 0);
      ctx.quadraticCurveTo(0, -0.25, 0, -1.9);
      ctx.quadraticCurveTo(0, -0.25, 1.45, 0);
      ctx.quadraticCurveTo(0, 0.25, 0, 1.9);
      ctx.quadraticCurveTo(0, 0.25, -1.45, 0);
      break;
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function drawStrike(ctx: CanvasRenderingContext2D, sp: HitsparkParticle, id: CharacterId) {
  const style = STRIKE_STYLES[id];
  const p = sp.frame / sp.maxFrames;
  const size = sp.length * (p < 0.2 ? 0.72 + 1.6 * p : 1.04 - (p - 0.2) * 0.62);
  ctx.scale(Math.cos(sp.angle), 1);
  if (sp.tier !== 'light') {
    drawSignature(ctx, id, sp.length * (0.7 + 0.65 * (1 - (1 - p) ** 3)), p);
  }
  ctx.globalAlpha = 1 - p ** 2;
  if (sp.strike === 'kick') {
    ctx.rotate(0.63 + p * 0.38);
    ctx.translate(-size * 0.5, 0);
    crescent(ctx, size * 1.62, size * 1.5, size * 0.65, style.rim);
    crescent(ctx, size * 1.58, size * 1.44, size * 0.57, sp.color);
    crescent(ctx, size * 1.48, size * 1.31, size * 0.41, style.secondary);
    crescent(ctx, size * 1.32, size * 1.21, size * 0.26, sp.coreColor);
    ctx.translate(size * 0.78, -size * 0.32);
    crescent(ctx, size, size * 0.52, size * 0.08, style.secondary);
    ctx.translate(-size * 0.28, size * 0.32);
    burst(ctx, size * 0.5, sp.coreColor);
  } else {
    burst(ctx, size * 1.08, style.rim);
    burst(ctx, size, sp.color);
    burst(ctx, size * 0.82, style.secondary);
    burst(ctx, size * 0.59, sp.coreColor);
  }
}
