import { STAGE_HEIGHT as H, STAGE_WIDTH as W } from '../engine/constants';
import type { impactView } from '../engine/impactCamera';

// Converging streaks are confined to the perimeter, leaving the actual
// hitspark and the space between the two fighters clear.
export function drawImpactEdges(ctx: CanvasRenderingContext2D, view: ReturnType<typeof impactView>) {
  if (!view || view.weight <= 0) return;
  const { focusX, focusY, weight, finish } = view;
  ctx.save();
  ctx.globalAlpha = weight;
  const shade = ctx.createRadialGradient(focusX, focusY, 90, focusX, focusY, W * 0.74);
  shade.addColorStop(0, finish ? '#FFDE8626' : '#09091400');
  shade.addColorStop(0.38, '#09091416');
  shade.addColorStop(1, finish ? '#090716CD' : '#080C1AC4');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  // Disjoint wedges can share a path and a single fill for each colour.
  for (const dark of [true, false]) {
    const breadth = dark ? 7 : 2;
    ctx.fillStyle = dark ? '#090A17AD' : finish ? '#FFE494B8' : '#E3F3FF85';
    ctx.beginPath();
    for (const side of [0, W]) {
      const dx = focusX - side;
      if (Math.abs(dx) < 180) continue;
      for (let i = 0; i < 26; i++) {
        if ((i % 3 === 0) !== dark) continue;
        const y = (i + (i * 7 % 5) * 0.2) * H / 26;
        const reach = (0.06 + (i * 11 % 17) * 0.016) * weight;
        ctx.moveTo(side, y - breadth);
        ctx.lineTo(side + dx * reach, y + (focusY - y) * reach);
        ctx.lineTo(side, y + breadth);
      }
    }
    ctx.fill();
  }
  ctx.restore();
}
