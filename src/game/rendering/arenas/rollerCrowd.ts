import type { MatchState } from '../../types';
import { sparkle } from './discoLights';
import { createCrowdAnimator, drawCheer } from './spectatorAnimation';

// Hold the glide longer than the push. The two lanes have slightly
// different lap lengths, so the skaters pass one another over the round.
const lanes = [
  { y: 547, lap: 403, start: 149, stride: 47, scale: 0.95 },
  { y: 564, lap: 363, start: 171, stride: 41, scale: 1.01 },
];
const strideFrames = [0, 0, 1, 2, 2, 2, 3, 4, 4, 4, 5, 6, 6, 6, 7, 0];

export function drawSkaters(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, t: number) {
  for (const [row, lane] of lanes.entries()) {
    const age = (t + lane.start) % lane.lap;
    const phase = age / lane.stride;
    const stride = phase % 1;
    const frame = strideFrames[Math.floor(stride * strideFrames.length)];
    // Speed up on each push, then coast with both wheels down. Wrap out
    // of sight behind the concession stand and skate rental counter.
    const x = 144 + age / lane.lap * 1384 + 3 * Math.sin(phase * 4 * Math.PI);
    if (x < 260 || x > 1350) continue;
    const size = lane.scale;
    ctx.fillStyle = '#1c112954';
    ctx.beginPath();
    ctx.ellipse(x, lane.y, 42 * size, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sheet, frame * 144, row * 200, 144, 200,
      x - 72 * size, lane.y - 134 * size, 144 * size, 200 * size);
  }
}

// Rows in the rail sheet. The two friends trade a remark and a laugh.
// The regulars on the bench take turns reaching for the popcorn.
const animateRail = createCrowdAnimator([
  { // Skate rental attendant
    x: 277, y: 678, scale: 1.08, period: 396, offset: 107, pace: 7,
    idle: [1, 2, 2, 3, 3, 3, 3, 3, 2, 2, 1],
    watch: [0, 1, 1, 4, 4, 4, 4, 1],
    notice: [1, 4, 5, 5, 5, 5, 4, 1],
    cheer: [1, 4, 5, 6, 6, 7, 7, 7, 7, 6, 7, 7, 6, 5, 4, 1],
  },
  {
    x: 391, y: 679, scale: 0.99, period: 326, offset: 56, pace: 5,
    idle: [1, 1, 2, 3, 3, 3, 2, 2, 3, 3, 3, 2, 1, 1],
    watch: [0, 1, 1, 4, 4, 1, 1, 4, 4, 1],
    notice: [4, 5, 5, 5, 6, 6, 5, 4],
    cheer: [4, 5, 6, 7, 7, 7, 7, 7, 6, 6, 7, 7, 7, 6, 5, 4],
  },
  {
    x: 492, y: 678, scale: 0.98, period: 326, offset: 12, pace: 6,
    idle: [1, 2, 2, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 1],
    watch: [0, 1, 1, 2, 2, 2, 2, 1, 1],
    notice: [4, 5, 5, 5, 5, 5, 4],
    cheer: [4, 5, 6, 7, 6, 7, 6, 6, 7, 6, 7, 7, 6, 5, 4],
  },
  { // Tighten one lace, check the fight, then get back to the knot.
    x: 131, y: 688, scale: 1.02, period: 283, offset: 3, pace: 6,
    idle: [1, 1, 2, 3, 3, 2, 1, 1, 2, 3, 3, 3, 2, 1],
    watch: [0, 1, 2, 3, 4, 4, 4, 4, 4, 3, 2, 1],
    notice: [2, 4, 5, 5, 5, 5, 4, 3, 2],
    cheer: [2, 4, 5, 6, 7, 7, 7, 7, 7, 6, 6, 6, 5, 4, 4, 3, 2],
  },
  {
    x: 1211, y: 678, scale: 0.96, period: 438, offset: 39, pace: 7,
    idle: [1, 2, 2, 3, 3, 2, 1, 4, 4, 4, 4],
    watch: [0, 4, 4, 5, 5, 5, 5, 4],
    notice: [4, 5, 5, 5, 5, 4],
    cheer: [5, 5, 6, 6, 7, 7, 7, 7, 7, 6, 6, 5, 4],
  },
  {
    x: 1320, y: 680, scale: 0.98, period: 438, offset: 151, pace: 6,
    idle: [1, 1, 2, 3, 3, 3, 2, 4, 4, 4, 4, 1],
    watch: [0, 1, 2, 2, 3, 3, 2, 4, 4],
    notice: [4, 5, 5, 5, 5, 5, 4],
    cheer: [4, 5, 5, 6, 6, 7, 7, 7, 7, 6, 7, 7, 6, 5, 4],
  },
  { // Red jacket, leaning over the rail
    x: 1064, y: 678, scale: 1.08, period: 337, offset: 79, pace: 6,
    idle: [1, 1, 2, 3, 3, 2, 2, 3, 3, 3, 2, 1],
    watch: [0, 1, 2, 2, 2, 2, 1],
    notice: [4, 5, 5, 5, 6, 6, 5, 4],
    cheer: [4, 5, 6, 6, 7, 7, 7, 6, 6, 7, 7, 7, 6, 5, 4],
  },
  { // Frame 3 is the shutter release.
    x: 1454, y: 681, scale: 1.02, period: 513, offset: 124, pace: 5,
    idle: [1, 2, 2, 2, 2, 2, 3, 2, 2, 2, 1, 4],
    watch: [0, 1, 2, 2, 2, 1, 4],
    notice: [4, 5, 5, 5, 5, 4],
    cheer: [1, 2, 2, 3, 2, 1, 5, 6, 7, 7, 7, 7, 6, 6, 5, 4],
  },
  { // Skater at the end of the rail
    x: 1550, y: 685, scale: 1.01, period: 401, offset: 17, pace: 7,
    idle: [1, 1, 2, 3, 3, 3, 2, 2, 1],
    watch: [0, 4, 4, 5, 5, 5, 5, 4],
    notice: [4, 5, 5, 5, 5, 4],
    cheer: [4, 5, 6, 7, 6, 7, 6, 7, 6, 6, 7, 7, 6, 5, 4],
  },
]);

export function drawRinkCrowd(
  ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, t: number, match?: MatchState,
) {
  ctx.fillStyle = '#180e1d80';
  animateRail(t, match, ({ x, y, scale }, row, frame, accent) => {
    ctx.beginPath();
    ctx.ellipse(x, y - 3, 46, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCheer(ctx, x, y - 282 * scale, scale, accent);
    ctx.drawImage(sheet, frame * 240, row * 320, 240, 320,
      x - 120 * scale, y - 312 * scale, 240 * scale, 320 * scale);
    if (row === 7 && frame === 3) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      sparkle(ctx, x - 36, y - 262, 44);
      ctx.restore();
    }
  });
}

// The DJ normally works the record to the beat. Switch to the second row
// when he looks up or raises a fist, then settle back at the mixer.
const animateDJ = createCrowdAnimator([{
  period: 603, offset: 226, pace: 5,
  idle: [1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 7, 6, 5, 4, 3, 2, 1],
  watch: [0, 1, 2, 2, 2, 2, 1],
  notice: [1, 2, 3, 3, 3, 2, 1],
  cheer: [1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 7, 6, 7, 8, 8, 7, 6, 5, 4, 3, 2, 1],
}]);

const scratch = [3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0, 1, 2, 2, 3];

export function drawRinkDJ(
  ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, beat: number, t: number, match?: MatchState,
) {
  animateDJ(t, match, (_, _row, gesture) => {
    const frame = gesture ? gesture - 1 : scratch[Math.floor(beat * 8) % scratch.length];
    ctx.drawImage(sheet, frame * 160, gesture ? 176 : 0, 160, 176, 1368, 73, 124, 136);
  });
}
