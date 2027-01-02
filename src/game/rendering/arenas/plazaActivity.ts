import type { MatchState } from '../../types';
import { createCrowdAnimator, drawCheer } from './spectatorAnimation';

const glance = [4, 5, 5, 5, 5, 4];
const cheer = [4, 5, 6, 6, 7, 7, 7, 7, 6, 6, 7, 7, 7, 6, 5, 4];
const watch = [0, 4, 4, 5, 5, 4, 4];

// The taquero and the DJ are behind the two groups. Keep the order of
// the drawings in the sheet independent of the order we paint them in.
const animate = createCrowdAnimator([
  { // Chop, look up from the counter, return to chopping.
    row: 7, x: 104, y: 490, period: 192, offset: 3, pace: 5,
    idle: [1, 2, 1, 2, 1, 2, 1, 2, 3, 3, 2, 1, 2],
    watch: [0, 1, 2, 1, 2, 3, 4, 4, 4, 3],
    notice: [3, 4, 5, 5, 5, 4, 3],
    cheer: [3, 4, 5, 6, 6, 6, 7, 7, 7, 7, 6, 5, 4, 3],
  },
  { // Drop one headphone to catch the crowd.
    row: 8, x: 1541, y: 383, period: 403, offset: 137, pace: 6,
    idle: [3, 4, 5, 6, 6, 6, 6, 6, 5, 4, 3],
    watch: [0, 3, 4, 4, 4, 3], notice: glance, cheer,
  },
  { // He points out the fight to his friend, who laughs a little later.
    row: 0, x: 195, y: 679, period: 324, offset: 18, pace: 6,
    idle: [1, 2, 2, 3, 3, 3, 3, 2, 2, 1],
    watch, notice: glance, cheer,
  },
  {
    row: 1, x: 326, y: 677, period: 324, offset: 50, pace: 5,
    idle: [1, 2, 2, 3, 3, 2, 2, 3, 3, 3, 2, 2, 1],
    watch: [0, 1, 1, 2, 1, 1, 4], notice: [4, 5, 5, 6, 6, 5, 4], cheer,
  },
  { // Adjust the cap and fold his arms again.
    row: 2, x: 452, y: 674, period: 422, offset: 95, pace: 6,
    idle: [1, 2, 3, 3, 3, 2, 2, 3, 3, 2, 1],
    watch, notice: glance, cheer: [4, 5, 5, 6, 6, 7, 7, 7, 7, 7, 6, 5, 4],
  },
  {
    row: 3, x: 1240, y: 672, period: 351, offset: 312, pace: 6,
    idle: [1, 2, 3, 3, 3, 3, 2, 1, 4, 4],
    watch: [0, 1, 1, 2, 2, 2, 1, 4], notice: [1, 5, 5, 6, 6, 5, 4], cheer,
  },
  { // Lean in from the first step.
    row: 5, x: 1451, y: 643, period: 283, offset: 178, pace: 6,
    idle: [1, 2, 2, 3, 3, 2, 3, 3, 2, 1], watch, notice: glance, cheer,
  },
  {
    row: 4, x: 1349, y: 679, period: 351, offset: 14, pace: 5,
    idle: [1, 2, 3, 3, 2, 2, 3, 3, 3, 2, 1], watch, notice: glance,
    cheer: [4, 5, 6, 7, 6, 7, 6, 7, 6, 6, 7, 6, 7, 6, 5, 4],
  },
  { // Take a sip between exchanges.
    row: 6, x: 1552, y: 681, period: 448, offset: 84, pace: 7,
    idle: [1, 2, 3, 3, 3, 3, 2, 1, 4, 4, 4],
    watch: [0, 1, 1, 2, 2, 2, 1, 4], notice: glance, cheer,
  },
]);

export function drawNeighbors(
  ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, t: number, beat: number, match?: MatchState,
) {
  ctx.fillStyle = '#1d13246e';
  animate(t, match, ({ row, x, y }, _, gesture, accent) => {
    if (row < 7) {
      ctx.beginPath();
      ctx.ellipse(x, y - 3, 53, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (row < 7) drawCheer(ctx, x, y - 270, 1, accent);
    const frame = row === 8 && !gesture ? [0, 1, 2, 3, 2, 1, 2, 1][Math.floor(beat * 4) % 8] : gesture;
    ctx.drawImage(sheet, frame * 240, row * 320, 240, 320, x - 120, y - 314, 240, 320);
  });
}

const turn = [0, 0, 1, 2, 3, 4, 5, 6, 7, 7, 7, 0, 0, 1, 1, 0];

export function drawDancers(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, beat: number) {
  const step = Math.floor(beat * 4);
  const frame = turn[step % turn.length];
  ctx.drawImage(sheet, frame * 96, 0, 96, 112, 888, 383, 96, 112);
  ctx.drawImage(sheet, (step + 3) % 8 * 96, 112, 96, 112, 1035, 383, 96, 112);
}
