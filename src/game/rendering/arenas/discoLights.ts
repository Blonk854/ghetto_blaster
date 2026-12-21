import { clamp01 } from '../arenaHelpers';

const TAU = 2 * Math.PI;

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  light.addColorStop(0, color);
  light.addColorStop(1, 'transparent');
  ctx.fillStyle = light;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

export function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  glow(ctx, x, y, radius, radius, '#fff4cbbe');
  ctx.fillStyle = '#fffce6';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = i * TAU / 16 + 0.25;
    const length = radius * (i % 2 ? 0.09 : i % 4 ? 0.5 : 1);
    ctx.lineTo(x + length * Math.cos(angle), y + length * Math.sin(angle));
  }
  ctx.closePath();
  ctx.fill();
}

// A strip of chain above 32 rotations of a spherical mirror grid. Four
// columns of tiles advance during one loop, with the light fixed in space.
export function drawMirrorBall(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, t: number, pulse: number) {
  const frame = Math.floor(t / 2) % 32;
  ctx.drawImage(sheet, 0, 0, 252, 308, 719, 0, 252, 308);
  ctx.drawImage(sheet, frame % 8 * 192, 308 + Math.floor(frame / 8) * 192, 192, 192, 742, 111, 192, 192);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const [x, y, delay] of [[787, 195, 5], [869, 256, 26], [810, 144, 51]]) {
    const pass = ((t + delay) % 72) / 72;
    if (pass > 0.36) continue;
    ctx.globalAlpha = Math.sin(Math.PI * pass / 0.36);
    sparkle(ctx, x + 27 * pass, y, 14 + 8 * pulse);
  }
  ctx.globalAlpha = 0.65 + 0.35 * pulse;
  sparkle(ctx, 903, 146, 42 + 12 * pulse);
  ctx.restore();
}

// Each glint follows the same arc across the rafters and the floor, but
// the light stretches into streaks where it hits the polished boards.
export function drawReflections(
  ctx: CanvasRenderingContext2D, t: number, floor: boolean, intensity: number,
) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const count = floor ? 42 : 68;
  for (let i = 0; i < count; i++) {
    const phase = t * 0.008 + i * 2.4;
    const size = 2 + (i % 5);
    const x = 836 + Math.sin(phase) * (480 + (i * 109) % 470);
    const y = (floor ? 796 : 166) + Math.cos(phase) * (24 + i * 23 % (floor ? 84 : 153));
    ctx.globalAlpha = intensity * (0.45 + 0.44 * Math.cos(phase * 6 + i));
    ctx.fillStyle = i % 3 ? '#46f9ff' : '#ffce79';
    ctx.fillRect(x, y, floor ? size * 3.6 : size, floor ? size * 0.55 : size);
  }

  // Two soft pools follow the spots. Leave the fighter silhouettes clear.
  ctx.globalAlpha = intensity;
  for (const side of [-1, 1]) {
    const x = 836 + side * 535 + Math.sin(t * 0.016 + side) * 260;
    const color = side === 1 ? '#ff9f4555' : '#19ecff66';
    if (floor) {
      glow(ctx, x, 791, 265, 73, color);
    } else {
      const lamp = side === 1 ? 1094 : 597;
      const beam = ctx.createLinearGradient(lamp, 276, lamp, 600);
      beam.addColorStop(0, color);
      beam.addColorStop(1, 'transparent');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lamp - 13, 276);
      ctx.lineTo(lamp + 13, 276);
      ctx.lineTo((x + lamp) / 2 + 150, 600);
      ctx.lineTo((x + lamp) / 2 - 150, 600);
      ctx.fill();
    }
  }
  ctx.restore();
}

const upperBulbs = [84, 103, 149, 168, 183, 202, 216, 230, 246, 261, 305, 322, 337, 353, 373, 390, 405, 420, 443, 465, 492, 516, 529];
const lowerBulbs = [81, 102, 123, 141, 159, 180, 201, 221, 241, 262, 282, 306, 327, 351, 372, 391, 405, 419, 436, 454, 472, 489, 503, 520];

export function drawBoothLights(ctx: CanvasRenderingContext2D, beat: number, pulse: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  // Chase the two rows of bulbs in opposite directions.
  for (const bulbs of [upperBulbs, lowerBulbs]) {
    for (const [i, x] of bulbs.entries()) {
      const top = bulbs === upperBulbs;
      const phase = beat * TAU + (top ? -i : i) * TAU / 8;
      const amount = clamp01(Math.cos(phase));
      if (amount < 0.2) continue;
      const y = top ? 149 + x * 0.13 : 248 + x * 0.092;
      ctx.globalAlpha = amount * amount;
      glow(ctx, x, y, 15, 15, '#ffae38');
      ctx.fillStyle = '#fff6d4';
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 0.4 + pulse * 0.5;
  glow(ctx, 246, 130, 186, 64, '#08ffd047');
  for (const [x, y] of [[1237, 203], [1610, 160]]) {
    glow(ctx, x, y, 44, 42, '#55ceff42');
    ctx.strokeStyle = '#ffc9846e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(x, y, 21 + 4 * pulse, 24 + 4 * pulse, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.transform(1, -0.1, 0, 1, 1395, 224);
  ctx.fillStyle = '#131922';
  ctx.fillRect(-1, -14, 56, 16);
  for (let i = 0; i < 11; i++) {
    const level = 1 + Math.floor(2 * pulse + 1.5 * (1 + Math.sin(beat * 5 + i * 2.4)));
    for (let j = 0; j < level; j++) {
      ctx.fillStyle = j < 3 ? '#7def98' : j === 3 ? '#ffce48' : '#ff6340';
      ctx.fillRect(i * 5, -2.7 * j - 2, 3.6, 2);
    }
  }
  ctx.restore();
}
