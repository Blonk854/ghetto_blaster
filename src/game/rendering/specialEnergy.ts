import { CHARACTERS } from '../characters';
import { rapidTips, risingTips } from '../engine/attackTrails';
import { VISUAL_HITBOX_SCALE } from '../engine/constants';
import { STRIKE_STYLES } from '../strikeStyles';
import type { FighterRuntime, MoveData, Projectile } from '../types';

type Context = CanvasRenderingContext2D;
const TAU = 2 * Math.PI;
type Point = readonly [number, number];

// Hand positions in world pixels relative to the facing-right foot pivot.
// Lorena carries her spark over her head; Dylan draws his arm back to throw.
const palms: Partial<Record<FighterRuntime['charId'], Point[]>> = {
  soy: [[-55, -133], [-39, -120]],
  lorena: [[24, -102], [23, -108], [32, -156], [-13, -198], [-39, -222],
    [-103, -204], [-97, -207], [-48, -223], [-14, -225], [39, -214], [74, -183]],
  dylan: [[-19, -99], [-99, -84], [44, -76], [63, -87]],
};

export function glow(ctx: Context, x: number, y: number, r: number, color: string) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, color + '00');
  ctx.fillStyle = light;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function spark(ctx: Context, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r * 1.28);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r * 1.28);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.fill();
}

function cast(ctx: Context, f: FighterRuntime, move: MoveData) {
  const shot = move.projectile;
  if (!shot) return;
  const age = f.stateFrame - move.startup;
  const disc = f.charId === 'dylan';
  const color = shot.color;
  if (age >= 0) {
    // A short release ring remains at the palms as the shot separates.
    const t = (age + 1) / 9;
    ctx.translate(shot.offsetX * VISUAL_HITBOX_SCALE, shot.offsetY * VISUAL_HITBOX_SCALE);
    ctx.globalAlpha = 1 - t;
    const r = (disc ? 36 : 58) * Math.sqrt(t);
    glow(ctx, 0, 0, r, color);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5 * (1 - t);
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.42 * r, r, 0, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const a = i * TAU / 9;
      spark(ctx, Math.cos(a) * r * 0.68, Math.sin(a) * r * 1.12, 2 + i % 4, shot.coreColor);
    }
    return;
  }
  const hand = palms[f.charId]?.[f.animFrame];
  if (!hand) return;
  ctx.translate(...hand);
  const p = (f.stateFrame + 1) / move.startup;
  const r = (disc ? 9 : 17) * Math.sqrt(p);
  glow(ctx, 0, 0, r * 2.8, color);
  ctx.fillStyle = shot.coreColor;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.46, 0, TAU);
  ctx.fill();
  for (let i = 0; i < (disc ? 5 : 10); i++) {
    const a = i * 2.4 + p * 2;
    const distance = r + (1 - (p + i * 0.27) % 1) * 39;
    spark(ctx, Math.cos(a) * distance, Math.sin(a) * distance, 1 + p * (2 + i % 5),
      i % 2 ? color : shot.coreColor);
  }
  spark(ctx, 0, 0, r, '#FFFFFF');
}

// The small contact highlights sit on top of the painted hand or shoe.
// Larger swirls and acceleration strokes are behind both fighters.
export function drawSpecialFocus(ctx: Context, f: FighterRuntime) {
  const m = f.currentMove;
  if (f.state !== 'ATTACK' || !m?.isSpecial) return;
  const age = f.stateFrame - m.startup;
  if (m.projectile) {
    if (age >= 8) return;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing, 1);
    cast(ctx, f, m);
    ctx.restore();
    return;
  }
  if (age < 0 || age >= m.active) return;
  const tip = f.charId === 'soy' && m.id === 'special3' ? risingTips[f.animFrame]
    : f.charId === 'lorena' && m.id === 'special2' ? rapidTips[f.animFrame] : undefined;
  if (!tip) return;
  const scale = CHARACTERS[f.charId].spriteScale;
  const style = STRIKE_STYLES[f.charId];
  const finish = m.maxHits && f.moveHitCount >= m.maxHits;
  ctx.save();
  ctx.translate(f.x + f.facing * tip[0] * scale, f.y - tip[1] * scale);
  ctx.globalAlpha = 0.72;
  glow(ctx, 0, 0, finish ? 46 : 32, style.secondary);
  spark(ctx, 0, 0, finish ? 17 : 10, style.core);
  ctx.restore();
}

// Called in projectile-local space, behind the existing core or disc.
// Use the shot's own countdown so the wake freezes in hitstop and survives
// the end of the casting animation, even with variable Ki lifetimes.
export function drawProjectileWake(ctx: Context, shot: Projectile, owner: FighterRuntime) {
  const disc = owner.charId === 'dylan';
  const ki = owner.charId === 'lorena';
  const move = owner.currentMove;
  const age = move?.projectile ? move.projectile.lifetime - shot.framesLeft - 1 : 12;
  const extent = Math.min(1, Math.max(0, age / 9));
  if (!extent) return;
  const phase = -shot.framesLeft * 0.34;
  const length = (58 + Math.abs(shot.vx) * 9) * extent;
  const r = shot.radius;
  const base = ki ? '#A322F4' : disc ? '#FF6413' : '#007FB8';
  const highlight = shot.secondaryColor ?? shot.color;
  ctx.save();
  ctx.scale(Math.sign(shot.vx) || 1, 1);
  ctx.globalAlpha = extent * 0.64;
  glow(ctx, 0, 0, r * 2.1, shot.color);
  ctx.globalAlpha = extent;
  const fade = ctx.createLinearGradient(-length, 0, 0, 0);
  fade.addColorStop(0, base + '00');
  fade.addColorStop(0.55, base + 'AE');
  fade.addColorStop(1, shot.color);
  for (const side of [-1, 1]) {
    const height = side * r * (disc ? 0.37 : 0.9);
    const lift = ki ? height * 2.3 * Math.cos(phase) : height * (1.5 + 0.35 * Math.sin(phase + side));
    // Crossing gold filaments for Ki, swept fins for the wave and disc.
    const bend = height * (ki ? -1 : 0.32);
    const tail = height * (ki ? 0.5 : 0.84 + 0.32 * Math.cos(phase + side));
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.bezierCurveTo(-length * 0.32, lift, -length * 0.64, bend, -length, tail);
    ctx.lineWidth = disc ? 1.5 : 2.5;
    ctx.strokeStyle = highlight;
    ctx.stroke();
    ctx.quadraticCurveTo(-length * 0.42, height * 0.25, 0, 0);
    ctx.fillStyle = fade;
    ctx.fill();
  }
  for (let i = 0; i < 13; i++) {
    const p = 1 - (i * 0.37 + shot.framesLeft * 0.065) % 1;
    const y = Math.sin(i * 7.4 + p * 3) * r * (disc ? 0.74 : 1.45);
    ctx.globalAlpha = extent * (1 - p);
    spark(ctx, -length * p, y, (ki ? 6 : 4) + i % 3, i % 3 ? shot.coreColor : highlight);
  }
  ctx.restore();
}
