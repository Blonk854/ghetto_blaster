import type { CollisionVisual, HitsparkParticle, ShotVisual } from '../types';

type Context = CanvasRenderingContext2D;
const PI = Math.PI;

function glow(ctx: Context, radius: number, color: string) {
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  light.addColorStop(0, '#FFFFFF');
  light.addColorStop(0.24, color);
  light.addColorStop(1, color + '00');
  ctx.fillStyle = light;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
}

// Each half points out from the collision seam. The wave tears into hooks,
// the ki orb opens into petals and the disc leaves a segmented rotor.
function drawHalf(ctx: Context, shot: ShotVisual, t: number) {
  const rim = shot.kind === 'wave' ? '#006255' : shot.kind === 'ki' ? '#9E165B' : '#8A3217';
  const count = shot.kind === 'disc' ? 5 : 7;
  for (let i = 0; i < count; i++) {
    ctx.save();
    const variation = (i * 5 % 7) / 7;
    ctx.rotate(PI * ((i + 0.5) / count - 0.5) + (variation - 0.5) * t * 0.65);
    const reach = (i % 2 ? 40 : 54) + variation * 19;
    ctx.translate((27 + 42 * variation) * t * t, 0);
    const size = (0.63 + 0.47 * Math.sin(PI * Math.min(1, 1.4 * t))) * (1 - 0.58 * t);
    ctx.scale(size, size);
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.6;
    ctx.fillStyle = shot.color;
    ctx.beginPath();
    if (shot.kind === 'disc') {
      const radius = 24 + 25 * t;
      ctx.arc(0, 0, radius, -0.26, 0.26);
      ctx.arc(0, 0, radius - 11, 0.24, -0.24, true);
    } else if (shot.kind === 'ki') {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(18, -7, reach * 0.73, -19, reach, 0);
      ctx.quadraticCurveTo(reach * 0.55, 15, 0, 0);
    } else {
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(26, -9, reach, -12);
      ctx.lineTo(reach * 0.52, 0);
      ctx.lineTo(reach * 0.69, 2);
      ctx.quadraticCurveTo(28, 14, 0, 0);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (shot.kind === 'disc') {
      ctx.strokeStyle = shot.coreColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 21 + 25 * t, -0.23, 0.22);
      ctx.stroke();
    } else {
      ctx.fillStyle = i % 2 ? shot.secondaryColor ?? shot.coreColor : shot.coreColor;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(reach * 0.77, shot.kind === 'wave' ? -8 : -1);
      ctx.lineTo(0, 6);
      ctx.fill();
    }
    ctx.restore();
  }
}

function polygon(ctx: Context, radius: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    ctx.lineTo(Math.cos(i * PI / 3) * radius, Math.sin(i * PI / 3) * radius);
  }
  ctx.closePath();
}

// Glancing blows light one plate. A heavier contact ripples out through
// the neighbouring plates before the barge resumes.
function drawArmor(ctx: Context, heavy: boolean, t: number) {
  ctx.save();
  const scale = (heavy ? 1.12 : 0.8) * (1 - 0.33 * (1 - t) ** 5);
  ctx.scale(0.7 * scale, scale);
  ctx.rotate(-0.16);
  if (heavy) {
    ctx.save();
    ctx.globalAlpha *= 0.78 * Math.sin(PI * Math.min(1, t * 1.35));
    for (let i = 0; i < 6; i++) {
      ctx.rotate(PI / 3);
      ctx.save();
      ctx.translate(0, 43 + 15 * t);
      polygon(ctx, 23);
      ctx.fillStyle = '#FF970C66';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFE988';
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  const metal = ctx.createLinearGradient(-12, -26, 14, 26);
  metal.addColorStop(0, '#FFFFDF');
  metal.addColorStop(0.38, '#FFB60A');
  metal.addColorStop(0.48, '#D36000');
  metal.addColorStop(0.54, '#FFED78');
  metal.addColorStop(1, '#FF9500');
  polygon(ctx, 28);
  ctx.fillStyle = '#8F3906AB';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#63240F';
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = metal;
  ctx.stroke();
  polygon(ctx, 22);
  ctx.strokeStyle = '#FFF9C9';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawCollisionFlare(ctx: Context, sp: HitsparkParticle, fx: CollisionVisual) {
  const t = sp.frame / sp.maxFrames;
  const clash = fx.kind === 'clash';
  const guard = sp.tier === 'block';
  const size = sp.tier === 'special' ? sp.length / 54 : 1;
  ctx.scale(size * (clash ? 1 : fx.facing), size);
  ctx.globalAlpha = 1 - t ** 1.5;
  if (clash) {
    ctx.save();
    ctx.translate(-26, 0);
    glow(ctx, 82, fx.left.color);
    ctx.translate(52, 0);
    glow(ctx, 82, fx.right.color);
    ctx.restore();
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);
      const shot = dir < 0 ? fx.left : fx.right;
      ctx.translate(3 + 14 * t ** 2, 0);
      drawHalf(ctx, shot, t);
      ctx.restore();
    }
  } else if (fx.kind === 'armor') {
    if (fx.shot) {
      ctx.save();
      ctx.translate(-16, 0);
      ctx.scale(-0.77, 0.85);
      drawHalf(ctx, fx.shot, t);
      ctx.restore();
    }
    drawArmor(ctx, fx.heavy, t);
  } else {
    glow(ctx, guard ? 34 : 64, fx.shot.color);
    if (guard) {
      ctx.translate(-12, 0);
      ctx.scale(-0.74, 0.82);
    } else {
      ctx.save();
      ctx.scale(-0.54, 0.7);
      drawHalf(ctx, fx.shot, t);
      ctx.restore();
    }
    drawHalf(ctx, fx.shot, t);
  }

  // A narrow hot seam separates opposing colours even in mirror matches.
  const length = (clash ? 118 : fx.kind === 'armor' ? 28 : 46) * (1 - t ** 2);
  ctx.scale(1 - t * 0.65, 1);
  ctx.fillStyle = '#FFFFF0';
  ctx.beginPath();
  ctx.moveTo(0, -length);
  ctx.lineTo(6, -5);
  ctx.lineTo(28, 0);
  ctx.lineTo(6, 5);
  ctx.lineTo(0, length);
  ctx.lineTo(-6, 5);
  ctx.lineTo(-28, 0);
  ctx.lineTo(-6, -5);
  ctx.fill();
}

export function drawCollisionRing(ctx: Context, sp: HitsparkParticle, fx: CollisionVisual) {
  const t = sp.frame / sp.maxFrames;
  const radius = 13 + sp.length * (1 - (1 - t) ** 2);
  ctx.globalAlpha = 1 - t;
  if (fx.kind === 'armor') {
    ctx.scale(fx.facing * 0.52, 1);
    ctx.strokeStyle = '#FFF194';
    ctx.lineWidth = 3.4 * (1 - t);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.6, radius * 1.6, -0.14, PI * 0.48, PI * 1.52);
    ctx.stroke();
    return;
  }
  const outer = sp.size < 3;
  ctx.scale(1, outer ? 1.12 : 0.92);
  for (const dir of [-1, 1]) {
    const shot = fx.kind === 'clash' ? (dir < 0 ? fx.left : fx.right) : fx.shot;
    ctx.save();
    ctx.scale(dir, 1);
    ctx.lineWidth = sp.size * (1 - t * 0.7);
    ctx.strokeStyle = outer ? shot.secondaryColor ?? shot.coreColor : shot.color;
    for (let j = 0; j < 3; j++) {
      const angle = (j - 1.5) * PI / 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius, angle + 0.05 + t * 0.55, angle + 1);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawDiscFragment(ctx: Context, sp: HitsparkParticle) {
  ctx.rotate(sp.angle);
  ctx.globalAlpha = 1 - (sp.frame / sp.maxFrames) ** 2;
  ctx.translate(0, sp.length * 1.8);
  ctx.beginPath();
  ctx.arc(0, 0, sp.length * 1.8, -2.12, -1.02);
  ctx.arc(0, 0, sp.length * 1.05, -1.02, -2.12, true);
  ctx.closePath();
  ctx.fillStyle = '#FFAB17';
  ctx.fill();
  ctx.strokeStyle = '#63220F';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, sp.length * 1.52, -2.04, -1.1);
  ctx.strokeStyle = '#FFF8DB';
  ctx.lineWidth = 1.7;
  ctx.stroke();
}
