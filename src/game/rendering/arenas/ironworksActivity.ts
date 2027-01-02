import { clamp01, countdownWindow } from '../arenaHelpers';

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, 'transparent');
  ctx.fillStyle = light;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function ease(t: number) {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
}

function drawHoist(ctx: CanvasRenderingContext2D, hoist: HTMLImageElement, t: number) {
  // Pay out cable, pause under load, then winch it back in. The sling and
  // beam stay rigid below the hook while the cable length changes.
  const cycle = t % 708;
  const travel = ease((cycle - 42) / 185) - ease((cycle - 337) / 226);
  const drop = 72 * travel;
  const sway = Math.sin(t / 39) * (5 + 6 * travel);
  ctx.save();
  ctx.translate(1309, 146);
  ctx.rotate(-Math.atan2(sway, 70 + drop));
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#1e1823';
  ctx.beginPath();
  for (const x of [-12, -5, 5, 12]) {
    ctx.moveTo(x, -4);
    ctx.lineTo(x * 0.84, 64 + drop);
  }
  ctx.stroke();
  ctx.drawImage(hoist, 0, 40, 170, 152, -85, 50 + drop, 170, 152);
  ctx.restore();
  ctx.drawImage(hoist, 0, 0, 55, 37, 1283, 118, 55, 37);
}

function drawFurnace(ctx: CanvasRenderingContext2D, t: number, surge: number) {
  const flicker = 0.48 + Math.sin(t / 13) * 0.16 + Math.sin(t / 3.1) * 0.08 + surge * 0.28;
  ctx.globalAlpha = flicker;
  glow(ctx, 193, 477, 129, '#ff8709');
  glow(ctx, 185, 411, 58, '#ffcc63');
  ctx.globalAlpha = 1;

  // Molten flecks arc out of the receiving pot. Stagger the lifetimes
  // so the burst breaks up into a few stragglers as the heat subsides.
  for (let i = 0; i < 23; i++) {
    const age = (t + i * 31) % (47 + i % 6 * 6);
    if (age > 36 || (i > 12 && surge < 0.4)) continue;
    const vx = Math.sin(i * 4.1) * (1.5 + i % 4 * 0.63);
    const vy = 3.2 + i % 5 * 0.78;
    const x = 196 + vx * age;
    const y = 482 - vy * age + 0.095 * age * age;
    ctx.globalAlpha = 1 - age / 36;
    ctx.strokeStyle = i % 3 === 0 ? '#ffe2ad' : '#ffae43';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - vx, y + vy - 0.19 * age);
    ctx.stroke();
  }
}

export function drawIronworksMachinery(
  ctx: CanvasRenderingContext2D, dock: HTMLImageElement, hoist: HTMLImageElement,
  headroom: number, t: number, remaining: number, reaction = 0,
) {
  drawHoist(ctx, hoist, t);
  const surge = Math.max(reaction, Math.sin(Math.PI * (countdownWindow(remaining, 50, 34) ?? 0)));

  // Rotate the original fan in its foreshortened housing, behind the rim.
  ctx.save();
  ctx.translate(495, 357);
  ctx.scale(41, 55);
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, 2 * Math.PI);
  ctx.clip();
  ctx.rotate(t * 0.077);
  ctx.drawImage(dock, 454, headroom + 302, 82, 110, -1, -1, 2, 2);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(495, 357, 12, 14, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(dock, 482, headroom + 342, 26, 30, 482, 342, 26, 30);
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  drawFurnace(ctx, t, surge);
  if (reaction > 0) {
    ctx.globalAlpha = reaction * 0.68;
    glow(ctx, 1420, 437, 86, '#FF9712');
    glow(ctx, 552, 378, 94, '#C0E9FF');
  }
  for (let i = 0; i < 7; i++) {
    const age = ((t + 246 - i * 12) % 246) / 116;
    if (age >= 1) continue;
    ctx.globalAlpha = Math.sin(age * Math.PI) * (0.16 + surge * 0.12);
    glow(ctx, 552 + age * 103, 378 - age * 108 + 9 * Math.sin(age * 8 + i),
      13 + age * 54, '#dce6ff');
  }
  ctx.globalAlpha = Math.pow(0.5 + Math.cos(t / 14) * 0.5, 4);
  glow(ctx, 1256, 23, 41, '#ff3822');
  ctx.globalAlpha = Math.pow(0.5 + Math.sin(t / 10) * 0.5, 6);
  glow(ctx, 1420, 437, 33, '#ffaf32');
  ctx.restore();
}

// Parts of the forklift sit in front of the seated driver. Restore those
// pieces from the same dock layer so he stays inside the cab at every zoom.
export function drawCabFrame(ctx: CanvasRenderingContext2D, dock: HTMLImageElement, headroom: number) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(1421, 443);
  ctx.lineTo(1430, 443);
  ctx.lineTo(1402, 575);
  ctx.lineTo(1441, 575);
  ctx.lineTo(1450, 551);
  ctx.lineTo(1504, 547);
  ctx.lineTo(1504, 606);
  ctx.lineTo(1382, 606);
  ctx.lineTo(1382, 540);
  ctx.lineTo(1399, 540);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(dock, 1380, 440 + headroom, 126, 168, 1380, 440, 126, 168);
  ctx.restore();
}
