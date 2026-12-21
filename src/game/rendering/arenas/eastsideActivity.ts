import { STAGE_WIDTH } from '../../engine/constants';

export function signBrightness(t: number, flickerWindow: number | null) {
  let pulse = 0.72 + Math.sin(t * 0.06) * 0.18;
  if (flickerWindow !== null) {
    const buzz = Math.sin(t * 0.7) * Math.cos(t * 1.13);
    if (buzz > 0.45) pulse = 0.25;
  }
  return pulse;
}

export function drawStrayBall(
  ctx: CanvasRenderingContext2D, progress: number | null, offset: number, baseline: number,
) {
  if (progress === null) return;
  const bx = STAGE_WIDTH + 30 - progress * (STAGE_WIDTH + 90) + offset;
  const bounce = Math.abs(Math.sin(progress * Math.PI * 5.5)) * 78 * (1 - progress * 0.35);
  const by = baseline - 12 - bounce;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(-progress * 18);
  ctx.fillStyle = '#EA580C';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#431407';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(11, 0);
  ctx.moveTo(0, -11);
  ctx.lineTo(0, 11);
  ctx.stroke();
  ctx.restore();
}

// A shot from out of frame drops through the hoop during the mid-round
// sign flicker. Time is relative to the first contact with the blacktop.
export function drawCourtShot(ctx: CanvasRenderingContext2D, remaining: number) {
  const t = (51 - remaining) * 60;
  if (t < -58 || t > 400) return;
  const x = 1312 - 3.45 * t;
  // The net takes some speed off the first rebound. Shorten the flight
  // after each subsequent contact, then let the ball roll off court.
  const halfGravity = 0.11;
  let age = t;
  let velocity = t < 0 ? -20.6 : 11;
  while (velocity > 1 && age > velocity / halfGravity) {
    age -= velocity / halfGravity;
    velocity *= 0.64;
  }
  const height = Math.max(0, age * (velocity - halfGravity * age));
  const y = 630 - height;
  ctx.save();
  ctx.fillStyle = `rgba(24, 13, 25, ${0.55 / (1 + height / 30)})`;
  ctx.beginPath();
  ctx.ellipse(x, 649, 19, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  const leather = ctx.createRadialGradient(-7, -7, 1, 0, 0, 20);
  leather.addColorStop(0, '#fbab4a');
  leather.addColorStop(0.6, '#c7601e');
  leather.addColorStop(1, '#722d1a');
  ctx.fillStyle = leather;
  ctx.strokeStyle = '#411d14';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.rotate(-t * 0.17);
  ctx.beginPath();
  ctx.moveTo(-19, 0);
  ctx.lineTo(19, 0);
  ctx.moveTo(0, -19);
  ctx.lineTo(0, 19);
  for (const side of [-1, 1]) {
    ctx.moveTo(side * 12, -15);
    ctx.quadraticCurveTo(side * 2, 0, side * 12, 15);
  }
  ctx.stroke();
  ctx.restore();
  // Keep the front of the rim and the crossing cords in front of the ball.
  if (y > 215 && y < 334) {
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = '#9c381b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(1327, 229);
    ctx.quadraticCurveTo(1374, 248, 1420, 228);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#ffdfad';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      ctx.moveTo(1336 + i * 9, 237);
      ctx.lineTo(1370 + i * 6, 311);
      ctx.moveTo(1371 + i * 9, 237);
      ctx.lineTo(1350 + i * 6, 311);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDuskLeaves(ctx: CanvasRenderingContext2D, t: number, remaining: number) {
  // Gentle drifting dusk leaves (speed up during late-round gust < 25s)
  const leafCount = remaining <= 25 ? 11 : 6;
  const leafSpeed = remaining <= 25 ? 2.1 : 1;
  ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
  for (let i = 0; i < leafCount; i++) {
    const lx = ((t * leafSpeed * (0.8 + (i % 5) * 0.15) + i * 145) % (STAGE_WIDTH + 60)) - 30;
    const ly = 135 + (i % 6) * 42 + Math.sin(t * 0.04 + i) * 14;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 4, 2, t * 0.05 + i, 0, Math.PI * 2);
    ctx.fill();
  }
}
