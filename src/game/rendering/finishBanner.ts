type Context = CanvasRenderingContext2D;

export interface BannerPlate {
  age: number;
  tone: 'gold' | 'ice' | 'mint' | 'red';
  width?: number;
}

// Rail highlight, upper face, lower face, bevel, extrusion.
const colors = {
  gold: ['#FFD66C', '#FFF7AE', '#FFB71B', '#FFEA83', '#A5410D'],
  ice: ['#9DECFF', '#C2F4FF', '#51C7F3', '#B5EFFF', '#165AB6'],
  mint: ['#BCFFE6', '#BAFFE1', '#21DEAB', '#ACFFD9', '#006154'],
  red: ['#FFC388', '#FFE6BE', '#FF5343', '#FFB057', '#94172E'],
};

// A cut metal plate with staggered chevrons. Preserve the existing text
// bounds for the short timeout strip and the side-mounted winner panels.
export function drawBannerPlate(
  ctx: Context, width: number, top: number, height: number, accent: string, plate: BannerPlate,
) {
  const compact = height < 50;
  const w = Math.min(width, plate.width ?? (compact ? 960 : 560));
  const bevel = width === w ? 0 : 30;
  const edge = colors[plate.tone][0];
  const opacity = ctx.globalAlpha;
  ctx.save();
  ctx.translate((width - w) / 2, top);
  const fill = ctx.createLinearGradient(0, 0, 0, height);
  fill.addColorStop(0, '#22283CEB');
  fill.addColorStop(0.49, '#101527F5');
  fill.addColorStop(0.5, '#060A15F2');
  fill.addColorStop(1, '#14192CEB');
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(bevel, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w - bevel, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
  if (bevel) {
    for (const side of [-1, 1]) {
      ctx.save();
      if (side > 0) {
        ctx.translate(w, height);
        ctx.rotate(Math.PI);
      }
      for (let i = 0; i < 3; i++) {
        const x = -5 - i * 17;
        ctx.globalAlpha = opacity * (1 - 0.26 * i);
        ctx.fillStyle = i === 1 ? edge : accent;
        ctx.beginPath();
        ctx.moveTo(x + bevel - 10, 0);
        ctx.lineTo(x + bevel + 1, 0);
        ctx.lineTo(x, height);
        ctx.lineTo(x - 10, height);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  const rail = ctx.createLinearGradient(0, 0, w, 0);
  rail.addColorStop(0, accent);
  rail.addColorStop(0.5, edge);
  rail.addColorStop(1, accent);
  ctx.fillStyle = rail;
  ctx.fillRect(bevel, 0, w - bevel, 3);
  ctx.fillRect(0, height - 3, w - bevel, 3);

  // Counter-moving highlights stay on the rails, clear of the type.
  const p = plate.age / 30;
  if (p >= 0 && p < 1) {
    const x = 12 + bevel + (w - bevel - 24) * p;
    const r = 2 + 9 * Math.sin(Math.PI * p);
    ctx.fillStyle = '#FFFFFF';
    for (const [cx, cy] of [[x, 1.5], [w - x, height - 1.5]]) {
      // The top rail of the opening banner sits just below the round clock.
      const ry = cy < height / 2 && top < 96 ? Math.min(4, r) : r;
      ctx.beginPath();
      ctx.moveTo(cx - r * 3, cy);
      ctx.lineTo(cx - 2, cy - 2);
      ctx.lineTo(cx, cy - ry);
      ctx.lineTo(cx + 2, cy - 2);
      ctx.lineTo(cx + r * 3, cy);
      ctx.lineTo(cx + 2, cy + 2);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - 2, cy + 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawBannerTitle(ctx: Context, title: string, width: number, plate: BannerPlate) {
  const [, upper, lower, bevel, extrusion] = colors[plate.tone];
  const face = ctx.createLinearGradient(0, -44, 0, 2);
  face.addColorStop(0, '#FFFFFF');
  face.addColorStop(0.46, upper);
  face.addColorStop(0.49, lower);
  face.addColorStop(1, bevel);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#040719';
  ctx.strokeText(title, 0, 3, width);
  ctx.fillStyle = extrusion;
  ctx.fillText(title, 0, 4, width);
  ctx.fillStyle = face;
  ctx.fillText(title, 0, 0, width);
}
