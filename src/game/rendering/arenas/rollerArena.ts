import { soundEngine } from '../../audio/soundEngine';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../../engine/constants';
import type { MatchState } from '../../types';
import { type ArenaRenderer, clamp01, loadArenaLayer } from '../arenaHelpers';
import { drawBoothLights, drawMirrorBall, drawReflections } from './discoLights';
import { drawRinkCrowd, drawRinkDJ, drawSkaters } from './rollerCrowd';

type RinkLayers = Record<
  'rafters' | 'mural' | 'mirrorball' | 'booths' | 'skaters' | 'rail' | 'maple' | 'spectators' | 'dj',
  HTMLImageElement
>;

let layers: RinkLayers | undefined;
let loading: Promise<boolean> | undefined;

export function loadRollerArena(): Promise<boolean> {
  loading ??= Promise.all([
    loadArenaLayer('roller/rafters.webp'),
    loadArenaLayer('roller/mural.webp'),
    loadArenaLayer('roller/mirrorball.webp'),
    loadArenaLayer('roller/booths.webp'),
    loadArenaLayer('roller/skaters.webp'),
    loadArenaLayer('roller/rail.webp'),
    loadArenaLayer('roller/maple.webp'),
    loadArenaLayer('roller/spectators.webp'),
    loadArenaLayer('roller/dj.webp'),
  ]).then(([rafters, mural, mirrorball, booths, skaters, rail, maple, spectators, dj]) => {
    if (!rafters || !mural || !mirrorball || !booths || !skaters || !rail || !maple || !spectators || !dj) return false;
    layers = { rafters, mural, mirrorball, booths, skaters, rail, maple, spectators, dj };
    return true;
  });
  return loading;
}

// All layers use the coordinates of the original painting. Anchor
// the depth-dependent zoom at the base of the rail so feet stay planted.
const WIDTH = 1672;
const HEIGHT = 941;
const RAIL_BASE = 672;

// Sample once per simulation tick. A paused match keeps its exact lighting,
// and a silent preview gets a steady 120 BPM clock.
const clocks = new WeakMap<MatchState, { tick: number; beat: number }>();

function rinkBeat(t: number, match?: MatchState) {
  if (!match) return t / 30;
  const last = clocks.get(match);
  if (last?.tick === t) return last.beat;
  const beat = soundEngine.getBattleBeat() ?? (last && last.tick < t ? last.beat + (t - last.tick) / 30 : t / 30);
  clocks.set(match, { tick: t, beat });
  return beat;
}

export const rollerArena: ArenaRenderer = {
  drawBackground(ctx, cameraPan, t, remaining, match, zoom = 1) {
    if (!layers) return;
    const { mural, rafters, mirrorball, skaters, booths, dj, maple, rail, spectators } = layers;
    const beat = rinkBeat(t, match);
    const pulse = (1 - beat % 1) ** 3;
    const disco = clamp01((60 - remaining) / 6);
    const intensity = 0.52 + 0.22 * pulse + 0.23 * disco;
    const scaleX = STAGE_WIDTH / WIDTH;
    const pan = cameraPan / scaleX;
    const pushIn = 1 - 1 / Math.max(1, zoom);
    ctx.save();
    ctx.scale(scaleX, STAGE_HEIGHT / HEIGHT);

    // Keep animated props in the coordinate system of their painted layer.
    function plane(depth: number, paint: () => void) {
      const scale = 1 - pushIn * depth;
      ctx.save();
      ctx.translate(WIDTH / 2 * (1 - scale) + pan * depth, RAIL_BASE * (1 - scale));
      ctx.scale(scale, scale);
      paint();
      ctx.restore();
    }

    plane(0.9, () => ctx.drawImage(mural, 0, 270));
    plane(0.84, () => {
      ctx.drawImage(rafters, 0, -324);
      drawReflections(ctx, t, false, intensity);
    });
    plane(0.6, () => drawMirrorBall(ctx, mirrorball, t, pulse));
    plane(0.7, () => drawSkaters(ctx, skaters, t));
    plane(0.59, () => {
      ctx.translate(0, 43);
      drawRinkDJ(ctx, dj, beat, t, match);
      ctx.drawImage(booths, 0, 0);
      drawBoothLights(ctx, beat, pulse);
    });
    ctx.drawImage(maple, 0, HEIGHT - maple.height);
    drawReflections(ctx, t, true, intensity);
    plane(0.19, () => {
      ctx.drawImage(rail, 0, 337);
      drawRinkCrowd(ctx, spectators, t, match);
    });
    ctx.restore();
  },
  // Nothing crosses the fighters on the clear skating floor.
  drawForeground() {},
};
