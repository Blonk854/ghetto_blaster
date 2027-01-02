import type { StagePulse } from './arenaReaction';
import { countdownWindow } from '../arenaHelpers';

export { drawSpectators } from './westgateSpectators';

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, 'transparent');
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// All coordinates below are in the original painting, before camera parallax.
export function drawSkyActivity(ctx: CanvasRenderingContext2D, blimp: HTMLImageElement, t: number) {
  const x = 1752 - (t * 0.48 + 302) % 1840;
  const y = 261 + 11 * Math.sin(t / 110);
  ctx.drawImage(blimp, x, y);
  if (t % 96 < 9) glow(ctx, x + 70, y + 6, 6, '#ffdd95');
  if ((t + 30) % 130 < 20) glow(ctx, 774, 369, 8, '#ff6435');
  if (t % 110 < 18) glow(ctx, 1380, 325, 7, '#ff8549');
}

export function drawVentMist(ctx: CanvasRenderingContext2D, t: number) {
  // Short gusts rise out of the grille, drifting left as they disperse.
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const age = ((t + 300 - i * 12) % 300) / 110;
    if (age >= 1) continue;
    const x = 1356 - age * 94 + Math.sin(age * 6 + i) * 12;
    const y = 526 - age * 125;
    ctx.globalAlpha = Math.sin(age * Math.PI) * 0.13;
    glow(ctx, x, y, 18 + age * 52, '#ffe4c8');
  }
  ctx.restore();
}

export function drawArcadeLights(ctx: CanvasRenderingContext2D, t: number, remaining: number, reaction?: StagePulse) {
  const surge = countdownWindow(remaining, 52, 35);
  const cycle = surge === null ? 198 : 84;
  const sweep = (t % cycle) / cycle;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  for (const burst of reaction?.bursts ?? []) {
    // A neon chase crosses the marquee, then lights each cabinet in turn.
    ctx.globalAlpha = burst.light;
    const x = 128 + 460 * Math.min(1, burst.age / 32);
    glow(ctx, x, 332 + x * 0.104, 167, '#FF489C');
    glow(ctx, x, 332 + x * 0.104, 55, '#FFEEBF');
    for (const [i, screen] of [196, 290, 370].entries()) {
      ctx.globalAlpha = burst.light * (0.45 + 0.55 * Math.cos(burst.age * 0.18 - i) ** 2);
      glow(ctx, screen, 563, 87, i === 1 ? '#FF649C' : '#72E9FF');
    }
    ctx.globalAlpha = 1;
  }
  // Follow the six angled gold tubes, chasing from the bottom to the top.
  for (let i = 0; i < 3; i++) {
    const brightness = Math.max(0, Math.cos(sweep * Math.PI * 6 + i * 1.55));
    ctx.strokeStyle = `rgba(255, 220, 114, ${brightness * 0.82})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(56 + 6 * i, 338 + 20 * i);
    ctx.lineTo(148 + 5 * i, 359 + 18 * i);
    ctx.moveTo(554 - 5 * i, 406 + 13 * i);
    ctx.lineTo(608 - 5 * i, 398 + 14 * i);
    ctx.stroke();
  }
  const pulse = 0.5 - Math.cos(sweep * Math.PI * 4) * 0.5;
  ctx.strokeStyle = `rgba(255, 119, 150, ${0.6 * pulse})`;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(245, 319);
  ctx.bezierCurveTo(282, 234, 406, 253, 435, 340);
  ctx.stroke();
  // A soft travelling highlight across the letters and a staggered flicker
  // inside the three cabinets, safely behind the player silhouettes.
  const x = 50 + sweep * 620;
  glow(ctx, x, 341 + x * 0.104, 85, '#ffd1bd9a');
  for (const [index, screen] of [196, 290, 370].entries()) {
    const phase = t + index * 37;
    if (phase % 94 < 23) glow(ctx, screen, 563, 27, '#87dcff95');
  }
  ctx.restore();
}
