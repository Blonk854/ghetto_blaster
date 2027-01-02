import { createCrowdAnimator, drawCheer } from './spectatorAnimation';
import type { MatchState } from '../../types';

// The first five drawings of each row are conversational. The next ten go
// from watching the match to a full cheer. Repeated frames hold a beat.
const fans = [
  { // The man in the varsity jacket gestures, then waits for a reply.
    x: 497, y: 685, offset: 16, period: 329, pace: 6,
    idle: [0, 1, 2, 3, 4, 4, 4, 3, 2, 2, 3, 3, 2, 1],
    watch: [0, 1, 2, 2, 1],
    notice: [6, 7, 8, 9, 9, 8, 7, 6],
    cheer: [6, 7, 8, 9, 10, 11, 12, 13, 14, 14, 14, 13, 12, 11, 10, 8, 7, 6],
  },
  { // Laugh, unfold arms, applaud.
    x: 568, y: 682, offset: 55, period: 329, pace: 5,
    idle: [1, 1, 2, 3, 4, 4, 3, 2, 3, 3, 2, 1, 1, 0],
    watch: [0, 1, 1, 1, 2, 2, 1, 1],
    notice: [5, 6, 7, 8, 8, 7, 6, 5],
    cheer: [6, 7, 8, 9, 10, 11, 12, 11, 10, 11, 12, 13, 14, 13, 12, 11, 10, 9, 8, 7, 6],
  },
  { // Peek over the sunglasses.
    x: 624, y: 684, offset: 122, period: 397, pace: 6,
    idle: [1, 2, 3, 4, 4, 4, 4, 3, 3, 2, 1],
    watch: [5, 6, 6, 6, 6, 5],
    notice: [5, 6, 6, 7, 8, 8, 7, 6, 5],
    cheer: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 14, 13, 12, 11, 9, 8, 7, 6, 5],
  },
  { // Look over at the others, then mimic the fighters' guard.
    x: 846, y: 677, offset: 68, period: 247, pace: 5,
    idle: [4, 3, 2, 1, 0, 0, 0, 1, 2, 3, 4],
    watch: [5, 6, 7, 8, 8, 7, 6, 5],
    notice: [6, 7, 8, 9, 10, 9, 8, 7, 6],
    cheer: [6, 7, 8, 9, 10, 11, 12, 13, 14, 14, 13, 12, 13, 12, 11, 10, 9, 8, 7, 6],
  },
  { // Tuck back windblown hair. A clap can lead into both hands going up.
    x: 919, y: 676, offset: 174, period: 383, pace: 5,
    idle: [1, 2, 3, 4, 4, 4, 3, 3, 2, 1],
    watch: [0, 6, 7, 8, 9, 8, 7, 8, 9, 8, 7, 6],
    notice: [6, 7, 8, 9, 10, 11, 8, 9, 8, 7, 6],
    cheer: [6, 7, 8, 9, 10, 11, 12, 13, 14, 14, 14, 14, 13, 12, 11, 10, 9, 8, 7, 6],
  },
  { // Look up from the crate, sit upright, point out the action.
    x: 999, y: 678, offset: 6, period: 277, pace: 7,
    idle: [1, 1, 2, 2, 2, 1, 0, 3, 4],
    watch: [0, 3, 3, 4, 1, 1, 0],
    notice: [6, 7, 8, 8, 7, 7, 6],
    cheer: [6, 7, 8, 9, 10, 11, 12, 13, 14, 14, 14, 13, 12, 11, 10, 8, 7, 6],
  },
];

const animateFans = createCrowdAnimator(fans);

export function drawSpectators(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, t: number, match?: MatchState) {
  ctx.fillStyle = 'rgba(19, 13, 30, 0.48)';
  animateFans(t, match, (fan, row, frame, accent) => {
    ctx.beginPath();
    ctx.ellipse(fan.x, fan.y - 1, 26, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCheer(ctx, fan.x, fan.y - 156, 0.7, accent);
    // HD cells share a shoe pivot at (96, 258) and draw at the original scale.
    ctx.drawImage(sheet, frame * 192, row * 264, 192, 264, fan.x - 64, fan.y - 172, 128, 176);
  });
}
