import { CHARACTERS } from '../characters';
import { spriteRegistry } from '../sprites/spriteRegistry';
import { STRIKE_STYLES } from '../strikeStyles';
import type { AttackTrail, FighterRuntime, MatchState } from '../types';

// A ribbon wraps behind the body at the height of the outstretched limbs.
// Follow the painted half-turns, including the slower final bird kick.
function drawSpinSweep(ctx: CanvasRenderingContext2D, f: FighterRuntime, fade: number) {
  const m = f.currentMove;
  if (!m || !m.isSpecial || f.stateFrame < m.startup || f.stateFrame >= m.startup + m.active) return;
  let turn: number, height: number, radius: number;
  if (f.charId === 'soy' && m.id === 'special2') {
    turn = (f.stateFrame - m.startup - 2) / 8;
    height = 132;
    radius = 134;
  } else if (f.charId === 'damian') {
    turn = (f.stateFrame - m.startup) / 12;
    height = 185;
    radius = 147;
  } else if (f.charId === 'lorena' && m.id === 'special3') {
    turn = (f.animFrame - 12) / 8;
    height = 134;
    radius = 128;
  } else return;
  const style = STRIKE_STYLES[f.charId];
  ctx.save();
  ctx.translate(f.x, f.y - height);
  ctx.scale(f.facing, 1);
  ctx.globalAlpha = 0.86 * Math.min(1, fade);
  const head = turn * 2 * Math.PI;
  for (const angle of [head, head + Math.PI]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, 27, 0, angle - 2.45, angle);
    ctx.ellipse(0, 0, radius - 8, 19, 0, angle, angle - 2.45, true);
    ctx.closePath();
    const gradient = ctx.createLinearGradient(
      radius * Math.cos(angle - 2.45), 27 * Math.sin(angle - 2.45),
      radius * Math.cos(angle), 27 * Math.sin(angle));
    gradient.addColorStop(0, style.primary + '00');
    gradient.addColorStop(0.7, style.primary);
    gradient.addColorStop(1, style.secondary);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 0, radius + 3, 30, 0, angle - 1.35, angle);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = style.core;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSpinEchoes(ctx: CanvasRenderingContext2D, state: MatchState) {
  if (!state.attackTrails.length) return;
  for (const f of state.fighters) {
    if (f.state !== 'ATTACK') continue;
    for (let i = state.attackTrails.length - 1; i >= 0; i--) {
      const t = state.attackTrails[i];
      if (t.kind !== 'echo' || t.slot !== f.slot || t.animId !== f.animId) continue;
      drawSpinSweep(ctx, f, (t.lifetime - t.age) / (t.lifetime - 1));
      break;
    }
  }
  for (const trail of state.attackTrails) {
    if (trail.kind !== 'echo' || !trail.age) continue;
    const f = state.fighters[trail.slot];
    if (f.state !== 'ATTACK' || f.animId !== trail.animId || f.animFrame === trail.animFrame) continue;
    const style = STRIKE_STYLES[f.charId];
    ctx.save();
    ctx.globalAlpha = 0.49 * (1 - (trail.age / trail.lifetime) ** 2);
    spriteRegistry.drawSpriteFrame(ctx, f.charId, trail.animId, trail.animFrame, trail.x, trail.y,
      trail.facing, CHARACTERS[f.charId].spriteScale, { color: style.primary, alpha: 0.84 });
    ctx.restore();
  }
}

// Both curves meet at the same tip and tail. Varying their control points
// tapers the stroke without drawing separate line segments along the path.
function ribbon(ctx: CanvasRenderingContext2D, length: number, tail: number, bend: number,
                width: number, color: string | CanvasGradient) {
  ctx.beginPath();
  ctx.moveTo(-length, tail);
  ctx.quadraticCurveTo(-length * 0.16, bend - width, 0, 0);
  ctx.quadraticCurveTo(-length * 0.16, bend + width, -length, tail);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawRibbon(ctx: CanvasRenderingContext2D, f: FighterRuntime, trail: Exclude<AttackTrail, { kind: 'echo' }>) {
  const p = trail.age / trail.lifetime;
  const style = STRIKE_STYLES[f.charId];
  const length = trail.length * (1 - p * 0.57);
  const w = trail.width;
  ctx.translate(trail.x, trail.y);
  ctx.scale(trail.facing, 1);
  ctx.rotate(trail.angle);
  ctx.globalAlpha = 0.92 * (1 - p * p);
  const paint = ctx.createLinearGradient(-length, 0, 0, 0);
  paint.addColorStop(0, style.primary + '00');
  paint.addColorStop(0.42, style.primary);
  paint.addColorStop(0.83, style.secondary);
  paint.addColorStop(1, style.core);

  if (trail.kind === 'punch') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(0, side * 8 * w);
      ctx.scale(1, side);
      ribbon(ctx, length, 9 * w, 15 * w, 8 * w, paint);
      ribbon(ctx, length * 0.81, 11 * w, 16 * w, 2 * w, style.core);
      ctx.translate(-length * 0.22, w * 12);
      ribbon(ctx, length * 0.9, 8 * w, 10 * w, 2.4 * w, paint);
      ctx.restore();
    }
  } else {
    if (trail.low) ctx.scale(1, -1);
    const sweep = (trail.low ? 37 : 74) * w * (1 - p * 0.45);
    ctx.rotate(-p * 0.25);
    ribbon(ctx, length, sweep, sweep * 1.26, 18 * w, paint);
    ribbon(ctx, length * 0.81, sweep * 1.04, sweep * 1.27, 3.7 * w, style.core);
    ctx.translate(-4, -2);
    ribbon(ctx, length * 0.93, sweep * 0.56, sweep * 0.88, 5 * w, paint);
    ctx.translate(9, 12);
    ribbon(ctx, length * 0.63, sweep * 0.98, sweep * 1.02, 2.8 * w, style.secondary);
  }
}

export function drawLimbTrails(ctx: CanvasRenderingContext2D, state: MatchState, f: FighterRuntime) {
  for (const trail of state.attackTrails) {
    if (trail.slot !== f.slot || trail.kind === 'echo') continue;
    ctx.save();
    drawRibbon(ctx, f, trail);
    ctx.restore();
  }
}
