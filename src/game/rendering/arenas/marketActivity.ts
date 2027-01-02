import { countdownWindow } from '../arenaHelpers';

// Coordinates follow the 1672 x 941 painting. Draw these between the bridge
// and the market so the boat can pass behind either bank without a visible cut.
export function drawCanal(ctx: CanvasRenderingContext2D, boat: HTMLImageElement, pan: number, t: number) {
  // Allow room for the hull and wake to clear both stalls even at KO zoom.
  const x = 72 + (758 + t * 0.65) % 1400;
  ctx.save();
  ctx.translate(pan * 0.47, 0);
  ctx.drawImage(boat, x, 470 + 1.3 * Math.sin(t / 37));

  // The wake trails the oar. Small broken highlights catch the light below
  // the boat and along the banks without moving the painted waterline.
  ctx.fillStyle = '#ffe7a6';
  for (let i = 0; i < 26; i++) {
    const phase = t / (18 + i % 8) + i * 23;
    ctx.globalAlpha = (1 + Math.sin(phase)) * 0.22;
    const sx = i < 5 ? x + 28 - i * 13 : i < 12 ? x + 122 : 560 + i * 173 % 714;
    const sy = i < 5 ? 528 + i * 2 : 532 + i * 17 % 38;
    ctx.fillRect(sx + 6 * Math.cos(phase), sy, 5 + 6 * (1 + Math.sin(phase)), 1.5);
  }
  ctx.restore();
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, 'transparent');
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

// Pivot each lantern at the attachment on the same quadratic as the cord.
const lanterns = [0.08, 0.34, 0.62, 0.89];

export function drawHangingLanterns(
  ctx: CanvasRenderingContext2D, lamp: HTMLImageElement, t: number, remaining: number, reaction = 0,
) {
  const gust = Math.sin(Math.PI * (countdownWindow(remaining, 80, 65) ?? 0));
  ctx.save();
  ctx.strokeStyle = '#231b1c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(434, 167);
  ctx.quadraticCurveTo(838, 259, 1242, 147);
  ctx.stroke();
  for (const u of lanterns) {
    const x = 434 + u * 808;
    const y = 167 + u * (184 - 204 * u);
    const wind = Math.sin(t / 39 - u * 3) + 0.42 * Math.sin(t / 21 - u * 4);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(wind * (0.07 + 0.15 * gust) + reaction * 0.26 * Math.sin(t / 8 - u * 3));
    ctx.drawImage(lamp, -24, -7, 48, 86);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.33 + 0.08 * Math.sin(t / 16 + 13 * u);
    ctx.globalAlpha += reaction * 0.48;
    glow(ctx, 0, 30, 46 + 42 * reaction, '#ff9c27');
    ctx.restore();
  }

  // Petals loosen from the canopy and drift in the same breeze as the cord.
  ctx.fillStyle = '#ffead8';
  for (let i = 0; i < 10; i++) {
    const age = ((t + i * 137) % 465) / 465;
    const phase = age * 14 + i;
    const x = 1070 + (i * 173) % 480 - age * (210 + gust * 180) + Math.sin(phase) * 46;
    const y = 40 + age * 610 + 12 * Math.sin(phase * 2);
    ctx.globalAlpha = 0.72 * Math.sin(age * Math.PI);
    ctx.beginPath();
    ctx.ellipse(x, y, 4, 0.5 + 2 * Math.abs(Math.cos(phase)), phase, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawKitchen(ctx: CanvasRenderingContext2D, t: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  // Overlapping wisps rising from the steamers and wok.
  for (const x of [154, 265, 302]) {
    for (let i = 0; i < 5; i++) {
      const age = ((t + i * 21 + x) % 105) / 105;
      const rise = x === 154 ? 465 : x === 265 ? 390 : 426;
      ctx.globalAlpha = 0.32 * Math.sin(age * Math.PI);
      glow(ctx, x + 26 * age + Math.sin(age * 9 + x) * 9, rise - age * 113,
        10 + age * 32, '#ffe3c4');
    }
  }
  ctx.globalAlpha = 0.64 + 0.11 * Math.sin(t / 3) + 0.18 * Math.sin(t / 7);
  glow(ctx, 152, 510, 76, '#ff780e');
  for (let i = 0; i < 9; i++) {
    const x = 122 + i * 7;
    const height = 21 + 6 * Math.sin(i + t / 3) + 9 * Math.cos(6 * i + t / 5);
    ctx.fillStyle = i % 2 ? '#ff962d' : '#ffe791';
    ctx.beginPath();
    ctx.moveTo(x - 5, 518);
    ctx.quadraticCurveTo(x + 1, 512, x + 7 * Math.sin(t / 4 + i), 518 - height);
    ctx.lineTo(x + 5, 518);
    ctx.fill();
  }
  ctx.restore();
}
