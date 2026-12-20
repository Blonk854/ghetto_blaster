import type { AnimationId, CharacterId } from '../types';
import { animationFor, SPRITE_BAKE_SCALE } from './spriteMetadata';

// The renderer bakes its canvases once. A slow image must settle before that bake,
// otherwise the procedural fallback stays cached even when the painting arrives.
export function paintedSheetLoader(
  character: CharacterId,
  sheets: Partial<Record<AnimationId, HTMLImageElement>>
) {
  return (filename: string, ids: readonly AnimationId[]): Promise<void> => {
    const meta = animationFor(character, ids[0]);
    return new Promise(resolve => {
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
      image.src = `/assets/animations/${character}/${filename}`;
    });
  };
}
