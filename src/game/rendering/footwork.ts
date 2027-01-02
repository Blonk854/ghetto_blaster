import type { CharacterId, MatchState, VisualEffect } from '../types';
import type { ArenaId } from '../venues';
import { drawPlume } from './groundEffects';

type Context = CanvasRenderingContext2D;
const weight: Record<CharacterId, number> = { damian: 1.24, soy: 1, dylan: 0.92, lorena: 0.84 };
const stance: Record<CharacterId, number> = { damian: 66, soy: 56, dylan: 41, lorena: 42 };

// Reflected highlights pick up the lights in each painting.
const reflection: Record<ArenaId, string> = {
  soy: '#FFD492', damian: '#A3DCFF', dylan: '#FF9578', lorena: '#F6C586',
  lantern: '#FFBB56', roller: '#7DF6FF', detroit: '#C4E4FF',
};

function slash(ctx: Context, x: number, y: number, dx: number, dy: number, width: number) {
  const scale = width / Math.max(1, Math.hypot(dx, dy));
  ctx.beginPath();
  ctx.moveTo(x + dy * scale, y - dx * scale);
  ctx.lineTo(x + dx, y + dy);
  ctx.lineTo(x - dy * scale, y + dx * scale);
  ctx.fill();
}

function rebound(ctx: Context, fx: VisualEffect, push: boolean) {
  const t = (fx.frame + 1) / fx.maxFrames;
  const spread = 1 - (1 - t) ** 3;
  ctx.scale(fx.facing * (push ? 1 : 0.62), push ? 1 : 0.62);
  ctx.globalAlpha = 1 - t;
  ctx.strokeStyle = fx.color;
  ctx.lineWidth = 6 * (1 - t);
  ctx.beginPath();
  ctx.ellipse(0, 0, 18 * spread, 60 * spread, 0, -1.46, 1.46);
  ctx.stroke();
  ctx.strokeStyle = '#FFF4F9';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(1, dir);
    for (let i = 0; i < 5; i++) {
      const x = (6 + i * 11) * spread;
      const y = (78 - i * 13) * spread;
      ctx.fillStyle = i % 2 ? '#FFF9EB' : fx.color;
      slash(ctx, x, y, -x * 0.62, -y * 0.6, 4 * (1 - t));
      ctx.fillRect(x + 8, y + 8, 3, 4);
    }
    ctx.restore();
  }
}

// A small track stays where the shoe touched even after the sprite moves on.
function track(ctx: Context, arena: ArenaId, t: number, braking: boolean) {
  ctx.globalAlpha = 0.64 * (1 - t);
  ctx.fillStyle = '#161523';
  if (arena === 'detroit') {
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DAF4FF';
    for (let i = -12; i <= 12; i += 6) ctx.fillRect(i, -3, 2, 6);
  }
  if (braking) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#171727';
      slash(ctx, 8, i * 4, -64 + 10 * i, 0, 2.8);
      ctx.fillStyle = reflection[arena];
      slash(ctx, 9, i * 4 - 1, -58 + 10 * i, 0, 1);
    }
  }
}

// Expanding broken arcs flatten into the perspective of the fighting floor.
function ripple(ctx: Context, arena: ArenaId, t: number, radius: number) {
  const r = radius * (1 - (1 - t) ** 3);
  ctx.save();
  ctx.scale(1, 0.16);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.86 * (1 - t);
  for (let i = 0; i < 2; i++) {
    ctx.strokeStyle = i === 0 ? reflection[arena] : '#FFFAEF';
    ctx.lineWidth = (i === 0 ? 14 : 7) * (1 - t);
    for (const angle of [0.1, 1.9, 3.25, 4.94]) {
      ctx.beginPath();
      ctx.arc(0, 0, r * (i ? 0.77 : 1), angle, angle + 1.21);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function spray(ctx: Context, fx: VisualEffect, arena: ArenaId, side: number, size: number) {
  const t = (fx.frame + 1) / fx.maxFrames;
  const dry = arena === 'soy' || arena === 'lorena';
  const snow = arena === 'detroit';
  const wood = arena === 'roller';
  const color = wood && side < 0 ? '#FF7CC3' : reflection[arena];
  const spread = 1 - (1 - t) ** 3;
  ctx.save();
  ctx.scale(side * size, size);
  if (!dry && !wood && !snow && t < 0.52) {
    // A sheet of water breaks into narrow jets before the drops fall.
    const height = Math.sin(t / 0.52 * Math.PI);
    ctx.save();
    ctx.scale(spread, height);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.74 * height;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.quadraticCurveTo(3, -2, 18, -26);
    ctx.quadraticCurveTo(14, -10, 26, -18);
    ctx.lineTo(48, -39);
    ctx.quadraticCurveTo(26, -9, 39, -13);
    ctx.lineTo(76, -26);
    ctx.quadraticCurveTo(45, -8, 37, -1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFFBE7';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
  if (dry || snow) {
    for (let i = 0; i < 2; i++) {
      ctx.globalAlpha = 0.87 * (1 - t) ** 1.6;
      drawPlume(ctx, (75 - 37 * i) * spread, -t * (22 - i * 10),
        (0.34 + spread * 0.59) * (1 - i * 0.36), snow);
    }
  }
  if (t < 0.46) {
    ctx.globalAlpha = 1 - t / 0.46;
    ctx.fillStyle = color;
    slash(ctx, -8, 0, 50 + 63 * spread, -6, 5);
    ctx.fillStyle = '#FFFCE5';
    slash(ctx, 4, 1, 41 + 44 * spread, -3, 2);
  }
  // Ballistic grit, meltwater and the much lower glints on the rink floor.
  for (let i = 0; i < (wood ? 6 : 12); i++) {
    const seed = i * 17 + side * 5 + 7 + Math.floor(fx.x) % 13;
    const age = (fx.frame + 1) / (10 + seed % 15);
    if (age >= 1) continue;
    const x = (24 + seed * 7 % 93) * age;
    const height = wood ? 5 + seed % 9 : 12 + seed * 11 % 39;
    const y = -4 * height * age * (1 - age);
    const r = 1.3 + seed % 3;
    ctx.globalAlpha = 1 - age ** 2;
    ctx.fillStyle = i % 3 ? color : '#FFFEF2';
    if (wood) {
      slash(ctx, x, y, -20, 2, 1.8);
      if (i % 2) ctx.fillRect(x - 1, y - 5, 2, 10);
    } else if (snow || dry) {
      ctx.fillRect(x, y, r + 1, r);
    } else {
      // Taper each droplet along its velocity, then round it at the apex.
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.56, r * (1 + 1.6 * Math.abs(1 - 2 * age)),
        Math.atan2(x / age, 4 * height * (1 - 2 * age)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawFootwork(ctx: Context, state: MatchState, arena: ArenaId) {
  for (const fx of state.effects) {
    const contact = fx.contact;
    if (!contact) continue;
    const { kind, direction, slot } = contact;
    const id = state.fighters[slot].charId;
    const t = (fx.frame + 1) / fx.maxFrames;
    ctx.save();
    ctx.translate(fx.x, fx.y + 3);
    if (kind === 'wallJump' || kind === 'wallPush') {
      rebound(ctx, fx, kind === 'wallPush');
    } else if (kind === 'step' || kind === 'stop' || kind === 'pivot') {
      const braking = kind !== 'step';
      ctx.scale(direction || fx.facing, 1);
      track(ctx, arena, t, braking);
      // A shoe covers most of a small puff. Start at its trailing edge.
      if (!braking) ctx.translate(-12, 0);
      if (arena === 'damian' || arena === 'lantern') ripple(ctx, arena, t, 40);
      spray(ctx, fx, arena, braking ? 1 : -1, weight[id] * (braking ? 0.62 : 0.44));
    } else {
      const power = weight[id] * (kind === 'land' ? 1 : kind === 'jump' ? 0.78 : 0.54);
      ripple(ctx, arena, t, stance[id] + 86 * power);
      if (kind === 'jump' && fx.frame < 12) {
        // Thin lift lines follow the takeoff angle and taper out below the apex.
        const lift = fx.frame / 12;
        ctx.save();
        ctx.globalAlpha = 0.72 * Math.sin(Math.PI * lift);
        for (const side of [-1, 1]) {
          const x = side * stance[id] + direction * lift * 39;
          const y = -136 * lift;
          ctx.fillStyle = '#FFF9E7';
          const length = Math.min(-y, 75 * (1 - lift));
          slash(ctx, x, y, (side * 0.08 - direction * 0.3) * length, length, 1.75);
          ctx.fillStyle = reflection[arena];
          slash(ctx, x + side * 13, y * 0.86, -direction * length * 0.18, length * 0.65, 1.25);
        }
        ctx.restore();
      }
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * stance[id], 0);
        const bias = kind === 'jump' ? -direction : direction;
        spray(ctx, fx, arena, side, power * (1 + bias * side * 0.25));
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
