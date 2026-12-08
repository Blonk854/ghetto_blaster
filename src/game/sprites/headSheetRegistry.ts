import { CHARACTER_ORDER } from '../characters';
import { CharacterId } from '../types';
import { Expression } from './artistTypes';

export const HEAD_CELL_SIZE = 160;

export const EXPRESSION_INDEX: Record<Expression, number> = {
  calm: 0,
  fierce: 1,
  shout: 2,
  hurt: 3,
  happy: 4,
};

export interface HeadPlacementSpec {
  url: string;
  dx: number;
  dy: number;
  size: number;
  outlineColor: string;
}

export const HEAD_SHEET_SPECS: Record<CharacterId, HeadPlacementSpec> = {
  soy: {
    url: '/assets/heads/soy_heads.png',
    dx: -29.4,
    dy: -39.0,
    size: 54.0,
    outlineColor: '#260822',
  },
  damian: {
    url: '/assets/heads/damian_heads.png',
    dx: -26.4,
    dy: -33.8,
    size: 50.0,
    outlineColor: '#240822',
  },
  dylan: {
    url: '/assets/heads/dylan_heads.png',
    dx: -24.0,
    dy: -26.2,
    size: 45.0,
    outlineColor: '#260822',
  },
  lorena: {
    url: '/assets/heads/lorena_heads.png',
    dx: -32.4,
    dy: -38.8,
    size: 57.0,
    outlineColor: '#240822',
  },
};

interface LoadedHeadSheet {
  image: HTMLImageElement;
  outlineCanvas: HTMLCanvasElement | null;
  spec: HeadPlacementSpec;
}

class HeadSheetRegistry {
  private sheets: Partial<Record<CharacterId, LoadedHeadSheet>> = {};
  private initPromise: Promise<void> | null = null;

  public async ensureInitialized(): Promise<void> {
    if (typeof Image === 'undefined' || typeof document === 'undefined') {
      return;
    }
    if (this.initPromise) return this.initPromise;

    this.initPromise = Promise.all(
      CHARACTER_ORDER.map(
        (charId) =>
          new Promise<void>((resolve) => {
            const spec = HEAD_SHEET_SPECS[charId];
            const img = new Image();
            img.onload = () => {
              let outlineCanvas: HTMLCanvasElement | null = null;
              try {
                outlineCanvas = document.createElement('canvas');
                outlineCanvas.width = img.naturalWidth || HEAD_CELL_SIZE * 5;
                outlineCanvas.height = img.naturalHeight || HEAD_CELL_SIZE;
                const octx = outlineCanvas.getContext('2d');
                if (octx) {
                  octx.drawImage(img, 0, 0);
                  octx.globalCompositeOperation = 'source-in';
                  octx.fillStyle = spec.outlineColor;
                  octx.fillRect(0, 0, outlineCanvas.width, outlineCanvas.height);
                }
              } catch {
                outlineCanvas = null;
              }
              this.sheets[charId] = { image: img, outlineCanvas, spec };
              resolve();
            };
            img.onerror = () => {
              // Keep vector head fallback active if image fails to load
              resolve();
            };
            img.src = spec.url;
          })
      )
    ).then(() => undefined);

    return this.initPromise;
  }

  public hasHead(charId: CharacterId): boolean {
    return !!this.sheets[charId];
  }

  public drawRasterHead(
    ctx: CanvasRenderingContext2D,
    charId: CharacterId,
    expression: Expression,
    isOutlinePass: boolean,
    pad: number
  ): boolean {
    const entry = this.sheets[charId];
    if (!entry) return false;

    const idx = EXPRESSION_INDEX[expression] ?? 0;
    const sx = idx * HEAD_CELL_SIZE;
    const { dx, dy, size } = entry.spec;

    if (isOutlinePass) {
      if (!entry.outlineCanvas) return false;
      const r = Math.max(1.2, pad * 0.56);
      const diag = r * 0.707;
      const offsets: Array<[number, number]> = [
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r],
        [diag, diag],
        [-diag, diag],
        [diag, -diag],
        [-diag, -diag],
      ];
      for (const [ox, oy] of offsets) {
        ctx.drawImage(
          entry.outlineCanvas,
          sx,
          0,
          HEAD_CELL_SIZE,
          HEAD_CELL_SIZE,
          dx + ox,
          dy + oy,
          size,
          size
        );
      }
      return true;
    }

    ctx.drawImage(
      entry.image,
      sx,
      0,
      HEAD_CELL_SIZE,
      HEAD_CELL_SIZE,
      dx,
      dy,
      size,
      size
    );
    return true;
  }
}

export const headSheetRegistry = new HeadSheetRegistry();
