import { stagePulse } from './arenaReaction';
import { drawGust } from './stageAccents';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../../engine/constants';
import type { MatchState } from '../../types';
import { clamp01, countdownWindow, loadArenaLayer } from '../arenaHelpers';
import { drawCourtShot, drawDuskLeaves, signBrightness } from './eastsideActivity';
import { drawEastsideSpectators, drawPigeons } from './eastsideSpectators';

interface EastsideLayers {
  skyline: HTMLImageElement;
  block: HTMLImageElement;
  railway: HTMLImageElement;
  train: HTMLImageElement;
  cars: HTMLImageElement;
  courtside: HTMLImageElement;
  blacktop: HTMLImageElement;
  spectators: HTMLImageElement;
}

let layers: EastsideLayers | undefined;
let loadPromise: Promise<void> | undefined;

export function loadSoyArena(): Promise<void> {
  loadPromise ??= Promise.all([
    loadArenaLayer('soy/skyline.webp'),
    loadArenaLayer('soy/block.webp'),
    loadArenaLayer('soy/railway.webp'),
    loadArenaLayer('soy/cars.webp'),
    loadArenaLayer('soy/courtside.webp'),
    loadArenaLayer('soy/blacktop.webp'),
    loadArenaLayer('soy/train.webp'),
    loadArenaLayer('soy/spectators.webp'),
  ]).then(([skyline, block, railway, cars, courtside, blacktop, train, spectators]) => {
    if (skyline && block && railway && cars && courtside && blacktop && train && spectators) {
      layers = { skyline, block, railway, cars, courtside, blacktop, train, spectators };
    }
  });
  return loadPromise;
}

// Coordinates in the approved painting. The extra strip above the roofs
// covers the camera's full range on wall jumps and rising uppercuts.
const PAINTING_HEIGHT = 941;
const HEADROOM = 144;
const RAIL_PAN = 0.57;
const STREET_PAN = 0.41;
const COURTSIDE_PAN = 0.19;

function drawTrain(ctx: CanvasRenderingContext2D, train: HTMLImageElement, pan: number, t: number) {
  // Alternate directions, leaving a clear view down the avenue between trains.
  const age = t + 410;
  const distance = (age % 977) * 3.35;
  const x = Math.floor(age / 977) % 2 ? 1460 - distance : distance - 1180;
  if (x > 1350 || x < -920) return;
  ctx.drawImage(train, x + pan * RAIL_PAN, 327.5, 1126, 68);
}

function drawTraffic(ctx: CanvasRenderingContext2D, cars: HTMLImageElement, pan: number, dusk: number, t: number) {
  // The cab pulls away a beat after the sedan. Accelerate and brake behind
  // the fence, wrapping only while fully hidden by the storefront and wall.
  for (const car of [1, 0]) {
    const progress = Math.min(1, ((t + car * 32) % 750) / 450);
    const travel = progress * progress * (3 - 2 * progress);
    const x = 100 + (525 + car * 260 + travel * 1340) % 1340 + pan * STREET_PAN;
    ctx.drawImage(cars, car * 480, 0, 480, 192, x, 494, 240, 96);
    ctx.save();
    ctx.translate(x + 224, 547);
    ctx.scale(2.8, 1);
    ctx.globalCompositeOperation = 'screen';
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 20);
    light.addColorStop(0, '#fff0ae');
    light.addColorStop(0.18, `rgba(255, 200, 110, ${0.22 + dusk * 0.42})`);
    light.addColorStop(1, 'transparent');
    ctx.fillStyle = light;
    ctx.fillRect(-20, -20, 40, 40);
    ctx.restore();
  }
}

function drawStreetLighting(ctx: CanvasRenderingContext2D, pan: number, dusk: number, t: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  // Both fixtures are on the railway layer, behind the cars.
  for (const [x, y] of [[617, 410], [1014, 434]]) {
    const cx = x + pan * RAIL_PAN;
    const radius = 33 + dusk * 35;
    const glow = ctx.createRadialGradient(cx, y, 0, cx, y, radius);
    glow.addColorStop(0, '#ffbd56');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - radius, y - radius, 2 * radius, 2 * radius);
  }
  // Steam rises from the same grate even as the traffic rolls past.
  for (let i = 0; i < 8; i++) {
    const age = ((t + i * 18) % 144) / 144;
    const cx = 880 + pan * STREET_PAN + 27 * age + 8 * Math.sin(age * 13 + i);
    const cy = 562 - age * 125;
    const radius = 7 + 26 * age;
    const mist = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    mist.addColorStop(0, `rgba(255, 215, 227, ${(1 - age) * 0.6})`);
    mist.addColorStop(1, 'transparent');
    ctx.fillStyle = mist;
    ctx.fillRect(cx - radius, cy - radius, 2 * radius, 2 * radius);
  }
  ctx.restore();
}

export function drawPaintedSoyArena(
  ctx: CanvasRenderingContext2D, cameraPan: number, t: number, remaining: number, match?: MatchState,
): boolean {
  if (!layers) return false;
  const { skyline, block, railway, cars, courtside, blacktop, train, spectators } = layers;
  const scaleX = STAGE_WIDTH / skyline.width;
  const scaleY = STAGE_HEIGHT / PAINTING_HEIGHT;
  const pan = cameraPan / scaleX;
  const reaction = stagePulse(match, t);
  const dusk = clamp01((30 - remaining) / 25);
  const flicker = countdownWindow(remaining, 55, 40);

  // The camera translates the whole scene. Cancel more of its motion for
  // the distant buildings and leave the painted court markings stationary.
  ctx.save();
  ctx.scale(scaleX, scaleY);
  ctx.drawImage(skyline, pan * 0.9, -HEADROOM);
  drawPigeons(ctx, spectators, pan * 0.8, t);
  ctx.drawImage(block, pan * 0.73, 110);
  drawTrain(ctx, train, pan, t);
  ctx.drawImage(railway, 108 + pan * RAIL_PAN, 315, 1330, 224);
  drawTraffic(ctx, cars, pan, dusk, t);
  drawStreetLighting(ctx, pan, Math.max(dusk, reaction?.light ?? 0), t);
  ctx.drawImage(blacktop, 0, PAINTING_HEIGHT - blacktop.height);
  ctx.save();
  ctx.translate(pan * COURTSIDE_PAN, 0);
  ctx.drawImage(courtside, 0, -HEADROOM);
  drawCourtShot(ctx, remaining);
  drawEastsideSpectators(ctx, spectators, t, match);
  for (const burst of reaction?.bursts ?? []) drawGust(ctx, burst, 'leaves');
  ctx.restore();
  if (dusk > 0) {
    const shade = ctx.createLinearGradient(0, 0, 0, PAINTING_HEIGHT);
    shade.addColorStop(0, `rgba(13, 22, 68, ${dusk * 0.72})`);
    shade.addColorStop(0.48, `rgba(21, 32, 73, ${dusk * 0.46})`);
    shade.addColorStop(1, `rgba(11, 19, 43, ${dusk * 0.37})`);
    ctx.fillStyle = shade;
    ctx.fillRect(0, -HEADROOM, skyline.width, PAINTING_HEIGHT + HEADROOM);
  }

  // Follow the perspective of the green tube around the painted sign.
  ctx.translate(pan * COURTSIDE_PAN, 0);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = Math.max(reaction?.light ?? 0, signBrightness(t, flicker) * (0.44 + dusk * 0.5));
  ctx.strokeStyle = '#6bffc6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(55, 184);
  ctx.lineTo(444, 259);
  ctx.lineTo(442, 316);
  ctx.lineTo(52, 253);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  drawDuskLeaves(ctx, t, remaining);
  return true;
}
