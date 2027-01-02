import { GROUND_Y } from '../engine/constants';
import { IMPACT_FRAMES } from '../engine/groundEffects';
import { STRIKE_STYLES } from '../strikeStyles';
import type { GroundImpact, MatchState, ThrowPoint } from '../types';
import type { ArenaId } from '../venues';

type Context = CanvasRenderingContext2D;
type Palette = typeof STRIKE_STYLES.soy;
const FALL = { primary: '#FF851A', secondary: '#FFD765', core: '#FFFBE2' };

function impactScale(fx: GroundImpact): number {
  return (fx.kind === 'slam' ? 1 : 0.76) * (fx.knockout ? 1.16 : 1);
}

// Fit a tapered arc through the start, middle and end of the lift. Using
// the chord as the local x axis also handles a vertical or reversed throw.
function drawThrowArc(ctx: Context, path: ThrowPoint[], style: Palette): void {
  if (path.length < 3) return;
  const a = path[0];
  const b = path[path.length - 1];
  const mid = path[Math.floor(path.length / 2)];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (length < 28) return;
  const bend = 2 * ((mid.y - a.y) * dx - (mid.x - a.x) * dy) / length;
  const strength = Math.min(1, (length - 28) / 84);
  ctx.save();
  ctx.translate(a.x, a.y - 70);
  ctx.rotate(Math.atan2(dy, dx));
  function ribbon(offset: number, width: number, color: string, alpha: number) {
    ctx.globalAlpha = alpha * strength;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, offset);
    ctx.quadraticCurveTo(length / 2, bend + offset + width, length, offset);
    ctx.quadraticCurveTo(length / 2, bend + offset - width, 0, offset);
    ctx.fill();
  }
  ribbon(0, 54, style.primary, 0.42);
  ribbon(15, 18, style.secondary, 0.85);
  ribbon(18, 6, style.core, 0.94);
  ribbon(-24, 6, style.secondary, 0.75);
  ribbon(37, 3, style.core, 0.7);
  ctx.restore();
}

function drawScuff(ctx: Context, fx: GroundImpact): void {
  const dx = fx.skidX - fx.x;
  if (Math.abs(dx) < 2) return;
  ctx.save();
  ctx.translate(fx.x, GROUND_Y + 5);
  ctx.scale(Math.sign(dx), 1);
  ctx.globalAlpha = 0.76 * (1 - fx.age / IMPACT_FRAMES);
  for (let i = 0; i < 5; i++) {
    const x = Math.abs(dx) + i * 4;
    const y = i * 3;
    ctx.fillStyle = i % 2 ? '#E6D3AB' : '#1A1521';
    ctx.beginPath();
    ctx.moveTo(-i * 6, y);
    ctx.lineTo(x, y - 2);
    ctx.lineTo(x, y + 1);
    ctx.fill();
  }
  ctx.restore();
}

function drawWave(ctx: Context, age: number, color: string, core: string): void {
  if (age < 0 || age >= 16) return;
  const t = age / 16;
  const radius = 38 + 184 * (1 - (1 - t) ** 3);
  ctx.save();
  ctx.scale(1, 0.14);
  ctx.globalAlpha = (1 - t) ** 1.5;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  glow.addColorStop(0, color + '00');
  glow.addColorStop(0.76, color + '38');
  glow.addColorStop(0.95, color);
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  ctx.strokeStyle = core;
  ctx.lineWidth = 14 * (1 - t);
  for (const start of [0.12, 1.5, 3.4, 5.1]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.94, start, start + 1.13);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGroundWaves(ctx: Context, state: MatchState): void {
  for (const f of state.fighters) {
    drawThrowArc(ctx, state.throwPaths[f.slot], STRIKE_STYLES[state.fighters[1 - f.slot].charId]);
  }
  for (const fx of state.groundImpacts) {
    const slam = fx.kind === 'slam';
    const style = slam ? STRIKE_STYLES[state.fighters[1 - fx.slot].charId] : FALL;
    drawScuff(ctx, fx);
    if (fx.age >= 19) continue;
    ctx.save();
    ctx.translate(fx.x, GROUND_Y + 3);
    const scale = impactScale(fx);
    ctx.scale(scale, scale);
    drawWave(ctx, fx.age, style.primary, style.core);
    if (slam || fx.knockout) drawWave(ctx, fx.age - 3, style.secondary, style.core);
    // Short, broken fan behind the body. The longest rays stay low to the floor.
    if (fx.age < 8) {
      const t = fx.age / 8;
      ctx.globalAlpha = (1 - t) ** 1.4;
      for (let i = 0; i < 17; i++) {
        const angle = (i + 0.45) * Math.PI / 17;
        const len = (0.75 + Math.sin(t * Math.PI) * 0.45) * (1 - (i * 7 % 5) * 0.12);
        const x = 185 * Math.cos(angle) * len;
        const y = -157 * Math.sin(angle) * len;
        ctx.fillStyle = i % 2 ? style.secondary : style.primary;
        ctx.beginPath();
        ctx.moveTo(-24, 1);
        ctx.lineTo(x, y);
        ctx.lineTo(24, 1);
        ctx.fill();
        ctx.fillStyle = style.core;
        ctx.beginPath();
        ctx.moveTo(-11, 1);
        ctx.lineTo(x * 0.84, y * 0.84);
        ctx.lineTo(11, 1);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

// Low rolling plumes with a dark underside and a broken rim of light.
export function drawPlume(ctx: Context, x: number, y: number, size: number, snow: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(-66, 0);
  ctx.quadraticCurveTo(-40, -4, -33, -15);
  ctx.quadraticCurveTo(-30, -23, -20, -22);
  ctx.bezierCurveTo(-16, -39, 9, -40, 13, -24);
  ctx.bezierCurveTo(35, -29, 44, -8, 30, -3);
  ctx.quadraticCurveTo(20, 3, -66, 0);
  ctx.fillStyle = snow ? '#9CB5D7' : '#766157';
  ctx.fill();
  ctx.fillStyle = snow ? '#E0F6FF' : '#D5BA95';
  ctx.beginPath();
  ctx.moveTo(-48, -5);
  ctx.quadraticCurveTo(-35, -9, -32, -15);
  ctx.quadraticCurveTo(-28, -22, -19, -21);
  ctx.bezierCurveTo(-15, -38, 8, -38, 12, -22);
  ctx.bezierCurveTo(26, -28, 41, -15, 31, -8);
  ctx.quadraticCurveTo(26, -20, 14, -12);
  ctx.quadraticCurveTo(-3, -4, -48, -5);
  ctx.fill();
  ctx.fillStyle = snow ? '#FFFFFF' : '#FFF1D2';
  ctx.beginPath();
  ctx.moveTo(-18, -21);
  ctx.bezierCurveTo(-14, -37, 6, -38, 11, -22);
  ctx.quadraticCurveTo(-1, -34, -18, -21);
  ctx.fill();
  ctx.restore();
}

export function drawGroundDebris(ctx: Context, state: MatchState, arena: ArenaId): void {
  const snow = arena === 'detroit';
  const wood = arena === 'roller';
  for (const fx of state.groundImpacts) {
    const age = fx.age;
    const scale = impactScale(fx);
    const slam = fx.kind === 'slam';
    const style = slam ? STRIKE_STYLES[state.fighters[1 - fx.slot].charId] : FALL;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(fx.x, GROUND_Y + 7);
      ctx.scale(dir * scale, scale);
      const progress = (age + 1) / IMPACT_FRAMES;
      const spread = 1 - (1 - progress) ** 3;
      if (age < 7) {
        // A short streak across the contact line stays visible beneath the body.
        ctx.globalAlpha = (1 - age / 7) ** 2;
        ctx.fillStyle = style.secondary;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(110 + age * 12, -5);
        ctx.lineTo(0, 6);
        ctx.fill();
        ctx.fillStyle = style.core;
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(95 + age * 10, -5);
        ctx.lineTo(0, 2);
        ctx.fill();
      }
      for (let i = 0; i < 3; i++) {
        const x = 18 + (156 - i * 48) * spread + (2 - i) * 25;
        const y = 4 - 20 * progress * (3 - i) - (dir + 1) * i;
        ctx.globalAlpha = (1 - progress) ** 1.5 * (i === 0 ? 0.91 : 0.68);
        drawPlume(ctx, x, y, (0.28 + 1.1 * spread) * (1 - i * 0.22), snow);
      }
      // Analytic trajectories keep the spray identical on every redraw.
      for (let i = 0; i < (slam ? 13 : 8); i++) {
        const seed = i * 13 + dir * 3 + 5;
        const life = 12 + seed % 15;
        const t = (age + 1) / life;
        if (t >= 1) continue;
        const x = 18 + seed % 39 + (125 + seed % 97) * t;
        const height = i % 3 === 0 ? 18 + seed % 32 : 25 + seed * 7 % 60;
        const y = -4 * height * t * (1 - t);
        ctx.globalAlpha = Math.min(1, 4 * (1 - t));
        ctx.save();
        ctx.translate(x, y);
        if (i % 3 === 0) {
          ctx.rotate(Math.atan2(4 * height * (2 * t - 1), 125 + seed % 97));
          ctx.fillStyle = style.secondary;
          ctx.beginPath();
          ctx.moveTo(-Math.min(36 * (1 - t), x / 2, -y), 0);
          ctx.lineTo(0, -2);
          ctx.lineTo(6, 0);
          ctx.lineTo(0, 2);
          ctx.fill();
          ctx.fillStyle = style.core;
          ctx.fillRect(-7, -1, 10, 2);
        } else {
          ctx.rotate(seed + age * (i % 2 ? 0.34 : -0.27));
          const r = 2 + seed % 5;
          ctx.scale(wood ? 2 * r : r, wood ? r * 0.5 : r);
          ctx.fillStyle = snow ? '#B4DFFF' : wood ? '#80432A' : '#342933';
          ctx.beginPath();
          ctx.moveTo(-1, 0);
          ctx.lineTo(-0.4, -0.85);
          ctx.lineTo(1, -0.5);
          ctx.lineTo(0.35, 0.9);
          ctx.fill();
          ctx.fillStyle = snow ? '#FFFFFF' : wood ? '#FFCB81' : '#DEC0A4';
          ctx.beginPath();
          ctx.moveTo(-1, 0);
          ctx.lineTo(-0.4, -0.85);
          ctx.lineTo(1, -0.5);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
  }
}
