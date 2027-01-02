import type { StageBurst } from './arenaReaction';

type Context = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

// All effects here are drawn on a 1672 x 941 painted layer before the
// fighters. Sample trajectories by age so redraws don't advance particles.
function glow(ctx: Context, x: number, y: number, radius: number, color: string) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'transparent');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

const paper = ['#FFE13D', '#FF578C', '#43F8EE', '#FFF9CD', '#F593FF'];
const leaves = ['#EC9028', '#FFCB58', '#B46A17'];

export function drawGust(ctx: Context, pulse: StageBurst, kind: 'leaves' | 'paper' | 'snow') {
  const { age, power, position, light } = pulse;
  const festival = kind === 'paper';
  if (festival && power < 0.6) return;
  const snow = kind === 'snow';
  const count = Math.ceil(power * (snow ? 88 : festival ? 68 : 32));
  ctx.save();
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const t = age - (i * 7 % 13) - Math.abs(position - (side < 0 ? 0.1 : 0.9)) * 10;
    if (t <= 0) continue;
    const phase = i * 3.7 + t * 0.15;
    const speed = 0.55 + (i * 19 % 47) / 60;
    const origin = 836 + side * (festival ? 692 : 85 + i * 59 % 680);
    // Vary the launch angle independently of height so confetti
    // spreads into a fan instead of following one narrow arc.
    const vx = festival ? -7 - (i * 13 % 31) * 0.43 : 6 * speed;
    const drift = vx * t + Math.sin(phase) * 17;
    const x = origin + side * drift;
    const height = festival ? 485 : snow ? 215 : 126;
    const y = 674 - height * speed * Math.sin(Math.min(1, t / 59) * Math.PI) + 15 * Math.sin(phase);
    const fade = Math.max(0, Math.min(1, (62 - age) / 20));
    ctx.globalAlpha = Math.max(light, power * fade) * Math.min(1, t / 6) * Math.max(0, Math.min(1, (61 - t) / 12));
    ctx.fillStyle = snow ? '#EDF6FF' : festival ? paper[i % paper.length] : leaves[i % leaves.length];
    if (festival) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(phase);
      ctx.fillRect(-3, -7, 2 + 6 * Math.abs(Math.sin(phase)), 15);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.ellipse(x, y, snow ? 5 : 10, snow ? 2 : 1 + 4 * Math.abs(Math.cos(phase)), snow ? -0.3 * side : phase, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

// A hot spray at the furnace or drum, with the longest trails on the
// fastest flecks and a softer pool of light at the source.
export function drawSparks(ctx: Context, pulse: StageBurst, x: number, y: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = pulse.light;
  glow(ctx, x, y, 186, '#FF7F17');
  ctx.lineCap = 'round';
  for (let i = 0; i < 48; i++) {
    const t = pulse.age - i * 11 % 24;
    if (t <= 0 || t >= 42) continue;
    const vx = Math.sin(i * 7) * (3 + i % 7);
    const vy = (7 + i * 5 % 9) * pulse.power;
    const px = x + vx * t;
    const py = y - vy * t + 0.17 * t * t;
    if (py > y) continue;
    ctx.globalAlpha = pulse.light * (1 - t / 42);
    ctx.lineWidth = 2 + i % 3;
    ctx.strokeStyle = i % 3 ? '#FFC342' : '#FFF4DE';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - vx * 1.8, py + (vy - 0.34 * t) * 1.8);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFestivalBurst(ctx: Context, pulse: StageBurst) {
  if (pulse.power < 0.6) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  for (const [index, color] of ['#FFBD3E', '#FF75AB', '#76F0FF'].entries()) {
    const t = pulse.age - index * 14 - 3;
    if (t < 0 || t >= 48) continue;
    const x = 780 + (pulse.position - 0.5) * 220 + [0, -233, 207][index];
    const y = [278, 329, 263][index];
    const r = (1 - Math.exp(-t / 12)) * (index ? 104 : 152);
    const fade = Math.min(1, (66 - pulse.age) / 12);
    if (fade <= 0) break;
    ctx.globalAlpha = pulse.power * Math.min(1, t / 3) * (1 - (t / 48) ** 2) * fade;
    glow(ctx, x, y, 126, color);
    for (let i = 0; i < 36; i++) {
      const a = i * TAU / 36;
      const dx = Math.cos(a) * r * (i % 2 ? 1 : 0.66);
      const dy = Math.sin(a) * r * (i % 2 ? 1 : 0.66);
      ctx.strokeStyle = i % 3 ? color : '#FFF4D4';
      ctx.lineWidth = i % 2 ? 4 : 3;
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy + t * t * 0.035);
      ctx.lineTo(x + dx * 0.8, y + dy * 0.8 + t * t * 0.025);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawDiscoFan(ctx: Context, light: number, t: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = light;
  glow(ctx, 838, 216, 164, '#82FAFF');
  for (let i = -4; i <= 4; i++) {
    const x = 836 + i * 200 + 146 * Math.sin(t / 16 + i * 0.44);
    const beam = ctx.createLinearGradient(0, 220, 0, 690);
    beam.addColorStop(0, '#FFFFFF95');
    beam.addColorStop(0.55, i % 2 ? '#FF42AA5C' : '#28EDFF63');
    beam.addColorStop(1, 'transparent');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(839 + i * 10, 226);
    ctx.lineTo(x - 82, 690);
    ctx.lineTo(x + 82, 690);
    ctx.fill();
  }
  ctx.restore();
}
