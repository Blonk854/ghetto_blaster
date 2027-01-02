import type { MatchState } from '../../types';
import { createCrowdAnimator, drawCheer } from './spectatorAnimation';

// Each row has a different resting pose. Hold the contact poses (visor, rag,
// spoon and radio) longer than the reach, then let the hand fall away.
const animateCrew = createCrowdAnimator([
  { // Foreman listens to the welder, nods and gestures with a thumb.
    x: 143, y: 685, scale: 0.98, offset: 73, period: 331, pace: 6,
    idle: [1, 2, 2, 1, 1, 2, 1, 0, 0, 3, 3, 3, 1],
    watch: [0, 1, 2, 1, 4, 4, 5],
    notice: [5, 6, 6, 6, 5],
    cheer: [6, 7, 8, 8, 8, 8, 7, 8, 8, 7, 6, 6, 5],
  },
  { // Welder tips up his visor.
    x: 245, y: 679, scale: 0.95, offset: 12, period: 397, pace: 6,
    idle: [1, 2, 3, 3, 3, 2, 3, 3, 2, 1, 5],
    watch: [0, 4, 4, 5, 4, 5],
    notice: [4, 6, 6, 6, 4, 4],
    cheer: [4, 6, 7, 8, 8, 7, 7, 8, 8, 8, 7, 6, 6, 4],
  },
  { // Mechanic wipes her cheek, then claps for the fighters.
    x: 354, y: 676, scale: 0.85, offset: 144, period: 419, pace: 5,
    idle: [1, 2, 3, 4, 4, 4, 3, 4, 4, 3, 2, 1],
    watch: [0, 5, 5, 5, 5, 1, 1],
    notice: [5, 6, 6, 6, 6, 5],
    cheer: [5, 6, 7, 8, 7, 6, 7, 8, 7, 6, 7, 8, 7, 7, 6, 5],
  },
  { // Lunch break. The spoon pauses halfway up on a hit.
    x: 550, y: 673, scale: 0.89, offset: 40, period: 253, pace: 6,
    idle: [1, 1, 2, 3, 4, 4, 4, 3, 2, 1, 1, 5],
    watch: [0, 1, 1, 1, 5, 5],
    notice: [5, 6, 6, 7, 7, 6, 5],
    cheer: [5, 6, 7, 7, 8, 8, 8, 8, 8, 8, 7, 6, 6, 5],
  },
  { // Dockhand shades his eyes with his cap.
    x: 671, y: 666, scale: 0.84, offset: 203, period: 367, pace: 5,
    idle: [1, 2, 3, 4, 4, 4, 4, 3, 2, 1],
    watch: [0, 1, 2, 2, 1, 5],
    notice: [5, 6, 7, 7, 6, 5],
    cheer: [6, 7, 8, 8, 7, 8, 8, 8, 7, 6, 5],
  },
  { // Look over a shoulder, then cup a hand to call out.
    x: 1208, y: 663, scale: 0.69, offset: 8, period: 287, pace: 6,
    idle: [1, 2, 3, 4, 4, 4, 4, 4, 3, 3, 2, 1],
    watch: [0, 1, 2, 2, 2, 1, 5],
    notice: [1, 2, 6, 6, 6, 2, 1],
    cheer: [1, 2, 6, 7, 8, 8, 8, 8, 7, 8, 8, 7, 6, 2, 1],
  },
  { // Driver keeps one hand on the wheel.
    x: 1442, y: 593, scale: 0.69, offset: 91, period: 443, pace: 6,
    idle: [1, 2, 3, 3, 3, 3, 2, 1, 4],
    watch: [0, 1, 1, 7, 7, 7, 1],
    notice: [1, 7, 7, 7, 7, 1],
    cheer: [7, 7, 6, 8, 8, 8, 6, 8, 8, 6, 7, 7, 1],
  },
  { // Guard reports in and signals to the crowd.
    x: 1595, y: 685, scale: 0.9, offset: 176, period: 503, pace: 6,
    idle: [1, 2, 3, 3, 4, 4, 3, 3, 4, 4, 4, 3, 2, 1],
    watch: [0, 1, 2, 2, 1, 1],
    notice: [5, 6, 6, 6, 5],
    cheer: [5, 6, 7, 8, 8, 8, 8, 8, 8, 7, 7, 6, 5],
  },
]);

export function drawIronworksCrew(
  ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, t: number, match?: MatchState,
) {
  ctx.fillStyle = 'rgba(19, 15, 32, 0.52)';
  animateCrew(t, match, ({ x, y, scale }, row, frame, accent) => {
    if (row !== 6) {
      ctx.beginPath();
      ctx.ellipse(x, y - 2, 54 * scale, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCheer(ctx, x, y - 234 * scale, scale, accent);
    // The boots are registered at (104, 258) in each drawing.
    ctx.drawImage(sheet, frame * 208, row * 264, 208, 264,
      x - 104 * scale, y - 258 * scale, 208 * scale, 264 * scale);
  });
}
