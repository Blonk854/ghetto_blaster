import { stagePulse } from './arenaReaction';
import { drawSparks } from './stageAccents';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../../engine/constants';
import type { MatchState } from '../../types';
import { loadArenaLayer } from '../arenaHelpers';
import { drawCabFrame, drawIronworksMachinery } from './ironworksActivity';
import { drawIronworksCrew } from './ironworksCrew';

interface IronworksLayers {
  harbor: HTMLImageElement;
  freighter: HTMLImageElement;
  dock: HTMLImageElement;
  floor: HTMLImageElement;
  crew: HTMLImageElement;
  hoist: HTMLImageElement;
}

let layers: IronworksLayers | undefined;
let loadPromise: Promise<void> | undefined;

export function loadDamianArena(): Promise<void> {
  loadPromise ??= Promise.all([
    loadArenaLayer('damian/harbor.webp'),
    loadArenaLayer('damian/freighter.webp'),
    loadArenaLayer('damian/dock.webp'),
    loadArenaLayer('damian/floor.webp'),
    loadArenaLayer('damian/crew.webp'),
    loadArenaLayer('damian/hoist.webp'),
  ]).then(([harbor, freighter, dock, floor, crew, hoist]) => {
    // Keep the procedural dock available until every plane is ready.
    if (harbor && freighter && dock && floor && crew && hoist) {
      layers = { harbor, freighter, dock, floor, crew, hoist };
    }
  });
  return loadPromise;
}

// Coordinates in the original painting. The harbor and dock extend above
// the frame to cover the extra sky revealed by wall jumps.
const PAINTING_HEIGHT = 941;
const HEADROOM = 144;
const SHIP_X = 650;
const SHIP_Y = 350;

export function drawPaintedDamianArena(
  ctx: CanvasRenderingContext2D, cameraPan: number, remaining: number, t: number, match?: MatchState,
): boolean {
  if (!layers) return false;
  const { harbor, freighter, dock, floor, crew, hoist } = layers;
  const scaleX = STAGE_WIDTH / harbor.width;
  const pan = cameraPan / scaleX;

  ctx.save();
  ctx.scale(scaleX, STAGE_HEIGHT / PAINTING_HEIGHT);
  // The world camera moves the floor. Cancel progressively more of that
  // motion with distance, keeping the freighter between the pier and bridge.
  ctx.drawImage(harbor, pan * 0.84, -HEADROOM);
  ctx.drawImage(freighter, SHIP_X + pan * 0.6 + t * 0.035, SHIP_Y + 1.5 * Math.sin(t / 54));
  // The dock fades into the fixed apron just below the workers' boots.
  ctx.drawImage(floor, 0, PAINTING_HEIGHT - floor.height);
  ctx.translate(pan * 0.26, 0);
  ctx.drawImage(dock, 0, -HEADROOM);
  const reaction = stagePulse(match, t);
  drawIronworksMachinery(ctx, dock, hoist, HEADROOM, t, remaining, reaction?.light);
  for (const burst of reaction?.bursts ?? []) drawSparks(ctx, burst, 196, 482);
  drawIronworksCrew(ctx, crew, t, match);
  drawCabFrame(ctx, dock, HEADROOM);
  ctx.restore();
  return true;
}
