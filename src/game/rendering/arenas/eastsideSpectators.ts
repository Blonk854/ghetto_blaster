import type { MatchState } from '../../types';
import { createCrowdAnimator, drawCheer } from './spectatorAnimation';

// The friends and teammates share a conversation clock, with different
// offsets so that a question finishes just as the other person answers.
const animateNeighbors = createCrowdAnimator([
  { // Bodega owner wipes his brow and folds his arms again.
    x: 134, y: 646, scale: 1.02, period: 534, offset: 107, pace: 6,
    idle: [1, 2, 3, 3, 3, 2, 3, 3, 3, 2, 1],
    watch: [0, 4, 4, 5, 5, 5, 4],
    notice: [4, 5, 5, 5, 5, 4],
    cheer: [4, 5, 5, 6, 7, 7, 7, 7, 6, 6, 6, 5, 4],
  },
  { // Friends at the window.
    x: 413, y: 645, scale: 0.94, period: 371, offset: 58, pace: 6,
    idle: [1, 1, 2, 2, 3, 3, 2, 3, 3, 3, 2, 1],
    watch: [0, 1, 1, 2, 2, 2, 2, 1, 1],
    notice: [4, 5, 5, 5, 6, 6, 5, 4],
    cheer: [4, 5, 6, 7, 7, 7, 7, 6, 6, 7, 7, 6, 6, 5, 4],
  },
  {
    x: 502, y: 641, scale: 0.89, period: 371, offset: 9, pace: 5,
    idle: [1, 1, 2, 2, 1, 2, 2, 2, 3, 3, 3, 3, 2, 1],
    watch: [0, 1, 1, 2, 2, 2, 1],
    notice: [4, 5, 5, 5, 5, 4],
    cheer: [4, 5, 6, 7, 6, 7, 6, 7, 6, 6, 7, 7, 6, 5, 4],
  },
  { // Number 23 leans down to talk to his teammate.
    x: 1072, y: 639, scale: 0.96, period: 412, offset: 14, pace: 6,
    idle: [1, 2, 2, 3, 3, 3, 3, 2, 2, 1],
    watch: [0, 1, 2, 2, 2, 1, 1, 4],
    notice: [4, 5, 5, 5, 5, 4],
    cheer: [4, 5, 5, 6, 7, 7, 7, 7, 6, 6, 7, 7, 6, 5, 4],
  },
  { // Courier takes a long drink, then a quick second sip.
    x: 1334, y: 639, scale: 0.91, period: 537, offset: 82, pace: 6,
    idle: [1, 2, 3, 3, 3, 3, 3, 2, 4, 4, 2, 3, 3, 2, 4, 1],
    watch: [0, 1, 4, 4, 2, 2, 4, 1],
    notice: [5, 5, 6, 6, 6, 5],
    cheer: [5, 6, 6, 7, 7, 7, 7, 7, 7, 6, 6, 5],
  },
  { // Tagger fills in a curve, then checks the wall.
    x: 1520, y: 649, scale: 0.93, period: 267, offset: 26, pace: 5,
    idle: [1, 2, 3, 3, 2, 1, 2, 3, 2, 2, 1, 4],
    watch: [0, 1, 2, 2, 1, 4, 4, 4, 1],
    notice: [4, 5, 5, 5, 5, 5, 4],
    cheer: [4, 5, 5, 6, 7, 7, 7, 7, 7, 6, 6, 5, 5, 4],
  },
  { // DJ cups one ear to hear the mix.
    x: 244, y: 657, scale: 0.71, period: 331, offset: 5, pace: 5,
    idle: [1, 2, 2, 3, 3, 3, 3, 2, 2, 3, 3, 3, 2, 2, 1],
    watch: [0, 1, 1, 2, 2, 2, 2, 1],
    notice: [4, 5, 5, 6, 6, 6, 5, 4],
    cheer: [4, 5, 6, 6, 6, 6, 7, 7, 7, 7, 7, 6, 5, 4],
  },
  { // A slow page turn. Peer over the paper before lowering it.
    x: 595, y: 650, scale: 0.69, period: 459, offset: 138, pace: 8,
    idle: [1, 1, 2, 2, 2, 3, 3, 2, 1, 4, 4],
    watch: [0, 1, 1, 1, 2, 2, 1, 4],
    notice: [4, 4, 4, 5, 5, 5, 5, 5, 4, 4],
    cheer: [4, 4, 5, 5, 5, 6, 6, 7, 7, 7, 7, 7, 7, 6, 6, 5, 5, 4],
  },
  { // Number 33 answers, then claps for the fight.
    x: 1183, y: 643, scale: 0.77, period: 412, offset: 65, pace: 6,
    idle: [1, 2, 3, 3, 2, 2, 3, 3, 3, 2, 1],
    watch: [0, 1, 2, 2, 2, 3, 2, 1],
    notice: [4, 5, 5, 5, 5, 5, 4],
    cheer: [4, 5, 5, 6, 7, 6, 7, 6, 7, 6, 6, 7, 7, 6, 5, 4],
  },
  { // Fire escape, elbows on the rail.
    x: 419, y: 171, scale: 0.36, period: 478, offset: 96, pace: 6,
    idle: [2, 2, 3, 3, 3, 2, 3, 3, 2, 2],
    watch: [0, 1, 2, 2, 2, 2, 1],
    notice: [4, 5, 5, 5, 5, 5, 1],
    cheer: [4, 5, 5, 6, 7, 7, 7, 7, 7, 6, 6, 5, 1],
  },
]);

function drawPose(
  ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, row: number, frame: number,
  x: number, y: number, scale: number,
) {
  ctx.drawImage(sheet, frame * 256, row * 280, 256, 280,
    x - 128 * scale, y - 272 * scale, 256 * scale, 280 * scale);
}

const grooming = [1, 2, 2, 3, 3, 2, 2, 3, 3, 2, 1, 1, 4];
const yawn = [5, 5, 6, 6, 6, 6, 6, 7, 7, 7, 5, 5, 4];

function drawBoombox(ctx: CanvasRenderingContext2D, t: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 8; i++) {
    const height = 3 + 2 * Math.sin(t * 0.22 + i) + Math.sin(t * 0.37 - i * 0.6);
    ctx.fillStyle = i > 5 ? '#ff7030' : '#80fca7';
    ctx.fillRect(335 + 3 * i, 565 - height, 2, height);
  }
  ctx.fillStyle = '#ffd68c';
  for (const x of [347, 356]) {
    ctx.fillRect(x + 2 * Math.cos(t * 0.12), 582 + 2 * Math.sin(t * 0.12), 1.8, 1.8);
  }
  ctx.restore();
}

export function drawEastsideSpectators(
  ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, t: number, match?: MatchState,
) {
  drawBoombox(ctx, t);
  ctx.fillStyle = 'rgba(28, 15, 23, 0.52)';
  animateNeighbors(t, match, ({ x, y, scale }, row, frame, accent) => {
    if (row < 9) {
      ctx.beginPath();
      ctx.ellipse(x, y - 3, row < 3 ? 35 : 58, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (row === 5 && (frame === 2 || frame === 3)) {
      const cx = x - (frame === 2 ? 65 : 73);
      const cy = y - (frame === 2 ? 218 : 229);
      const mist = ctx.createRadialGradient(cx, cy, 0, cx, cy, 21 + 3 * Math.sin(t));
      mist.addColorStop(0, '#ffe0ad80');
      mist.addColorStop(1, 'transparent');
      ctx.save();
      ctx.fillStyle = mist;
      ctx.fillRect(cx - 24, cy - 24, 48, 48);
      ctx.restore();
    }
    drawCheer(ctx, x, y - 245 * scale, scale, accent);
    drawPose(ctx, sheet, row, frame, x, y, scale);
  });
  const age = t % 644;
  const frame = age < 321 ? grooming[Math.floor((age - 42) / 10)] : yawn[Math.floor((age - 362) / 9)];
  drawPose(ctx, sheet, 10, frame ?? 0, 197, 188, 0.38);
}

export function drawPigeons(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, pan: number, t: number) {
  const age = t % 845;
  if (age > 575) return;
  for (let i = 0; i < 3; i++) {
    const wing = Math.floor((age + 9 * i) / (3 + i * 0.2)) % 12;
    const x = 388 + pan + age * 1.85 - 52 * i;
    const y = 209 + 23 * i - age * 0.14 + Math.sin(age * 0.035 + i) * 9;
    drawPose(ctx, sheet, 11, wing < 8 ? wing : 2, x, y, 0.13 - i * 0.015);
  }
}
