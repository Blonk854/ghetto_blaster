import { STAGE_HEIGHT, STAGE_WIDTH } from '../../engine/constants';
import type { MatchState } from '../../types';
import { clamp01 } from '../arenaHelpers';
import { drawArcadeLights, drawSkyActivity, drawSpectators, drawVentMist } from './westgateActivity';

type StageLayer = HTMLImageElement | HTMLCanvasElement;
interface RooftopLayers {
  skyline: StageLayer;
  rooftop: StageLayer;
  floor: StageLayer;
  spectators: HTMLImageElement;
  blimp: HTMLImageElement;
}

let layers: RooftopLayers | undefined;
let loadPromise: Promise<void> | undefined;

// Bake the color balance once. The sunset and marquee keep their pink accents,
// while the concrete and shadows behind the fighters lean toward slate blue.
function balanceLayer(image: HTMLImageElement, top: number, stageHeight: number): StageLayer {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return image;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, image.width, image.height);
  const data = pixels.data;
  for (let y = 0; y < image.height; y++) {
    // Ease into the cooler palette between the sign and the arcade doors.
    const heightRatio = (top + y) / stageHeight;
    const strength = 0.23 + 0.66 * clamp01((heightRatio - 0.45) / 0.12);
    const end = (y + 1) * image.width * 4;
    for (let i = y * image.width * 4; i < end; i += 4) {
      const red = data[i];
      const green = data[i + 1];
      const blue = data[i + 2];
      // Target the magenta cast without cooling amber lights or skin tones.
      const redExcess = red - green;
      const magenta = Math.max(0, Math.min(redExcess, 1.8 * (blue - green) + 0.5 * redExcess));
      const highlight = clamp01((red - 155) / 100);
      const shift = strength * magenta * (1 - 0.36 * highlight);
      data[i] = red - shift;
      data[i + 1] = green + shift * 0.24;
      data[i + 2] = blue + shift * 0.04;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

function loadLayer(filename: string): Promise<HTMLImageElement | undefined> {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(undefined);
    image.src = `/assets/arenas/dylan/${filename}.png`;
  });
}

export function loadDylanArena(): Promise<void> {
  if (!loadPromise) {
    loadPromise = Promise.all([
      loadLayer('skyline'),
      loadLayer('rooftop'),
      loadLayer('floor'),
      loadLayer('spectators'),
      loadLayer('blimp'),
    ]).then(([skyline, rooftop, floor, spectators, blimp]) => {
      // Draw a complete painted stage or use the existing procedural fallback.
      if (skyline && rooftop && floor && spectators && blimp) {
        layers = {
          skyline: balanceLayer(skyline, 0, skyline.height),
          rooftop: balanceLayer(rooftop, 0, skyline.height),
          floor: balanceLayer(floor, skyline.height - floor.height, skyline.height),
          spectators,
          blimp,
        };
      }
    });
  }
  return loadPromise;
}

export function drawPaintedDylanArena(
  ctx: CanvasRenderingContext2D,
  cameraPan: number,
  remaining: number,
  t = 0,
  match?: MatchState,
): boolean {
  if (!layers) return false;

  const { skyline, rooftop, floor } = layers;
  const scaleX = STAGE_WIDTH / skyline.width;
  const scaleY = STAGE_HEIGHT / skyline.height;
  // The world camera already translates every layer. Compensate more for
  // distant objects so they travel more slowly than the fixed fighting floor.
  const skylineX = cameraPan * 0.78;
  const rooftopX = cameraPan * 0.34;

  // Continue the painted sky above the standard viewport for high wall jumps.
  const skyExtension = 270;
  ctx.save();
  ctx.translate(skylineX, 0);
  ctx.scale(1, -1);
  ctx.drawImage(skyline, 0, 0, skyline.width, skyExtension,
    0, 0, STAGE_WIDTH, skyExtension * scaleY);
  ctx.restore();

  ctx.drawImage(skyline, skylineX, 0, STAGE_WIDTH, STAGE_HEIGHT);
  ctx.save();
  ctx.translate(skylineX, 0);
  ctx.scale(scaleX, scaleY);
  drawSkyActivity(ctx, layers.blimp, t);
  ctx.restore();

  ctx.drawImage(rooftop, rooftopX, 0, STAGE_WIDTH, rooftop.height * scaleY);
  ctx.save();
  ctx.translate(rooftopX, 0);
  ctx.scale(scaleX, scaleY);
  drawArcadeLights(ctx, t, remaining);
  drawVentMist(ctx, t);
  drawSpectators(ctx, layers.spectators, t, match);
  ctx.restore();

  // The drain separates the rooftop scenery from the combat surface. Its
  // small overlap with the transparent cutout keeps the floor seam covered.
  const floorHeight = floor.height * scaleY;
  ctx.drawImage(floor, 0, STAGE_HEIGHT - floorHeight, STAGE_WIDTH, floorHeight);

  const twilight = clamp01((26 - remaining) / 22);
  if (twilight > 0) {
    ctx.fillStyle = `rgba(18, 36, 62, ${twilight * 0.24})`;
    ctx.fillRect(0, -skyExtension * scaleY, STAGE_WIDTH, STAGE_HEIGHT + skyExtension * scaleY);
  }
  return true;
}
