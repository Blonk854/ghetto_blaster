import { GROUND_Y, STAGE_WIDTH } from '../engine/constants';
import type { MatchState } from '../types';

export interface ArenaRenderer {
  drawBackground: (
    ctx: CanvasRenderingContext2D,
    cam: number,
    t: number,
    remaining: number,
    match?: MatchState,
    zoom?: number
  ) => void;
  drawForeground: (
    ctx: CanvasRenderingContext2D,
    cam: number,
    t: number,
    remaining: number
  ) => void;
}

export function loadArenaLayer(path: string): Promise<HTMLImageElement | undefined> {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(undefined);
    image.src = `/assets/arenas/${path}`;
  });
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function getTimerRemaining(timerSeconds: number, timerSubFrame: number): number {
  const sec = Math.max(0, Math.min(99, timerSeconds));
  const sub = Math.max(0, Math.min(59, timerSubFrame)) / 60;
  return Math.max(0, sec - sub);
}

/** Returns normalized 0..1 progress while remaining timer is between hiSec and loSec */
export function countdownWindow(remaining: number, hiSec: number, loSec: number): number | null {
  if (remaining > hiSec || remaining < loSec) return null;
  return clamp01((hiSec - remaining) / Math.max(0.001, hiSec - loSec));
}

export function drawSkyGradient(
  ctx: CanvasRenderingContext2D,
  top: string,
  mid: string,
  bot: string
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, top);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, bot);
  ctx.fillStyle = grad;
  // Extend the top color behind the HUD when a rising uppercut lifts the camera.
  ctx.fillRect(0, -64, STAGE_WIDTH, GROUND_Y + 64);
}
