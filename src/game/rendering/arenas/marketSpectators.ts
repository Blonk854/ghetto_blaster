import type { MatchState } from '../../types';
import { createCrowdAnimator, drawCheer } from './spectatorAnimation';

// One row per spectator. The row order also determines how long each
// spectator takes to notice a hit in the shared crowd animator.
const animateMarket = createCrowdAnimator([
  { // Offer a bowl and wait for an answer.
    x: 211, y: 660, scale: 0.88, period: 361, offset: 123, pace: 6,
    idle: [1, 2, 3, 3, 3, 3, 3, 2, 2, 1, 4],
    watch: [0, 1, 1, 4, 5, 5, 5, 4],
    notice: [4, 5, 5, 5, 6, 6, 5, 4],
    cheer: [5, 5, 6, 7, 7, 7, 7, 6, 6, 7, 7, 6, 5, 4],
  },
  { // He tells the story first. His companion laughs a beat later.
    x: 347, y: 652, scale: 0.87, period: 339, offset: 18, pace: 6,
    idle: [1, 1, 2, 3, 3, 2, 2, 3, 3, 3, 2, 1],
    watch: [0, 4, 5, 5, 5, 4],
    notice: [4, 5, 5, 5, 6, 6, 5, 4],
    cheer: [4, 5, 6, 7, 7, 7, 7, 6, 6, 7, 7, 6, 5, 4],
  },
  {
    x: 415, y: 647, scale: 0.79, period: 339, offset: 56, pace: 5,
    idle: [1, 2, 3, 3, 2, 3, 3, 3, 2, 2, 1, 4, 4],
    watch: [0, 4, 4, 5, 5, 4, 4],
    notice: [4, 5, 5, 5, 5, 4, 4],
    cheer: [4, 5, 6, 7, 6, 5, 6, 7, 6, 5, 6, 7, 7, 6, 5, 4],
  },
  { // Fan in short strokes, pausing behind the fan between sets.
    x: 1481, y: 651, scale: 0.91, period: 239, offset: 5, pace: 5,
    idle: [1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 3, 2, 1, 2, 3, 3, 2, 1],
    watch: [0, 1, 2, 3, 4, 5, 5, 5, 4, 3, 2, 1],
    notice: [1, 2, 4, 5, 5, 5, 5, 4, 2, 1],
    cheer: [1, 2, 4, 5, 5, 6, 6, 7, 7, 7, 6, 6, 5, 4, 2, 1],
  },
  { // Check the teapot lid, keeping the tray level.
    x: 1590, y: 651, scale: 0.87, period: 427, offset: 78, pace: 6,
    idle: [1, 2, 3, 3, 3, 2, 3, 3, 2, 1],
    watch: [0, 4, 4, 4, 5, 5, 4, 4],
    notice: [4, 5, 5, 5, 5, 4, 4],
    cheer: [4, 5, 6, 6, 7, 7, 7, 6, 6, 6, 5, 5, 4],
  },
  { // The old man takes a long sip and calls out the winning strike.
    x: 1330, y: 641, scale: 0.71, period: 409, offset: 39, pace: 7,
    idle: [1, 2, 3, 3, 3, 3, 3, 2, 2, 1],
    watch: [0, 4, 4, 4, 4, 0],
    notice: [4, 4, 5, 5, 5, 5, 4],
    cheer: [4, 5, 5, 6, 6, 7, 7, 7, 7, 7, 7, 6, 6, 5, 4],
  },
  { // Stir, lift the wok, toss and catch.
    x: 108, y: 518, scale: 0.59, period: 209, offset: 10, pace: 5,
    idle: [1, 2, 2, 1, 1, 2, 3, 4, 4, 3, 2, 2, 1],
    watch: [0, 1, 2, 2, 1, 2, 2, 1],
    notice: [5, 5, 5, 5, 0],
    cheer: [5, 5, 6, 7, 7, 7, 7, 6, 6, 5, 5],
  },
  { // Adjust the cap, then lean back on the handlebars.
    x: 526, y: 519, scale: 0.41, period: 381, offset: 190, pace: 6,
    idle: [1, 2, 3, 3, 2, 3, 3, 3, 2, 1, 4],
    watch: [0, 4, 5, 5, 5, 5, 4],
    notice: [4, 5, 5, 5, 6, 5, 4],
    cheer: [4, 5, 6, 7, 7, 7, 6, 7, 7, 7, 6, 5, 4],
  },
  { // Rest his chin on one hand, then lean over the balcony.
    x: 1445, y: 227, scale: 0.36, period: 309, offset: 111, pace: 7,
    idle: [1, 2, 2, 2, 3, 3, 3, 3, 3, 2, 2, 1],
    watch: [0, 1, 2, 2, 1, 4],
    notice: [4, 5, 5, 5, 5, 4],
    cheer: [4, 5, 5, 6, 6, 6, 7, 7, 7, 6, 6, 5, 5, 4],
  },
]);

export function drawMarketSpectators(
  ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, t: number, match?: MatchState,
) {
  ctx.fillStyle = 'rgba(23, 18, 34, 0.47)';
  animateMarket(t, match, ({ x, y, scale }, row, frame, accent) => {
    // The first five figures stand on the tiles. The other drawings are
    // registered to the chair, stove, bicycle and balcony respectively.
    if (row < 5) {
      ctx.beginPath();
      ctx.ellipse(x, y - 2, 38 * scale, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCheer(ctx, x, y - 248 * scale, scale, accent);
    ctx.drawImage(sheet, frame * 256, row * 280, 256, 280,
      x - 128 * scale, y - 272 * scale, 256 * scale, 280 * scale);
  });
}
