import type { AnimationId } from '../types';
import { animationFor, SPRITE_BAKE_SCALE } from './spriteMetadata';

const sheets: Partial<Record<AnimationId, HTMLImageElement>> = {};
let loading: Promise<void[]> | undefined;

function loadDylanSheet(filename: string, ids: readonly AnimationId[]): Promise<void> {
  const meta = animationFor('dylan', ids[0]);
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      if (
        image.width === meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount &&
        image.height === meta.frameHeight * SPRITE_BAKE_SCALE
      ) {
        for (const id of ids) sheets[id] = image;
      }
      resolve();
    };
    image.onerror = () => resolve();
    image.src = '/assets/animations/dylan/' + filename;
  });
}

export async function loadDylanSheets(): Promise<void> {
  if (typeof Image === 'undefined') return;
  loading ??= Promise.all([
    loadDylanSheet('idle.png', ['idle']),
    loadDylanSheet('walking.png', ['walkForward', 'walkBackward']),
    loadDylanSheet('jump.png', ['neutralJump']),
    loadDylanSheet('jump-land.png', ['jumpLand']),
  ]);
  await loading;
}

export function drawDylanFrame(
  ctx: CanvasRenderingContext2D,
  id: AnimationId,
  frame: number,
  x: number,
  y: number
): boolean {
  const sheet = sheets[id];
  if (!sheet) return false;
  const { frameWidth, frameHeight, frameCount } = animationFor('dylan', id);
  const clamped = Math.max(0, Math.min(frameCount - 1, frame));
  const atlasFrame = id === 'walkBackward' ? frameCount - 1 - clamped : clamped;
  const w = frameWidth * SPRITE_BAKE_SCALE;
  const h = frameHeight * SPRITE_BAKE_SCALE;
  ctx.drawImage(sheet, atlasFrame * w, 0, w, h, x, y, frameWidth, frameHeight);
  return true;
}
