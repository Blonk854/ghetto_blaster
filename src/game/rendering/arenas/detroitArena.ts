import { stagePulse } from './arenaReaction';
import { drawGust, drawSparks } from './stageAccents';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../../engine/constants';
import { type ArenaRenderer, clamp01, loadArenaLayer } from '../arenaHelpers';
import { drawDetroitCrowd } from './detroitCrowd';

type Street = Record<'plant' | 'block' | 'asphalt' | 'locals' | 'drum' | 'flames', HTMLImageElement>;
let street: Street | undefined;
let loading: Promise<boolean> | undefined;

export function loadDetroitArena(): Promise<boolean> {
  loading ??= Promise.all([
    loadArenaLayer('detroit/plant.webp'),
    loadArenaLayer('detroit/block.webp'),
    loadArenaLayer('detroit/asphalt.webp'),
    loadArenaLayer('detroit/locals.webp'),
    loadArenaLayer('detroit/drum.webp'),
    loadArenaLayer('detroit/flames.webp'),
  ]).then(([plant, block, asphalt, locals, drum, flames]) => {
    if (!plant || !block || !asphalt || !locals || !drum || !flames) return false;
    street = { plant, block, asphalt, locals, drum, flames };
    return true;
  });
  return loading;
}

const WIDTH = 1672;
const HEIGHT = 941;
const HEADROOM = 205;

function haze(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawFire(ctx: CanvasRenderingContext2D, layers: Street, t: number, heat: number) {
  // The people stand behind the drum. Repaint the lip in front of their legs.
  ctx.drawImage(layers.drum, 107, 524);
  const frame = Math.floor(t / 4) % 16;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = heat;
  haze(ctx, 156, 513, 176, '#ff5e094d');
  haze(ctx, 156, 525, 66, '#ff7300bb');
  ctx.globalAlpha = 1;
  ctx.drawImage(layers.flames, frame % 4 * 128, Math.floor(frame / 4) * 128, 128, 128, 91, 442, 132, 110);
  ctx.fillStyle = '#ffb441';
  for (let i = 0; i < 14; i++) {
    const age = ((t + 31 * i) % 79) / 79;
    const x = 128 + i * 17 % 52 + 68 * age ** 2 + 6 * Math.sin(age * 14 + i);
    ctx.globalAlpha = (1 - age) * heat;
    ctx.fillRect(x, 522 - age * (96 + i * 11), 2, 3);
  }
  ctx.restore();
}

// Depth changes the fall speed and drift. Derive positions from the match
// clock so a pause, replayed frame or skipped render never advances weather.
function flurries(ctx: CanvasRenderingContext2D, t: number, near: boolean, density: number) {
  const speed = near ? 1.7 : 0.86;
  const gust = speed * (0.85 * t + 46 * Math.sin(t * 0.016) + 16 * Math.cos(t * 0.032));
  ctx.fillStyle = '#e0ecff';
  for (let i = 0; i < (near ? 119 : 165); i++) {
    const drift = Math.sin(i * 72 + t * 0.029);
    const x = (i * 671.33 + 90 + gust + drift * 10) % (WIDTH + 20) - 10;
    const y = (i * 107.9 + speed * t * (0.66 + i % 13 / 20)) % 966 - HEADROOM;
    const opacity = clamp01(((near ? 730 : 546) - y) / 118);
    const size = speed * (1.25 + i % 3 * 0.46);
    ctx.globalAlpha = density * opacity * (0.58 + drift * 0.21);
    ctx.fillRect(x, y, size, size * 1.15);
  }
  ctx.globalAlpha = 1;
}

function drawStackSmoke(ctx: CanvasRenderingContext2D, t: number) {
  for (let i = 0; i < 22; i++) {
    const age = ((t + i * 17) % 374) / 374;
    const x = (i % 2 ? 819 : 849) + age * 283;
    const y = 292 - 80 * Math.sqrt(age) - age * 18 + Math.sin(i + age * 17) * 5;
    ctx.globalAlpha = (1 - age) * 0.47;
    haze(ctx, x, y, 8 + age * 46, i % 3 ? '#b2b1b7' : '#444452');
  }
  ctx.globalAlpha = 1;
}

export const detroitArena: ArenaRenderer = {
  drawBackground(ctx, cameraPan, t, remaining, match, zoom = 1) {
    if (!street) return;
    const scale = STAGE_WIDTH / WIDTH;
    const pan = cameraPan / scale;
    const push = 1 - 1 / Math.max(zoom, 1);
    const reaction = stagePulse(match, t);
    const heat = 0.75 + 0.14 * Math.sin(t * 0.23) + 0.10 * Math.sin(t * 0.57);
    const snow = 0.55 + 0.36 * clamp01((55 - remaining) / 12) + 0.08 * Math.cos(t * 0.012);
    ctx.save();
    ctx.scale(scale, STAGE_HEIGHT / HEIGHT);

    // Anchor the plant below the fence to keep the far side of the lot
    // behind the near car even during the knockout close-up.
    ctx.save();
    ctx.translate((WIDTH / 2 * push + pan) * 0.86, 558 * push * 0.86);
    ctx.scale(1 - push * 0.86, 1 - push * 0.86);
    ctx.drawImage(street.plant, 0, 0);
    drawStackSmoke(ctx, t);
    flurries(ctx, t, false, snow);
    ctx.restore();

    ctx.drawImage(street.asphalt, 0, HEIGHT - street.asphalt.height);
    ctx.save();
    ctx.translate((WIDTH / 2 * push + pan) * 0.31, 668 * push * 0.31);
    ctx.scale(1 - push * 0.31, 1 - push * 0.31);
    ctx.drawImage(street.block, 0, -HEADROOM);
    const buzz = t % 467;
    if (buzz > 13 || (buzz >= 4 && buzz < 8)) {
      haze(ctx, 1440, 291, 117, '#ffffbc2e');
    }
    drawDetroitCrowd(ctx, street.locals, t, match);
    drawFire(ctx, street, t, heat);
    if (reaction) {
      for (const burst of reaction.bursts) drawSparks(ctx, burst, 156, 510);
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = reaction.light;
      for (const lamp of [1094, 1230]) {
        haze(ctx, lamp, 551, 118, '#ff962d');
        haze(ctx, lamp, 551, 39, '#ffffea');
      }
    }
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = heat;
    ctx.translate(157, 740);
    ctx.scale(1, 1.75);
    haze(ctx, 0, 0, 86, '#ff72063a');
    ctx.restore();
    flurries(ctx, t, true, snow);
    for (const burst of reaction?.bursts ?? []) drawGust(ctx, burst, 'snow');
    ctx.restore();
  },
  drawForeground() {},
};
