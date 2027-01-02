import { stagePulse } from './arenaReaction';
import { drawGust } from './stageAccents';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../../engine/constants';
import { type ArenaRenderer, loadArenaLayer } from '../arenaHelpers';
import { arenaBeat } from './arenaBeat';
import { drawDancers, drawNeighbors } from './plazaActivity';

type PlazaLayers = Record<'hills' | 'kiosco' | 'baile' | 'calle' | 'barrio' | 'vecinos', HTMLImageElement>;

let layers: PlazaLayers | undefined;
let loading: Promise<void> | undefined;

export function loadPlazaArena(): Promise<void> {
  loading ??= Promise.all([
    loadArenaLayer('plaza/hills.webp'),
    loadArenaLayer('plaza/kiosco.webp'),
    loadArenaLayer('plaza/baile.webp'),
    loadArenaLayer('plaza/calle.webp'),
    loadArenaLayer('plaza/barrio.webp'),
    loadArenaLayer('plaza/vecinos.webp'),
  ]).then(([hills, kiosco, baile, calle, barrio, vecinos]) => {
    if (hills && kiosco && baile && calle && barrio && vecinos) {
      layers = { hills, kiosco, baile, calle, barrio, vecinos };
    }
  });
  return loading;
}

function light(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, alpha: number) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, `rgba(255,220,100,${alpha})`);
  glow.addColorStop(1, 'rgba(255,125,30,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawSoundSystem(ctx: CanvasRenderingContext2D, beat: number) {
  const pulse = (1 - beat % 1) ** 3;
  for (const x of [1388, 1658]) {
    light(ctx, x, 470, 37, pulse * 0.21);
  }
  ctx.fillStyle = '#14141c';
  ctx.fillRect(1510, 398, 48, 16);
  for (let i = 0; i < 8; i++) {
    const height = 1 + Math.floor(2 * pulse + 1.5 * (1 + Math.sin(beat * 6 + i)));
    for (let j = 0; j < height; j++) {
      ctx.fillStyle = j < 3 ? '#74f593' : j === 3 ? '#ffce48' : '#ff6340';
      ctx.fillRect(1511 + i * 6, 411 - j * 2.5, 4, 2);
    }
  }
}

const width = 1672;
const height = 941;
const headroom = 205;

export const plazaArena: ArenaRenderer = {
  drawBackground(ctx, cameraPan, t, _remaining, match, zoom = 1) {
    const beat = arenaBeat(t, match);
    const reaction = stagePulse(match, t);
    const surge = reaction?.light ?? 0;
    const scaleX = STAGE_WIDTH / width;
    const pushIn = 1 - 1 / Math.max(1, zoom);
    ctx.save();
    ctx.scale(scaleX, STAGE_HEIGHT / height);

    // Each plane zooms around its own contact line with the pavement.
    function plane(depth: number, base: number) {
      const shift = pushIn * depth;
      ctx.save();
      ctx.translate(width / 2 * shift + cameraPan / scaleX * depth, base * shift);
      ctx.scale(1 - shift, 1 - shift);
    }

    if (layers) {
      plane(0.78, 565);
      ctx.drawImage(layers.hills, 0, -headroom);
      ctx.restore();

      plane(0.62, 569);
      ctx.drawImage(layers.kiosco, 783, 128);
      for (const [x, y] of [[848, 359], [925, 343], [1021, 368], [1079, 341], [1160, 354]]) {
        light(ctx, x, y, 47 + 54 * surge, 0.25 + 0.18 * Math.cos(beat * Math.PI + x / 70) + 0.52 * surge);
      }
      drawDancers(ctx, layers.baile, beat);
      ctx.restore();

      ctx.drawImage(layers.calle, 0, height - layers.calle.height);
      plane(0.37, 681);
      ctx.drawImage(layers.barrio, 0, -headroom);
      light(ctx, 243, 411, 62, 0.19 + 0.07 * Math.sin(t * 0.14) + 0.03 * Math.sin(t * 0.31));
      drawSoundSystem(ctx, beat);
      drawNeighbors(ctx, layers.vecinos, t, beat, match);
      for (const burst of reaction?.bursts ?? []) drawGust(ctx, burst, 'paper');
      ctx.restore();
    } else {
      // A missing sheet should still leave a visible fighting surface.
      ctx.fillStyle = '#12306a';
      ctx.fillRect(0, -headroom, width, height + headroom);
      ctx.fillStyle = '#47465d';
      ctx.fillRect(0, 681, width, height - 681);
    }
    ctx.restore();
  },
  drawForeground() {},
};
