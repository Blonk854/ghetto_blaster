import { CHARACTER_ORDER, CHARACTERS } from '../characters';
import { AnimationId, CharacterId } from '../types';
import { BakedCharacterSheets, bakeCharacterSpriteSheets } from './characterArtist';
import { loadDamianSheets } from './damianSheets';
import { loadDylanSheets } from './dylanSheets';
import { loadLorenaSheets } from './lorenaSheets';
import { loadSoyPunchSheets } from './soyPunchSheets';
import { bodyPartRegistry } from './bodyPartRegistry';
import { headSheetRegistry } from './headSheetRegistry';
import {
  ALL_ANIMATION_IDS,
  animationFor,
  SPRITE_BAKE_SCALE,
  SPRITE_FRAME_H,
  SPRITE_FRAME_W,
} from './spriteMetadata';

export interface SpriteFlashOptions {
  color: string;
  alpha: number;
}

class SpriteRegistry {
  private baked: Partial<Record<CharacterId, BakedCharacterSheets>> = {};
  private portraits: Partial<Record<CharacterId, HTMLImageElement>> = {};
  private hitScratchCanvas: HTMLCanvasElement | null = null;
  private hitScratchCtx: CanvasRenderingContext2D | null = null;
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  private getHitScratch(width: number, height: number): {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
  } | null {
    if (typeof document === 'undefined') return null;
    const minW = SPRITE_FRAME_W * SPRITE_BAKE_SCALE;
    const minH = SPRITE_FRAME_H * SPRITE_BAKE_SCALE;
    if (!this.hitScratchCanvas) {
      this.hitScratchCanvas = document.createElement('canvas');
      this.hitScratchCanvas.width = Math.max(minW, width);
      this.hitScratchCanvas.height = Math.max(minH, height);
      this.hitScratchCtx = this.hitScratchCanvas.getContext('2d');
    } else if (this.hitScratchCanvas.width < width || this.hitScratchCanvas.height < height) {
      this.hitScratchCanvas.width = Math.max(this.hitScratchCanvas.width, width);
      this.hitScratchCanvas.height = Math.max(this.hitScratchCanvas.height, height);
      this.hitScratchCtx = this.hitScratchCanvas.getContext('2d');
    }
    if (!this.hitScratchCtx) return null;
    return { canvas: this.hitScratchCanvas, ctx: this.hitScratchCtx };
  }

  public async ensureInitialized(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        // 1. Preload raster expression head sheets, modular body parts & portraits before baking
        await Promise.all([
          loadSoyPunchSheets(),
          loadDamianSheets(),
          loadDylanSheets(),
          loadLorenaSheets(),
          headSheetRegistry.ensureInitialized(),
          bodyPartRegistry.ensureInitialized(),
          ...CHARACTER_ORDER.map(
            (charId) =>
              new Promise<void>((resolve) => {
                const img = new Image();
                let settled = false;
                const done = () => {
                  if (!settled) {
                    settled = true;
                    resolve();
                  }
                };
                img.onload = () => {
                  this.portraits[charId] = img;
                  done();
                };
                img.onerror = done;
                setTimeout(done, 1000);
                img.src = CHARACTERS[charId].portraitUrl;
              })
          ),
        ]);

        // 2. Bake all character sprite sheets into cached offscreen canvases
        for (const charId of CHARACTER_ORDER) {
          this.baked[charId] = bakeCharacterSpriteSheets(charId);
          try {
            this.verifyCharacterAnimations(charId);
          } catch (e) {
            console.warn('Animation verification warning:', e);
          }
        }
      } catch (err) {
        console.error('SpriteRegistry init error:', err);
      } finally {
        this.initialized = true;
      }
    })();

    return this.initPromise;
  }

  public isReady(): boolean {
    return this.initialized;
  }

  public getPortraitImage(charId: CharacterId): HTMLImageElement | undefined {
    return this.portraits[charId];
  }

  public verifyCharacterAnimations(charId: CharacterId): void {
    const bank = this.baked[charId];
    if (!bank) {
      throw new Error(`Missing baked sprite sheets for character: ${charId}`);
    }
    for (const animId of ALL_ANIMATION_IDS) {
      const sheet = bank.sheets[animId];
      const meta = animationFor(charId, animId);
      if (
        !sheet ||
        sheet.width !== meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount ||
        sheet.height !== meta.frameHeight * SPRITE_BAKE_SCALE
      ) {
        throw new Error(`Invalid sprite sheet for ${charId}:${animId}`);
      }
    }
  }

  public drawSpriteFrame(
    ctx: CanvasRenderingContext2D,
    charId: CharacterId,
    animId: AnimationId,
    frameIdx: number,
    worldX: number,
    worldY: number,
    facing: 1 | -1,
    uniformScale: number,
    flash?: SpriteFlashOptions
  ): void {
    const bank = this.baked[charId];
    if (!bank) return;
    const sheet = bank.sheets[animId];
    const meta = animationFor(charId, animId);
    if (!sheet || !meta) return;

    const clampedFrame = Math.max(0, Math.min(meta.frameCount - 1, frameIdx));
    const srcW = meta.frameWidth * SPRITE_BAKE_SCALE;
    const srcH = meta.frameHeight * SPRITE_BAKE_SCALE;
    const sx = clampedFrame * srcW;

    let source: CanvasImageSource = sheet;
    let sourceX = sx;

    if (flash && flash.alpha > 0) {
      const scratch = this.getHitScratch(srcW, srcH);
      if (scratch) {
        const sctx = scratch.ctx;
        sctx.globalCompositeOperation = 'source-over';
        sctx.globalAlpha = 1;
        sctx.clearRect(0, 0, srcW, srcH);
        sctx.drawImage(sheet, sx, 0, srcW, srcH, 0, 0, srcW, srcH);
        sctx.globalCompositeOperation = 'source-atop';
        sctx.globalAlpha = Math.max(0, Math.min(1, flash.alpha));
        sctx.fillStyle = flash.color;
        sctx.fillRect(0, 0, srcW, srcH);
        sctx.globalAlpha = 1;
        sctx.globalCompositeOperation = 'source-over';

        source = scratch.canvas;
        sourceX = 0;
      }
    }

    ctx.save();
    ctx.translate(Math.round(worldX), Math.round(worldY));
    ctx.scale(facing * uniformScale, uniformScale);

    ctx.drawImage(
      source,
      sourceX,
      0,
      srcW,
      srcH,
      -meta.footPivotX,
      -meta.footPivotY,
      meta.frameWidth,
      meta.frameHeight
    );

    ctx.restore();
  }

  public blitSpriteFrame(
    target: HTMLCanvasElement,
    charId: CharacterId,
    animId: AnimationId,
    frameIdx: number
  ): void {
    const bank = this.baked[charId];
    if (!bank) return;
    const sheet = bank.sheets[animId];
    const meta = animationFor(charId, animId);
    if (!sheet || !meta) return;

    const srcW = meta.frameWidth * SPRITE_BAKE_SCALE;
    const srcH = meta.frameHeight * SPRITE_BAKE_SCALE;
    const clamped = Math.max(0, Math.min(meta.frameCount - 1, frameIdx));
    target.width = srcW;
    target.height = srcH;
    const ctx = target.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, srcW, srcH);
    ctx.drawImage(sheet, clamped * srcW, 0, srcW, srcH, 0, 0, srcW, srcH);
  }
}

export const spriteRegistry = new SpriteRegistry();
