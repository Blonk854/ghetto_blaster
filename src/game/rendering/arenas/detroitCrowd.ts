import type { MatchState } from '../../types';
import { createCrowdAnimator, drawCheer } from './spectatorAnimation';

const glance = [4, 5, 5, 5, 5, 4];
const shout = [4, 5, 6, 6, 7, 7, 7, 7, 7, 7, 6, 6, 5, 4];

// Each row has its own pause between gestures. Stagger the replies on
// opposite sides of the car and leave time to warm up between exchanges.
const watchBlock = createCrowdAnimator([
  { // Cup both hands and blow on them.
    x: 72, y: 658, period: 283, offset: 43, pace: 6,
    idle: [1, 2, 3, 3, 3, 3, 2, 2, 3, 3, 3, 2, 1],
    watch: [0, 1, 1, 1, 4, 4], notice: glance, cheer: shout,
  },
  { // Rub hands together, then pull up the collar.
    x: 198, y: 647, period: 356, offset: 129, pace: 6,
    idle: [1, 2, 1, 2, 1, 2, 3, 3, 3, 3, 3, 2, 1],
    watch: [0, 1, 2, 1, 2, 1, 4], notice: [4, 5, 5, 6, 6, 5, 4], cheer: shout,
  },
  { // Check on the two beside the fire.
    x: 310, y: 650, period: 327, offset: 16, pace: 7,
    idle: [1, 2, 2, 2, 2, 2, 1, 3, 3, 4],
    watch: [0, 3, 3, 3, 4], notice: [3, 5, 6, 6, 5, 4],
    cheer: [3, 5, 5, 6, 7, 7, 7, 7, 6, 7, 7, 7, 6, 5, 4],
  },
  { // Turn the shop rag over, wiping one hand at a time.
    x: 1340, y: 651, period: 269, offset: 5, pace: 5,
    idle: [1, 1, 2, 2, 1, 2, 1, 2, 2, 3, 3, 3, 3, 4],
    watch: [0, 3, 3, 3, 4, 4], notice: glance, cheer: shout,
  },
  {
    x: 1497, y: 648, period: 383, offset: 82, pace: 6,
    idle: [1, 2, 2, 3, 3, 3, 3, 2, 2, 1],
    watch: [0, 1, 1, 1, 4, 4, 4], notice: glance,
    cheer: [4, 5, 5, 6, 7, 6, 7, 6, 6, 7, 6, 7, 6, 5, 4],
  },
  {
    x: 1600, y: 656, period: 383, offset: 34, pace: 6,
    idle: [1, 1, 2, 2, 3, 3, 3, 3, 2, 1],
    watch: [0, 1, 1, 2, 2, 2, 4], notice: [4, 5, 6, 6, 6, 5, 4],
    cheer: [4, 5, 6, 6, 6, 7, 7, 7, 7, 7, 7, 6, 6, 5, 4],
  },
]);

// Breath moves outward first, then rises and is carried downwind.
function drawBreath(ctx: CanvasRenderingContext2D, x: number, y: number, row: number, t: number) {
  const age = ((t + row * 47) % (186 + row * 11)) / 55;
  if (age >= 1) return;
  const facing = row < 3 ? 1 : -1;
  ctx.save();
  ctx.translate(x + facing * (20 + 34 * age) + 38 * age ** 2, y - age * 29);
  ctx.scale(1.6, 1);
  const mist = ctx.createRadialGradient(0, 0, 0, 0, 0, 5 + age * 20);
  mist.addColorStop(0, '#e4edfa');
  mist.addColorStop(1, 'transparent');
  ctx.fillStyle = mist;
  ctx.globalAlpha = 0.32 * Math.sin(Math.PI * age);
  ctx.fillRect(-26, -26, 52, 52);
  ctx.restore();
}

const faceHeights = [230, 210, 231, 221, 208, 240];

export function drawDetroitCrowd(
  ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, t: number, match?: MatchState,
) {
  ctx.fillStyle = '#0b0d15a8';
  watchBlock(t, match, ({ x, y }, row, frame, accent) => {
    ctx.beginPath();
    ctx.ellipse(x, y - 3, 54, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCheer(ctx, x, y - faceHeights[row] - 42, 1, accent);
    ctx.drawImage(sheet, frame * 240, row * 320, 240, 320, x - 120, y - 314, 240, 320);
    drawBreath(ctx, x, y - faceHeights[row], row, t);
  });
}
