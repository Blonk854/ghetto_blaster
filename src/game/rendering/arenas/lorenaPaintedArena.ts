import { stagePulse } from './arenaReaction';
import { drawFestivalBurst } from './stageAccents';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../../engine/constants';
import type { MatchState } from '../../types';
import { loadArenaLayer } from '../arenaHelpers';
import { drawFestivalSky, drawLanternEmbers } from './lanternFestival';
import { drawCanal, drawHangingLanterns, drawKitchen } from './marketActivity';
import { drawMarketSpectators } from './marketSpectators';

interface MarketLayers {
  sky: HTMLImageElement;
  waterfront: HTMLImageElement;
  bridge: HTMLImageElement;
  boat: HTMLImageElement;
  market: HTMLImageElement;
  floor: HTMLImageElement;
  lantern: HTMLImageElement;
  spectators: HTMLImageElement;
}

let layers: MarketLayers | undefined;
let loadPromise: Promise<void> | undefined;

export function loadLorenaArena(): Promise<void> {
  loadPromise ??= Promise.all([
    loadArenaLayer('lorena/sky.webp'),
    loadArenaLayer('lorena/waterfront.webp'),
    loadArenaLayer('lorena/bridge.webp'),
    loadArenaLayer('lorena/boat.webp'),
    loadArenaLayer('lorena/market.webp'),
    loadArenaLayer('lorena/floor.webp'),
    loadArenaLayer('lorena/lantern.webp'),
    loadArenaLayer('lorena/spectators.webp'),
  ]).then(([sky, waterfront, bridge, boat, market, floor, lantern, spectators]) => {
    // Keep the procedural courtyard until every layer is available.
    if (sky && waterfront && bridge && boat && market && floor && lantern && spectators) {
      layers = { sky, waterfront, bridge, boat, market, floor, lantern, spectators };
    }
  });
  return loadPromise;
}

// The sky and market extend above the original painting for wall jumps.
const PAINTING_HEIGHT = 941;
const HEADROOM = 144;

export function drawPaintedLorenaArena(
  ctx: CanvasRenderingContext2D, cameraPan: number, t: number, remaining: number, match?: MatchState,
): boolean {
  if (!layers) return false;
  const { sky, waterfront, bridge, boat, market, floor, lantern, spectators } = layers;
  const scaleX = STAGE_WIDTH / sky.width;
  const scaleY = STAGE_HEIGHT / PAINTING_HEIGHT;

  // The camera already moves the world. Offset the far layers more to
  // slow their movement, keeping the stone tiles fixed under the fighters.
  ctx.drawImage(sky, cameraPan * 0.9, -HEADROOM * scaleY, STAGE_WIDTH, sky.height * scaleY);
  drawFestivalSky(ctx, cameraPan * 0.83, t, remaining);

  ctx.save();
  ctx.scale(scaleX, scaleY);
  const pan = cameraPan / scaleX;
  const reaction = stagePulse(match, t);
  if (reaction) {
    ctx.save();
    ctx.translate(pan * 0.83, 0);
    for (const burst of reaction.bursts) drawFestivalBurst(ctx, burst);
    ctx.restore();
  }
  ctx.drawImage(waterfront, pan * 0.72, 144);
  ctx.drawImage(bridge, 660 + pan * 0.56, 370);
  drawCanal(ctx, boat, pan, t);
  // The cutout overlaps the floor and fades out just above the tile seam.
  ctx.drawImage(floor, 0, PAINTING_HEIGHT - floor.height);
  ctx.translate(pan * 0.24, 0);
  drawHangingLanterns(ctx, lantern, t, remaining, reaction?.light);
  ctx.drawImage(market, 0, -HEADROOM);
  drawKitchen(ctx, t);
  drawMarketSpectators(ctx, spectators, t, match);
  ctx.restore();

  drawLanternEmbers(ctx, t, remaining);
  return true;
}
