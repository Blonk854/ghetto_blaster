import { CHARACTERS } from '../characters';
import { CLOTHESLINE_TURN, isDamianSpin } from '../damianSpins';
import { ATOMIC_DROP, DOUBLE_SUPLEX, PILEDRIVER } from '../damianThrows';
import { rapidTips, risingTips } from '../engine/attackTrails';
import { DOCKSIDE_SLAM } from '../sprites/spriteMetadata';
import { STRIKE_STYLES } from '../strikeStyles';
import type { FighterRuntime, MoveId } from '../types';
import { glow } from './specialEnergy';

type Context = CanvasRenderingContext2D;
type Palette = typeof STRIKE_STYLES.soy;
const TAU = 2 * Math.PI;

// Stroke from the wide leading edge to a tapered tail.
function stroke(ctx: Context, x: number, y: number, dx: number, dy: number, w: number, color: string) {
  const k = w / Math.max(1, Math.hypot(dx, dy));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - k * dy, y + k * dx);
  ctx.lineTo(x + dx, y + dy);
  ctx.lineTo(x + k * dy, y - k * dx);
  ctx.fill();
}

// A pair of narrowing wind arcs and flecks outside the painted rotation.
// Leave the center open for the fighter and the existing limb echoes.
function vortex(ctx: Context, style: Palette, phase: number, radius: number, pitch: number) {
  ctx.save();
  ctx.scale(1, pitch);
  for (let i = 0; i < 4; i++) {
    const angle = phase + i * Math.PI / 2;
    const r = radius * (i % 2 ? 0.86 : 1);
    const width = i % 2 ? 5 : 11;
    ctx.save();
    ctx.rotate(angle);
    const color = i % 2 ? style.secondary : style.primary;
    const fade = ctx.createLinearGradient(0, -r, r, 0);
    fade.addColorStop(0, color + '00');
    fade.addColorStop(0.78, color);
    fade.addColorStop(1, i % 2 ? style.core : style.secondary);
    ctx.fillStyle = fade;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, 0);
    ctx.lineTo(r - width, 0);
    ctx.bezierCurveTo(r - width, -0.55 * r, 0.55 * r, -r, 0, -r);
    ctx.fill();
    ctx.restore();
    for (let j = 0; j < 5; j++) {
      const a = angle - j * 0.31;
      const x = Math.cos(a), y = Math.sin(a);
      const d = r + 4 + j * 5;
      stroke(ctx, d * x, d * y, y * (37 - j * 7), -x * (37 - j * 7),
        4 - j * 0.61, j % 2 ? style.secondary : style.core);
    }
  }
  ctx.restore();
}

function rise(ctx: Context, f: FighterRuntime, age: number, style: Palette) {
  const tip = risingTips[f.animFrame];
  if (!tip) return;
  const scale = CHARACTERS.soy.spriteScale;
  ctx.translate(tip[0] * scale, -tip[1] * scale);
  glow(ctx, 0, 0, 60, style.secondary);
  const length = Math.min(254, 95 + 19 * age);
  for (const side of [-1, 1]) {
    const wash = ctx.createLinearGradient(0, 0, 0, length);
    wash.addColorStop(0, style.core);
    wash.addColorStop(0.35, style.secondary);
    wash.addColorStop(1, style.primary + '00');
    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.bezierCurveTo(side * 70, 24, side * 113, 124, side * 65 - 26, length);
    ctx.bezierCurveTo(side * 62, 103, side * 52, 47, 0, -12);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const p = ((age + i * 3) % 11) / 11;
      stroke(ctx, side * (30 + 76 * p), 28 + p * 137, -11, 24 + 35 * p, 2.8,
        i % 2 ? style.primary : style.secondary);
    }
  }
}

function upswing(ctx: Context, frame: number, style: Palette) {
  // Follow the sneaker around the outside of Dylan's painted gold arc.
  const angle = [0, 0, -0.26, -0.86, -1.56, -2.36, -2.92][frame];
  if (frame < 2 || angle === undefined) return;
  ctx.translate(0, -116);
  ctx.scale(1, 0.92);
  glow(ctx, Math.cos(angle) * 114, Math.sin(angle) * 114, 52, style.secondary);
  for (let i = 0; i < 19; i++) {
    const a = angle + i * 0.122;
    const x = Math.cos(a), y = Math.sin(a);
    const r = 131 + i * 11 % 19;
    stroke(ctx, x * r, y * r, -y * 36, x * 36, 4 - i * 0.17, i % 3 ? style.secondary : style.core);
  }
}

function barge(ctx: Context, age: number, style: Palette) {
  ctx.translate(60, -148);
  glow(ctx, 0, 0, 73, style.primary);
  // Hot leading edge at the shoulder, staggered dash lines behind the back.
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(-24, 0, 54 + i * 7, 78 + i * 8, 0.32, -1.08, 1.06);
    ctx.strokeStyle = [style.secondary, style.core, style.primary][i];
    ctx.lineWidth = [8, 3, 2][i];
    ctx.stroke();
  }
  for (let i = 0; i < 17; i++) {
    const p = ((age + i * 3) % 13) / 13;
    stroke(ctx, -68 - 84 * p, -51 + i * 37 % 171, -66 - 63 * p, 10, 3.8 * (1 - p),
      i % 3 === 0 ? style.primary : i % 3 === 1 ? style.secondary : style.core);
  }
}

// After a catch the authored throw runs beyond the normal active window.
// Give the two suplex lifts separate intervals, leaving both impacts clear.
export function throwPhase(id: MoveId, tick: number) {
  let start: number, apex: number, end: number;
  switch (id) {
    case 'special2':
      ({ scoop: start, lift: apex, impact: end } = DOCKSIDE_SLAM);
      break;
    case 'special3':
      start = PILEDRIVER.lift;
      apex = start + PILEDRIVER.turn;
      end = PILEDRIVER.impact;
      break;
    case 'atomicDrop':
      ({ lift: start, launch: apex, impact: end } = ATOMIC_DROP);
      break;
    case 'doubleRussianSuplex':
      if (tick < DOUBLE_SUPLEX.pickup) {
        ({ lift: start, arch: apex, slam: end } = DOUBLE_SUPLEX);
      } else {
        ({ pickup: start, leap: apex, impact: end } = DOUBLE_SUPLEX);
      }
      break;
    default: return;
  }
  if (tick < start || tick >= end) return;
  return tick < apex ? (tick - apex) / (apex - start) : (tick - apex) / (end - apex);
}

function throwRush(ctx: Context, f: FighterRuntime, target: FighterRuntime, id: MoveId, style: Palette) {
  if (!f.moveHasHit || !target.bodyToss) return;
  const phase = throwPhase(id, f.stateFrame);
  if (phase === undefined) return;
  const driver = id === 'special3';
  const dir = phase < 0 ? -1 : 1;
  ctx.translate(driver ? 0 : (target.x - f.x) * f.facing * 0.55, -125);
  ctx.globalAlpha = 0.88 * Math.min(1, (phase + 1) * 3);
  if (driver) vortex(ctx, style, phase * TAU, 133, 0.37);
  for (let i = 0; i < 18; i++) {
    const p = (i * 0.37 + (phase + 1) * 1.3) % 1;
    const x = (i % 2 ? -1 : 1) * (91 + i * 17 % 62);
    const y = dir * (p * 193 - 90);
    const length = 53 + i * 11 % 72;
    const tail = dir < 0 ? Math.min(125 - y, length) : -length;
    stroke(ctx, x, y, x * 0.12, tail, 3.4 * Math.sin(p * Math.PI),
      i % 3 ? style.secondary : style.primary);
  }
}

export function drawSpecialMotion(ctx: Context, f: FighterRuntime, opponent: FighterRuntime) {
  const m = f.currentMove;
  if (f.state !== 'ATTACK' || !m?.isSpecial || m.projectile) return;
  const age = f.stateFrame - m.startup;
  if (age < 0 || (!m.isCommandGrab && age >= m.active)) return;
  const style = STRIKE_STYLES[f.charId];
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);
  if (!m.isCommandGrab) ctx.globalAlpha = 0.9 * Math.min(1, (age + 2) / 4, (m.active - age) / 4);
  if (f.charId === 'damian' && m.isCommandGrab) {
    throwRush(ctx, f, opponent, m.id, style);
  } else if (f.charId === 'damian' && m.id === 'special1') {
    barge(ctx, age, style);
  } else if (f.charId === 'dylan' && m.id === 'special2') {
    upswing(ctx, f.animFrame, style);
  } else if (f.charId === 'soy' && m.id === 'special3') {
    rise(ctx, f, age, style);
  } else if (f.charId === 'lorena' && m.id === 'special2') {
    const tip = rapidTips[f.animFrame];
    if (tip) {
      const scale = CHARACTERS.lorena.spriteScale;
      ctx.translate(tip[0] * scale, -tip[1] * scale);
      ctx.rotate(Math.atan2(98 - tip[1], tip[0]));
      for (let i = -3; i <= 3; i++) {
        stroke(ctx, 8 - i * i, i * 4, -89 - i * i * 4, i * 7, 3.5,
          i % 2 ? style.secondary : style.primary);
      }
    }
  } else if (f.charId === 'soy' && m.id === 'special2') {
    ctx.translate(0, -88);
    ctx.rotate(-0.09);
    vortex(ctx, style, age * TAU / 8, 142, 0.28);
  } else if (f.charId === 'lorena' && m.id === 'special3') {
    ctx.translate(0, -131);
    ctx.rotate(0.1 * Math.sin(age * Math.PI / 8));
    vortex(ctx, style, (f.animFrame - 12) * TAU / 8, 162, 0.32);
  } else if (isDamianSpin(m.id)) {
    const finish = m.id === 'spinningClothesline' && f.stateFrame >= CLOTHESLINE_TURN;
    ctx.translate(0, -173);
    vortex(ctx, style, age * TAU / 12, finish ? 185 : 161, finish ? 0.46 : 0.24);
  }
  ctx.restore();
}
