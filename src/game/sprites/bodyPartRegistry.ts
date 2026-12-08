import { CHARACTER_ORDER } from '../characters';
import { CharacterId } from '../types';

/** Pixel rectangle in a shared transparent atlas. */
interface AtlasRegion { x: number; y: number; w: number; h: number }
type PartImage = HTMLImageElement | HTMLCanvasElement;

export interface PartPlacementSpec {
  url: string;
  region?: AtlasRegion;
  /** Bottom attachment fade (normalized height), for a yoke layered over thighs. */
  fadeBottom?: number;
  /** Original source height when a cropped part retains source-specific seam masks. */
  seamReferenceHeight?: number;
  /** Top-left X offset relative to joint pivot in logical sprite coordinates */
  dx: number;
  /** Top-left Y offset relative to joint pivot in logical sprite coordinates */
  dy: number;
  /** Rendered width in logical sprite coordinates */
  w: number;
  /** Rendered height in logical sprite coordinates */
  h: number;
  /** Optional constant rotation offset (radians) applied around joint pivot */
  angleOffset?: number;
  /** Optional ankle collar target offset relative to foot pivot for shin-over-shoe locking */
  collarDx?: number;
  collarDy?: number;
  /** Optional load-time seam masking for modular box parts */
  seamBlend?: 'soyTorso' | 'soyHandWrist' | 'lorenaTorso' | 'lorenaFistWrist' | 'lorenaOpenHandWrist';
}

export interface LimbPlacementSpec {
  url: string;
  region?: AtlasRegion;
  /** Fade the overlap tails only, leaving opaque material at the joint pivots. */
  overlap?: { start?: number; end?: number };
  /** Normalized X position (0..1) along PNG width where proximal joint sits */
  startInsetRatio: number;
  /** Normalized X position (0..1) along PNG width where distal joint sits */
  endInsetRatio: number;
  /** Normalized Y position (0..1) along PNG height where proximal joint sits (default: 0.5) */
  startCenterYRatio?: number;
  /** Normalized Y position (0..1) along PNG height where distal joint sits (default: 0.5) */
  endCenterYRatio?: number;
  /** Rendered thickness (height) in logical sprite coordinates */
  thickness: number;
  /** Mirror Y when bone orientation reverses key-light side (default: true) */
  flipTopForLight?: boolean;
  /** Optional load-time joint seam blending */
  seamBlend?:
    | 'thighDistal'
    | 'shinProximal'
    | 'soyUpperArm'
    | 'soyForearm'
    | 'soyThigh'
    | 'soyShin'
    | 'lorenaUpperArm'
    | 'lorenaForearm'
    | 'lorenaThigh'
    | 'lorenaShin';
}

export interface BodyPartSpec {
  outlineColor: string;
  /** Reference torso length used to scale height if torso length deviates */
  torsoRefLen?: number;
  /** Draw raster shin before shoe so fitted tights/pants tuck inside high-top collars */
  shinUnderShoe?: boolean;
  torso?: PartPlacementSpec;
  /** Separate waist/hip artwork, drawn over the thighs and below the shirt. */
  pelvis?: PartPlacementSpec;
  fist?: PartPlacementSpec;
  openHand?: PartPlacementSpec;
  fistFar?: PartPlacementSpec;
  openHandFar?: PartPlacementSpec;
  shoeNear?: PartPlacementSpec;
  shoeFar?: PartPlacementSpec;
  upperArm?: LimbPlacementSpec;
  forearm?: LimbPlacementSpec;
  thigh?: LimbPlacementSpec;
  thighFar?: LimbPlacementSpec;
  shin?: LimbPlacementSpec;
}

const soyThighPlacement = {
  region: { x: 90, y: 60, w: 1738, h: 698 },
  startInsetRatio: 0.10,
  endInsetRatio: 0.88,
  thickness: 27,
  flipTopForLight: false,
  seamBlend: 'soyThigh',
} as const;

export const BODY_PART_SPECS: Partial<Record<CharacterId, BodyPartSpec>> = {
  soy: {
    outlineColor: '#260822',
    torsoRefLen: 39,
    torso: {
      // Retain the portrait-matched shirt; the belt and hips now articulate separately.
      url: '/assets/parts/soy_torso.png',
      region: { x: 0, y: 0, w: 139, h: 165 },
      dx: -23.6,
      dy: -55.4,
      w: 46.8,
      h: 52.68,
      seamBlend: 'soyTorso',
      seamReferenceHeight: 228,
    },
    pelvis: {
      url: '/assets/parts/soy-v2/rig-atlas.png',
      region: { x: 73, y: 652, w: 380, h: 228 },
      dx: -19,
      dy: -4,
      w: 38,
      h: 17,
      fadeBottom: 0.64,
    },
    fist: {
      url: '/assets/parts/soy_fist.png',
      dx: -3.7,
      dy: -13.0,
      w: 20.8,
      h: 19.4,
      seamBlend: 'soyHandWrist',
    },
    openHand: {
      url: '/assets/parts/soy_open_hand.png',
      dx: -3.7,
      dy: -12.5,
      w: 25.4,
      h: 18.4,
      seamBlend: 'soyHandWrist',
    },
    fistFar: {
      url: '/assets/parts/soy_fist_far.png',
      dx: -3.1,
      dy: -13.7,
      w: 20.6,
      h: 19.8,
      seamBlend: 'soyHandWrist',
    },
    openHandFar: {
      url: '/assets/parts/soy_open_hand_far.png',
      dx: -3.3,
      dy: -14.1,
      w: 26.2,
      h: 20.4,
      seamBlend: 'soyHandWrist',
    },
    shoeNear: {
      url: '/assets/parts/soy_shoe_near.png',
      dx: -12.7,
      dy: -16.6,
      w: 29.5,
      h: 19.9,
      collarDx: -3.3,
      collarDy: -10.1,
    },
    shoeFar: {
      url: '/assets/parts/soy_shoe_far.png',
      dx: -12.4,
      dy: -14.2,
      w: 29.0,
      h: 17.2,
      collarDx: -3.3,
      collarDy: -8.5,
    },
    upperArm: {
      url: '/assets/parts/soy-v2/rig-atlas.png',
      region: { x: 545, y: 167, w: 437, h: 196 },
      startInsetRatio: 0.22,
      endInsetRatio: 0.86,
      thickness: 23,
      flipTopForLight: false,
      seamBlend: 'soyUpperArm',
    },
    forearm: {
      url: '/assets/parts/soy-v2/rig-atlas.png',
      region: { x: 1068, y: 198, w: 417, h: 154 },
      startInsetRatio: 0.14,
      endInsetRatio: 0.91,
      thickness: 18.0,
      flipTopForLight: false,
      overlap: { start: 0.14, end: 0.89 },
    },
    thigh: {
      ...soyThighPlacement,
      url: '/assets/parts/soy-v2/thigh-outer.png',
    },
    thighFar: {
      ...soyThighPlacement,
      url: '/assets/parts/soy-v2/thigh-inner.png',
    },
    shin: {
      url: '/assets/parts/soy-v2/rig-atlas.png',
      region: { x: 1058, y: 672, w: 424, h: 172 },
      startInsetRatio: 0.14,
      endInsetRatio: 0.94,
      thickness: 20.0,
      flipTopForLight: false,
      overlap: { start: 0.14 },
    },
  },
  damian: {
    outlineColor: '#240822',
    torsoRefLen: 42,
    torso: {
      url: '/assets/parts/damian_torso.png',
      dx: -23.0,
      dy: -53.2,
      w: 47.2,
      h: 60.6,
    },
    fist: {
      url: '/assets/parts/damian_fist.png',
      dx: -4.4,
      dy: -9.6,
      w: 18.6,
      h: 17.3,
    },
    openHand: {
      url: '/assets/parts/damian_open_hand.png',
      dx: -4.6,
      dy: -9.2,
      w: 21.3,
      h: 15.4,
    },
    shoeNear: {
      url: '/assets/parts/damian_shoe_near.png',
      dx: -9.4,
      dy: -21.9,
      w: 31.6,
      h: 25.4,
    },
    shoeFar: {
      url: '/assets/parts/damian_shoe_far.png',
      dx: -8.6,
      dy: -20.4,
      w: 30.0,
      h: 23.6,
    },
  },
  dylan: {
    outlineColor: '#260822',
    torsoRefLen: 39,
    torso: {
      url: '/assets/parts/dylan_torso.png',
      dx: -25.1,
      dy: -50.8,
      w: 50.2,
      h: 63.2,
    },
    fist: {
      url: '/assets/parts/dylan_fist.png',
      dx: -3.2,
      dy: -9.8,
      w: 17.8,
      h: 16.6,
    },
    openHand: {
      url: '/assets/parts/dylan_open_hand.png',
      dx: -3.2,
      dy: -9.8,
      w: 21.8,
      h: 14.1,
    },
    shoeNear: {
      url: '/assets/parts/dylan_shoe_near.png',
      dx: -12.8,
      dy: -16.7,
      w: 29.0,
      h: 19.9,
    },
    shoeFar: {
      url: '/assets/parts/dylan_shoe_far.png',
      dx: -12.1,
      dy: -13.2,
      w: 28.5,
      h: 16.0,
    },
  },
  lorena: {
    outlineColor: '#240822',
    torsoRefLen: 38,
    shinUnderShoe: true,
    torso: {
      url: '/assets/parts/lorena_torso.png',
      dx: -19.8,
      dy: -45.4,
      w: 40.8,
      h: 91.7,
      seamBlend: 'lorenaTorso',
    },
    fist: {
      url: '/assets/parts/lorena_fist.png',
      dx: -2.2,
      dy: -9.8,
      w: 15.0,
      h: 15.1,
      angleOffset: 0.24,
      seamBlend: 'lorenaFistWrist',
    },
    openHand: {
      url: '/assets/parts/lorena_open_hand.png',
      dx: -3.4,
      dy: -5.9,
      w: 21.6,
      h: 12.5,
      seamBlend: 'lorenaOpenHandWrist',
    },
    shoeNear: {
      url: '/assets/parts/lorena_shoe_near.png',
      dx: -10.1,
      dy: -20.6,
      w: 29.5,
      h: 24.3,
      collarDx: -1.6,
      collarDy: -14.7,
    },
    shoeFar: {
      url: '/assets/parts/lorena_shoe_far.png',
      dx: -10.8,
      dy: -18.2,
      w: 28.8,
      h: 21.4,
      collarDx: -3.0,
      collarDy: -13.1,
    },
    upperArm: {
      url: '/assets/parts/lorena_upper_arm.png',
      startInsetRatio: 0.19,
      endInsetRatio: 0.89,
      startCenterYRatio: 0.475,
      endCenterYRatio: 0.571,
      thickness: 13.4,
      seamBlend: 'lorenaUpperArm',
    },
    forearm: {
      url: '/assets/parts/lorena_forearm.png',
      startInsetRatio: 0.14,
      endInsetRatio: 0.955,
      startCenterYRatio: 0.451,
      endCenterYRatio: 0.489,
      thickness: 10.2,
      seamBlend: 'lorenaForearm',
    },
    thigh: {
      url: '/assets/parts/lorena_thigh.png',
      startInsetRatio: 0.11,
      endInsetRatio: 0.90,
      startCenterYRatio: 0.483,
      endCenterYRatio: 0.635,
      thickness: 24.4,
      flipTopForLight: false,
      seamBlend: 'lorenaThigh',
    },
    shin: {
      url: '/assets/parts/lorena_shin.png',
      startInsetRatio: 0.13,
      endInsetRatio: 0.94,
      startCenterYRatio: 0.504,
      endCenterYRatio: 0.519,
      thickness: 14.0,
      flipTopForLight: false,
      seamBlend: 'lorenaShin',
    },
  },
};

export type LimbSlot = 'upperArm' | 'forearm' | 'thigh' | 'thighFar' | 'shin';
type BoxPartSlot = 'torso' | 'pelvis' | 'fist' | 'openHand' | 'fistFar' | 'openHandFar' | 'shoeNear' | 'shoeFar';
type PartSlot = BoxPartSlot | LimbSlot;

interface LoadedBoxPart {
  image: PartImage;
  fillCanvas: HTMLCanvasElement | null;
  outlineCanvas: HTMLCanvasElement | null;
  spec: PartPlacementSpec;
}

interface LoadedLimbPart {
  image: PartImage;
  fillCanvas: HTMLCanvasElement | null;
  shadowCanvas: HTMLCanvasElement | null;
  alternateFarFill?: HTMLCanvasElement | null;
  outlineCanvas: HTMLCanvasElement | null;
  spec: LimbPlacementSpec;
}

interface LoadedCharacterParts {
  spec: BodyPartSpec;
  boxes: Partial<Record<BoxPartSlot, LoadedBoxPart>>;
  limbs: Partial<Record<LimbSlot, LoadedLimbPart>>;
}

const BOX_PART_SLOTS: BoxPartSlot[] = [
  'torso',
  'pelvis',
  'fist',
  'openHand',
  'fistFar',
  'openHandFar',
  'shoeNear',
  'shoeFar',
];
const LIMB_SLOTS: LimbSlot[] = ['upperArm', 'forearm', 'thigh', 'thighFar', 'shin'];

function atlasPart(image: HTMLImageElement, region?: AtlasRegion): PartImage {
  if (!region) return image;
  const canvas = document.createElement('canvas');
  // Parts render at tens of logical pixels. Cap oversized source art once on load
  // rather than repeatedly downsampling multi-megapixel textures for every frame.
  const scale = Math.min(1, 512 / Math.max(region.w, region.h));
  canvas.width = Math.round(region.w * scale);
  canvas.height = Math.round(region.h * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot extract body part atlas');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, region.x, region.y, region.w, region.h, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function buildOverlapCanvas(image: PartImage, overlap: NonNullable<LimbPlacementSpec['overlap']>): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let x = 0; x < canvas.width; x++) {
    const u = x / (canvas.width - 1);
    const start = overlap.start ? smoothstep01(u / overlap.start) : 1;
    const end = overlap.end != null ? smoothstep01((1 - u) / (1 - overlap.end)) : 1;
    for (let y = 0; y < canvas.height; y++) {
      const a = (y * canvas.width + x) * 4 + 3;
      pixels.data[a] = Math.round(pixels.data[a] * start * end);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

function fadeBottomCanvas(image: PartImage, start: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createLinearGradient(0, canvas.height * start, 0, canvas.height);
  mask.addColorStop(0, '#fff');
  mask.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

function buildOutlineCanvas(src: CanvasImageSource, w: number, h: number, outlineColor: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const octx = canvas.getContext('2d');
    if (!octx || w === 0 || h === 0) return null;
    octx.drawImage(src, 0, 0);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = outlineColor;
    octx.fillRect(0, 0, w, h);
    return canvas;
  } catch {
    return null;
  }
}

function buildShadowCanvas(src: CanvasImageSource, w: number, h: number, preserveSleeve = false): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const sctx = canvas.getContext('2d');
    if (!sctx || w === 0 || h === 0) return null;
    sctx.drawImage(src, 0, 0);
    sctx.globalCompositeOperation = 'source-atop';
    const limbShadow = 'rgba(20, 10, 28, 0.16)';
    if (preserveSleeve) {
      // Leave the white shoulder lit like the torso. Restore the usual depth
      // shading across the cuff before the bare arm meets the forearm.
      const tint = sctx.createLinearGradient(w * 0.37, 0, w * 0.55, 0);
      tint.addColorStop(0, 'rgba(20, 10, 28, 0)');
      tint.addColorStop(1, limbShadow);
      sctx.fillStyle = tint;
    } else {
      sctx.fillStyle = limbShadow;
    }
    sctx.fillRect(0, 0, w, h);
    return canvas;
  } catch {
    return null;
  }
}

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function findColumnBounds(data: Uint8ClampedArray, w: number, h: number): { topY: Int16Array; botY: Int16Array } {
  const topY = new Int16Array(w);
  const botY = new Int16Array(w);
  for (let x = 0; x < w; x++) {
    let top = h;
    let bot = -1;
    for (let y = 0; y < h; y++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (top === h) top = y;
        bot = y;
      }
    }
    topY[x] = top;
    botY[x] = bot;
  }
  return { topY, botY };
}

function findRowBounds(data: Uint8ClampedArray, w: number, h: number): { leftX: Int16Array; rightX: Int16Array } {
  const leftX = new Int16Array(h);
  const rightX = new Int16Array(h);
  for (let y = 0; y < h; y++) {
    let lx = w;
    let rx = -1;
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (lx === w) lx = x;
        rx = x;
      }
    }
    leftX[y] = lx;
    rightX[y] = rx;
  }
  return { leftX, rightX };
}

function inpaintDistalCap(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  topY: Int16Array,
  botY: Int16Array,
  cleanStartRatio: number,
  capStartRatio: number,
  probeMaxRatio: number,
  lumThreshold: number,
  fallbackUpper: [number, number, number],
  fallbackLower: [number, number, number]
): void {
  const lumAt = (idx: number) => 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  const cleanStartX = Math.floor(w * cleanStartRatio);
  const capStartX = Math.floor(w * capStartRatio);
  const probeStartX = Math.floor(w * Math.max(0.5, cleanStartRatio - 0.04));
  const probeEndX = Math.floor(w * probeMaxRatio);

  const refR = new Uint8ClampedArray(h);
  const refG = new Uint8ClampedArray(h);
  const refB = new Uint8ClampedArray(h);
  for (let y = 0; y < h; y++) {
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let count = 0;
    for (let sx = probeStartX; sx < probeEndX; sx++) {
      const i = (y * w + sx) * 4;
      if (data[i + 3] > 180 && lumAt(i) >= lumThreshold) {
        sumR += data[i];
        sumG += data[i + 1];
        sumB += data[i + 2];
        count++;
      }
    }
    if (count > 0) {
      refR[y] = Math.round(sumR / count);
      refG[y] = Math.round(sumG / count);
      refB[y] = Math.round(sumB / count);
    } else {
      const normY = y / Math.max(1, h - 1);
      const fb = normY < 0.55 ? fallbackUpper : fallbackLower;
      refR[y] = fb[0];
      refG[y] = fb[1];
      refB[y] = fb[2];
    }
  }

  for (let x = cleanStartX; x < w; x++) {
    const top = topY[x];
    const bot = botY[x];
    if (bot < top) continue;
    const inDistalCap = x >= capStartX;
    for (let y = top; y <= bot; y++) {
      const i = (y * w + x) * 4;
      const a = data[i + 3];
      if (a === 0) continue;
      const nearOuterRim = !inDistalCap && (y <= top + 4 || y >= bot - 4);
      if (nearOuterRim) continue;

      const lum = lumAt(i);
      if (lum < lumThreshold || (inDistalCap && a < 245)) {
        let sampleY = y;
        let bestR = refR[y];
        let bestG = refG[y];
        let bestB = refB[y];
        const probeX = Math.min(x, probeEndX);
        for (let dy = 0; dy <= 14; dy++) {
          const tryUp = y - dy;
          const tryDn = y + dy;
          if (tryUp >= 0) {
            const pi = (tryUp * w + probeX) * 4;
            if (data[pi + 3] > 220 && lumAt(pi) >= lumThreshold) {
              sampleY = tryUp;
              bestR = data[pi];
              bestG = data[pi + 1];
              bestB = data[pi + 2];
              break;
            }
          }
          if (tryDn < h) {
            const pi = (tryDn * w + probeX) * 4;
            if (data[pi + 3] > 220 && lumAt(pi) >= lumThreshold) {
              sampleY = tryDn;
              bestR = data[pi];
              bestG = data[pi + 1];
              bestB = data[pi + 2];
              break;
            }
          }
        }
        const blend = sampleY === y ? 0.88 : 0.72;
        data[i] = Math.round(bestR * blend + refR[y] * (1 - blend));
        data[i + 1] = Math.round(bestG * blend + refG[y] * (1 - blend));
        data[i + 2] = Math.round(bestB * blend + refB[y] * (1 - blend));
        if (lum < lumThreshold && a > 200) {
          data[i + 3] = 255;
        }
      }
    }
  }
}

function stripAndFeatherProximalCap(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  topY: Int16Array,
  botY: Int16Array,
  opts: {
    borderMaxRatio: number;
    stripFullRatio: number;
    capTipRatio: number;
    lumThreshold: number;
    fallbackRgb: [number, number, number];
    featherU0: number;
    featherU1: number;
    featherEndRatio: number;
    internalSeamMinRatio?: number;
    internalSeamMaxRatio?: number;
  }
): void {
  const lumAt = (idx: number) => 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  const borderMaxX = Math.floor(w * opts.borderMaxRatio);
  const fadeSpan = Math.max(0.02, opts.borderMaxRatio - opts.stripFullRatio);

  for (let x = 0; x < borderMaxX; x++) {
    const top = topY[x];
    const bot = botY[x];
    if (bot < top) continue;
    const u = x / w;
    const stripStrength = 1 - smoothstep01((u - opts.stripFullRatio) / fadeSpan);
    const inInternalSeam =
      opts.internalSeamMinRatio != null &&
      opts.internalSeamMaxRatio != null &&
      u >= opts.internalSeamMinRatio &&
      u <= opts.internalSeamMaxRatio;

    if (stripStrength <= 0.01 && !inInternalSeam) continue;

    for (let y = top; y <= bot; y++) {
      const i = (y * w + x) * 4;
      const a = data[i + 3];
      if (a === 0) continue;

      const distFromTop = y - top;
      const distFromBot = bot - y;
      const nearCapBoundary = u < opts.capTipRatio || distFromTop <= 8 || distFromBot <= 8;
      if (!nearCapBoundary && !inInternalSeam) continue;

      const lum = lumAt(i);
      if (lum < opts.lumThreshold || (!inInternalSeam && a < 245)) {
        const innerY = Math.max(
          top + 10,
          Math.min(bot - 10, Math.round((top + bot) * 0.5 + (y - (top + bot) * 0.5) * 0.55))
        );
        let sr = opts.fallbackRgb[0];
        let sg = opts.fallbackRgb[1];
        let sb = opts.fallbackRgb[2];
        for (let sx = Math.max(x, Math.floor(w * 0.06)); sx < borderMaxX; sx += 2) {
          const si = (innerY * w + sx) * 4;
          if (data[si + 3] > 220 && lumAt(si) >= opts.lumThreshold) {
            sr = data[si];
            sg = data[si + 1];
            sb = data[si + 2];
            break;
          }
        }
        const blendAmt = inInternalSeam && !nearCapBoundary ? Math.max(stripStrength, 0.85) : stripStrength;
        data[i] = Math.round(data[i] * (1 - blendAmt) + sr * blendAmt);
        data[i + 1] = Math.round(data[i + 1] * (1 - blendAmt) + sg * blendAmt);
        data[i + 2] = Math.round(data[i + 2] * (1 - blendAmt) + sb * blendAmt);
      }
    }
  }

  const midY = h * 0.5;
  const halfH = Math.max(1, h * 0.44);
  const featherEndX = Math.ceil(w * opts.featherEndRatio);
  for (let x = 0; x < featherEndX; x++) {
    const u = x / w;
    for (let y = 0; y < h; y++) {
      const i = (y * w + x) * 4;
      const a = data[i + 3];
      if (a === 0) continue;
      const dyNorm = Math.min(1, Math.abs(y - midY) / halfH);
      const curveShift = 0.028 * dyNorm * dyNorm;
      const u0 = opts.featherU0 + curveShift;
      const u1 = opts.featherU1 + curveShift * 0.7;
      const t = smoothstep01((u - u0) / (u1 - u0));
      data[i + 3] = Math.round(a * t);
    }
  }
}

function buildSeamBlendedLimbCanvases(
  img: PartImage,
  mode: NonNullable<LimbPlacementSpec['seamBlend']>,
  outlineColor: string
): { fillCanvas: HTMLCanvasElement; outlineCanvas: HTMLCanvasElement | null } | null {
  if (typeof document === 'undefined') return null;
  try {
    const w = img.width;
    const h = img.height;
    if (w === 0 || h === 0) return null;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const { topY, botY } = findColumnBounds(data, w, h);
    let outlineCanvas: HTMLCanvasElement | null = null;

    if (mode === 'thighDistal' || mode === 'soyThigh') {
      inpaintDistalCap(data, w, h, topY, botY, 0.805, 0.845, 0.84, 126, [186, 166, 106], [158, 138, 86]);
      if (mode === 'soyThigh') {
        stripAndFeatherProximalCap(data, w, h, topY, botY, {
          borderMaxRatio: 0.145,
          stripFullRatio: 0.095,
          capTipRatio: 0.08,
          lumThreshold: 124,
          fallbackRgb: [164, 144, 92],
          featherU0: 0.015,
          featherU1: 0.11,
          featherEndRatio: 0.145,
        });
      }
    } else if (mode === 'shinProximal' || mode === 'soyShin') {
      stripAndFeatherProximalCap(data, w, h, topY, botY, {
        borderMaxRatio: 0.27,
        stripFullRatio: 0.185,
        capTipRatio: 0.13,
        lumThreshold: 130,
        fallbackRgb: [158, 136, 84],
        featherU0: 0.03,
        featherU1: 0.205,
        featherEndRatio: 0.25,
      });

      if (mode === 'soyShin') {
        // Trim protruding rounded ankle stump past the rolled cargo trouser cuff hem (x >= 0.952*w)
        // on both fill and outline canvases so no outline loop peeks onto sneaker laces.
        const cuffTrimX = Math.floor(w * 0.952);
        const aaStart = cuffTrimX - 2;
        outlineCanvas = buildOutlineCanvas(img, w, h, outlineColor);
        const octx = outlineCanvas?.getContext('2d') ?? null;
        const oImgData = octx ? octx.getImageData(0, 0, w, h) : null;
        for (let x = aaStart; x < w; x++) {
          const factor = x >= cuffTrimX ? 0 : smoothstep01((cuffTrimX - x) / 2.5);
          for (let y = 0; y < h; y++) {
            const idx = (y * w + x) * 4 + 3;
            data[idx] = Math.round(data[idx] * factor);
            if (oImgData) {
              oImgData.data[idx] = Math.round(oImgData.data[idx] * factor);
            }
          }
        }
        if (octx && oImgData) {
          octx.putImageData(oImgData, 0, 0);
        }
      }
    } else if (mode === 'soyUpperArm') {
      // Proximal shoulder ball: preserve full rounded deltoid curve, clean frayed scanlines & dark border pixels
      // inside fillCanvas (u < 0.36) so Pass 0's outline never bleeds through translucent pixels as a smudge and
      // no dark seam line cuts onto the white chest; soften heavy outer sleeve shading to match portrait clarity.
      const lumAt = (idx: number) => 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      const capMaxX = Math.floor(w * 0.40);
      for (let x = 0; x < capMaxX; x++) {
        const top = topY[x];
        const bot = botY[x];
        if (bot < top) continue;
        const u = x / w;
        for (let y = top; y <= bot; y++) {
          const i = (y * w + x) * 4;
          const a = data[i + 3];
          if (a === 0) continue;
          const distTop = y - top;
          const distBot = bot - y;
          const lum = lumAt(i);
          const normY = y / h;
          const isEdge = distTop <= 5 || distBot <= 5;

          if (isEdge && u < 0.36) {
            const edgeFade = u < 0.26 ? 1.0 : 1 - smoothstep01((u - 0.26) / 0.10);
            if (lum < 220 || (a > 90 && a < 255)) {
              const targetRgb = normY < 0.78 ? [242, 247, 250] : [230, 238, 244];
              data[i] = Math.round(data[i] * (1 - edgeFade) + targetRgb[0] * edgeFade);
              data[i + 1] = Math.round(data[i + 1] * (1 - edgeFade) + targetRgb[1] * edgeFade);
              data[i + 2] = Math.round(data[i + 2] * (1 - edgeFade) + targetRgb[2] * edgeFade);
              if (a > 120) data[i + 3] = 255;
            }
            continue;
          }

          if (u < 0.24) {
            const targetRgb = normY < 0.80 ? [243, 248, 250] : [232, 240, 246];
            const thresh = normY < 0.80 ? 238 : 226;
            if (lum < thresh || (a > 90 && a < 255)) {
              const fade = u < 0.15 ? 1.0 : 1 - smoothstep01((u - 0.15) / 0.09);
              const str = lum < 160 ? 1.0 : fade * 0.94;
              data[i] = Math.round(data[i] * (1 - str) + targetRgb[0] * str);
              data[i + 1] = Math.round(data[i + 1] * (1 - str) + targetRgb[1] * str);
              data[i + 2] = Math.round(data[i + 2] * (1 - str) + targetRgb[2] * str);
              if (a > 120) data[i + 3] = 255;
            }
          } else if (u < 0.39 && !isEdge && lum >= 120 && lum < 222) {
            const fadeOut = 1 - smoothstep01((u - 0.24) / 0.15);
            const lift = (234 - lum) * 0.75 * fadeOut;
            data[i] = Math.min(255, Math.round(data[i] + lift));
            data[i + 1] = Math.min(255, Math.round(data[i + 1] + lift));
            data[i + 2] = Math.min(255, Math.round(data[i + 2] + lift * 0.96));
          }
        }
      }
      // Distal elbow ball: keep opaque warm skin and remove distal cap border (preserves bicep creases at <=0.74w)
      inpaintDistalCap(data, w, h, topY, botY, 0.79, 0.85, 0.85, 130, [224, 154, 92], [202, 132, 74]);
      ctx.putImageData(imgData, 0, 0);
      outlineCanvas = buildOutlineCanvas(canvas, w, h, outlineColor);
    } else if (mode === 'soyForearm') {
      // Proximal elbow cap: strip border + internal curved elbow cap seam at x~0.205w and feather onto upperArm
      stripAndFeatherProximalCap(data, w, h, topY, botY, {
        borderMaxRatio: 0.245,
        stripFullRatio: 0.18,
        capTipRatio: 0.14,
        lumThreshold: 132,
        fallbackRgb: [214, 144, 84],
        featherU0: 0.025,
        featherU1: 0.20,
        featherEndRatio: 0.24,
        internalSeamMinRatio: 0.175,
        internalSeamMaxRatio: 0.232,
      });
      // Distal wrist cap: keep opaque warm skin and strip dark wrist border, then trim protruding distal stump past 0.915*w
      inpaintDistalCap(data, w, h, topY, botY, 0.86, 0.90, 0.89, 128, [222, 152, 90], [204, 134, 76]);
      const wristTrimX = Math.floor(w * 0.915);
      const aaStart = wristTrimX - 2;
      outlineCanvas = buildOutlineCanvas(img, w, h, outlineColor);
      const octx = outlineCanvas?.getContext('2d') ?? null;
      const oImgData = octx ? octx.getImageData(0, 0, w, h) : null;
      for (let x = aaStart; x < w; x++) {
        const factor = x >= wristTrimX ? 0 : smoothstep01((wristTrimX - x) / 2.5);
        for (let y = 0; y < h; y++) {
          const idx = (y * w + x) * 4 + 3;
          data[idx] = Math.round(data[idx] * factor);
          if (oImgData) {
            oImgData.data[idx] = Math.round(oImgData.data[idx] * factor);
          }
        }
      }
      if (octx && oImgData) {
        octx.putImageData(oImgData, 0, 0);
      }
    } else if (mode === 'lorenaUpperArm') {
      // Keep the charcoal cap sleeve 100% opaque so it seats crisply inside the gold armhole trim;
      // only clean the distal bare elbow cap outline so upperArm blends seamlessly into forearm.
      inpaintDistalCap(data, w, h, topY, botY, 0.84, 0.885, 0.87, 130, [241, 172, 116], [208, 138, 86]);
    } else if (mode === 'lorenaForearm') {
      // Proximal bare elbow: strip dark elbow outline and feather onto upperArm
      stripAndFeatherProximalCap(data, w, h, topY, botY, {
        borderMaxRatio: 0.21,
        stripFullRatio: 0.15,
        capTipRatio: 0.12,
        lumThreshold: 128,
        fallbackRgb: [232, 168, 110],
        featherU0: 0.02,
        featherU1: 0.185,
        featherEndRatio: 0.215,
      });
      // Distal bare wrist: strip flat right-edge cut border cleanly under spiked wrist cuff
      inpaintDistalCap(data, w, h, topY, botY, 0.89, 0.945, 0.92, 128, [233, 168, 110], [205, 132, 82]);
      // Trim tiny protruding right-edge wrist outline beyond 0.975*w so nothing peeks past the wrist cuff
      const wristTrimX = Math.floor(w * 0.975);
      const aaStart = wristTrimX - 2;
      outlineCanvas = buildOutlineCanvas(img, w, h, outlineColor);
      const octx = outlineCanvas?.getContext('2d') ?? null;
      const oImgData = octx ? octx.getImageData(0, 0, w, h) : null;
      for (let x = aaStart; x < w; x++) {
        const factor = x >= wristTrimX ? 0 : smoothstep01((wristTrimX - x) / 2.5);
        for (let y = 0; y < h; y++) {
          const idx = (y * w + x) * 4 + 3;
          data[idx] = Math.round(data[idx] * factor);
          if (oImgData) {
            oImgData.data[idx] = Math.round(oImgData.data[idx] * factor);
          }
        }
      }
      if (octx && oImgData) {
        octx.putImageData(oImgData, 0, 0);
      }
    } else if (mode === 'lorenaThigh') {
      // Dark charcoal leggings: threshold 26 strips #240822 border while preserving matte charcoal shading
      inpaintDistalCap(data, w, h, topY, botY, 0.85, 0.895, 0.87, 26, [54, 56, 62], [38, 40, 46]);
      stripAndFeatherProximalCap(data, w, h, topY, botY, {
        borderMaxRatio: 0.125,
        stripFullRatio: 0.085,
        capTipRatio: 0.075,
        lumThreshold: 26,
        fallbackRgb: [46, 48, 54],
        featherU0: 0.015,
        featherU1: 0.11,
        featherEndRatio: 0.135,
      });
    } else if (mode === 'lorenaShin') {
      // Harmonize greenish-slate shin tone ([36,42,44]) to match thigh neutral charcoal ([45,46,52])
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 24) {
          const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          if (lum >= 24) {
            data[i] = Math.min(255, Math.round(data[i] * 1.15 + 3));
            data[i + 1] = Math.min(255, Math.round(data[i + 1] * 1.05 + 1));
            data[i + 2] = Math.min(255, Math.round(data[i + 2] * 1.12 + 3));
          }
        }
      }
      // Proximal knee cap in charcoal leggings: strip dark border and feather over thigh knee
      stripAndFeatherProximalCap(data, w, h, topY, botY, {
        borderMaxRatio: 0.22,
        stripFullRatio: 0.15,
        capTipRatio: 0.11,
        lumThreshold: 26,
        fallbackRgb: [45, 46, 52],
        featherU0: 0.02,
        featherU1: 0.175,
        featherEndRatio: 0.215,
      });
      // Clean distal ankle border before tucking inside white high-top sneaker collar
      inpaintDistalCap(data, w, h, topY, botY, 0.91, 0.945, 0.92, 26, [45, 46, 52], [35, 36, 42]);
    }

    ctx.putImageData(imgData, 0, 0);
    return {
      fillCanvas: canvas,
      outlineCanvas: outlineCanvas ?? buildOutlineCanvas(img, w, h, outlineColor),
    };
  } catch {
    return null;
  }
}

function buildSeamBlendedBoxPartCanvases(
  img: PartImage,
  mode: NonNullable<PartPlacementSpec['seamBlend']>,
  outlineColor: string,
  referenceHeight = img.height
): { fillCanvas: HTMLCanvasElement; outlineCanvas: HTMLCanvasElement | null } | null {
  if (typeof document === 'undefined') return null;
  try {
    const w = img.width;
    const h = img.height;
    if (w === 0 || h === 0) return null;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const { leftX, rightX } = findRowBounds(data, w, h);
    const lumAt = (idx: number) => 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];

    const outlineCanvas = buildOutlineCanvas(img, w, h, outlineColor);
    const octx = outlineCanvas?.getContext('2d') ?? null;
    const oImgData = octx ? octx.getImageData(0, 0, w, h) : null;

    if (mode === 'soyTorso') {
      // 1. Strip dark neck-top cut border (y <= 15) and apply subtle 3px top feather so head tilts never show a cut line
      const neckCleanMaxY = Math.min(16, Math.floor(referenceHeight * 0.075));
      for (let y = 0; y <= neckCleanMaxY; y++) {
        const lx = leftX[y];
        const rx = rightX[y];
        if (rx < lx) continue;
        if (y < 8) {
          for (let x = lx; x <= rx; x++) {
            data[(y * w + x) * 4 + 3] = 0;
            if (oImgData) oImgData.data[(y * w + x) * 4 + 3] = 0;
          }
          continue;
        }
        const featherY = smoothstep01((y - 7.5) / 3.5);
        for (let x = lx; x <= rx; x++) {
          const i = (y * w + x) * 4;
          const a = data[i + 3];
          if (a === 0) continue;
          const lum = lumAt(i);
          if (lum < 145 || a < 245) {
            let sr = 216;
            let sg = 137;
            let sb = 72;
            const probeX = Math.max(lx + 4, Math.min(rx - 4, x));
            for (let py = 12; py <= 20; py++) {
              const pi = (py * w + probeX) * 4;
              if (data[pi + 3] > 220 && lumAt(pi) >= 145) {
                sr = data[pi];
                sg = data[pi + 1];
                sb = data[pi + 2];
                break;
              }
            }
            data[i] = sr;
            data[i + 1] = sg;
            data[i + 2] = sb;
          }
          data[i + 3] = Math.round(a * featherY);
          if (oImgData && y < 11) {
            oImgData.data[i + 3] = 0;
          }
        }
      }

      // 2. Clean left/right armhole cut borders (0.165h..0.46h) to clean shirt tone & feather far shoulder socket
      const armMinY = Math.floor(referenceHeight * 0.165);
      const armMaxY = Math.min(h - 1, Math.floor(referenceHeight * 0.46));
      const farSocketMinY = Math.floor(referenceHeight * 0.185);
      const farSocketMaxY = Math.floor(referenceHeight * 0.39);

      for (let y = armMinY; y <= armMaxY; y++) {
        const lx = leftX[y];
        const rx = rightX[y];
        if (rx - lx < 20) continue;

        // Near (left) armhole: replace dark 4px cut border with opaque white shirt tone and soften dark armpit shadow
        let lR = 236;
        let lG = 244;
        let lB = 247;
        for (let px = lx + 5; px <= Math.min(rx, lx + 12); px++) {
          const pi = (y * w + px) * 4;
          if (data[pi + 3] > 220 && lumAt(pi) >= 185) {
            lR = data[pi];
            lG = data[pi + 1];
            lB = data[pi + 2];
            break;
          }
        }
        for (let x = lx; x <= Math.min(rx, lx + 14); x++) {
          const i = (y * w + x) * 4;
          if (data[i + 3] === 0) continue;
          const lum = lumAt(i);
          if (x <= lx + 4 && lum < 185) {
            data[i] = lR;
            data[i + 1] = lG;
            data[i + 2] = lB;
          } else if (lum >= 120 && lum < 200) {
            data[i] = Math.min(255, Math.round(data[i] + (216 - lum) * 0.55));
            data[i + 1] = Math.min(255, Math.round(data[i + 1] + (226 - lum) * 0.55));
            data[i + 2] = Math.min(255, Math.round(data[i + 2] + (234 - lum) * 0.55));
          }
        }

        // Far (right) armhole: replace dark 4px cut border with shirt tone & feather over backArm sleeve
        let rR = 236;
        let rG = 244;
        let rB = 247;
        for (let px = rx - 5; px >= Math.max(lx, rx - 12); px--) {
          const pi = (y * w + px) * 4;
          if (data[pi + 3] > 220 && lumAt(pi) >= 185) {
            rR = data[pi];
            rG = data[pi + 1];
            rB = data[pi + 2];
            break;
          }
        }
        for (let x = Math.max(lx, rx - 5); x <= rx; x++) {
          const i = (y * w + x) * 4;
          const a = data[i + 3];
          if (a === 0) continue;
          if (lumAt(i) < 185) {
            data[i] = rR;
            data[i + 1] = rG;
            data[i + 2] = rB;
          }
          if (y >= farSocketMinY && y <= farSocketMaxY) {
            const distIn = rx - x;
            const t = smoothstep01(distIn / 3.8);
            data[i + 3] = Math.round(a * t);
            if (oImgData && distIn <= 3) {
              oImgData.data[i + 3] = 0;
            }
          }
        }
      }
    } else if (mode === 'soyHandWrist') {
      // Clean dark vertical left-edge wrist cut (y=0.45h..0.93h, leftX <= 0.155w) and feather onto forearm
      const minY = Math.floor(h * 0.45);
      const maxY = Math.floor(h * 0.93);
      const maxWristLeftX = Math.floor(w * 0.155);
      const cleanSpan = Math.max(5, Math.round(w * 0.038));
      const featherSpan = Math.max(8, Math.round(w * 0.062));
      const outTrimSpan = Math.max(3, Math.round(w * 0.025));

      for (let y = minY; y <= maxY; y++) {
        const lx = leftX[y];
        const rx = rightX[y];
        if (rx < lx || lx > maxWristLeftX) continue;

        let sR = 226;
        let sG = 150;
        let sB = 84;
        for (let px = lx + cleanSpan + 1; px <= Math.min(rx, lx + cleanSpan + 12); px++) {
          const pi = (y * w + px) * 4;
          if (data[pi + 3] > 220 && lumAt(pi) >= 135) {
            sR = data[pi];
            sG = data[pi + 1];
            sB = data[pi + 2];
            break;
          }
        }

        const cleanEnd = Math.min(rx, lx + cleanSpan);
        const featherEnd = Math.min(rx, lx + featherSpan);
        for (let x = lx; x <= featherEnd; x++) {
          const i = (y * w + x) * 4;
          const a = data[i + 3];
          if (a === 0) continue;
          if (x <= cleanEnd && (lumAt(i) < 135 || a < 245)) {
            data[i] = sR;
            data[i + 1] = sG;
            data[i + 2] = sB;
          }
          const t = smoothstep01((x - lx) / featherSpan);
          data[i + 3] = Math.round(a * t);
          if (oImgData && x <= lx + outTrimSpan) {
            oImgData.data[i + 3] = 0;
          }
        }
      }
    } else if (mode === 'lorenaTorso') {
      // Softly feather the far-right shoulder socket edge (0.11h..0.24h) so backArm merges naturally behind the bodice
      const farMinY = Math.floor(h * 0.11);
      const farMaxY = Math.floor(h * 0.24);
      for (let y = farMinY; y <= farMaxY; y++) {
        const lx = leftX[y];
        const rx = rightX[y];
        if (rx - lx < 20) continue;
        for (let x = Math.max(lx, rx - 3); x <= rx; x++) {
          const i = (y * w + x) * 4;
          const a = data[i + 3];
          if (a === 0) continue;
          const distIn = rx - x;
          const t = smoothstep01(distIn / 2.8);
          data[i + 3] = Math.round(a * t);
          if (oImgData && distIn <= 2) {
            oImgData.data[i + 3] = 0;
          }
        }
      }
    } else if (mode === 'lorenaOpenHandWrist' || mode === 'lorenaFistWrist') {
      // Strip dark left-edge wrist cut border so hand seats seamlessly under spiked wrist cuff
      const isFist = mode === 'lorenaFistWrist';
      const minY = Math.floor(h * (isFist ? 0.45 : 0.18));
      const maxY = Math.floor(h * (isFist ? 0.92 : 0.75));
      const maxWristLeftX = Math.floor(w * (isFist ? 0.27 : 0.18));

      for (let y = minY; y <= maxY; y++) {
        const lx = leftX[y];
        const rx = rightX[y];
        if (rx < lx || lx > maxWristLeftX) continue;

        let sR = 232;
        let sG = 165;
        let sB = 108;
        for (let px = lx + 6; px <= Math.min(rx, lx + 15); px++) {
          const pi = (y * w + px) * 4;
          if (data[pi + 3] > 220 && lumAt(pi) >= 132) {
            sR = data[pi];
            sG = data[pi + 1];
            sB = data[pi + 2];
            break;
          }
        }

        const cleanEnd = Math.min(rx, lx + 6);
        const featherEnd = Math.min(rx, lx + 9);
        for (let x = lx; x <= featherEnd; x++) {
          const i = (y * w + x) * 4;
          const a = data[i + 3];
          if (a === 0) continue;
          if (x <= cleanEnd && (lumAt(i) < 132 || a < 245)) {
            data[i] = sR;
            data[i + 1] = sG;
            data[i + 2] = sB;
          }
          const t = smoothstep01((x - lx) / 8.5);
          data[i + 3] = Math.round(a * t);
          if (oImgData && x <= lx + 4) {
            oImgData.data[i + 3] = 0;
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    if (octx && oImgData) {
      octx.putImageData(oImgData, 0, 0);
    }
    return { fillCanvas: canvas, outlineCanvas };
  } catch {
    return null;
  }
}

function drawDilatedOutline(
  ctx: CanvasRenderingContext2D,
  outlineCanvas: HTMLCanvasElement,
  dx: number,
  dy: number,
  w: number,
  h: number,
  pad: number
): void {
  const r = Math.max(1.1, pad * 0.52);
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
    ctx.drawImage(outlineCanvas, dx + ox, dy + oy, w, h);
  }
}

class BodyPartRegistry {
  private bank: Partial<Record<CharacterId, LoadedCharacterParts>> = {};
  private initPromise: Promise<void> | null = null;

  public async ensureInitialized(): Promise<void> {
    if (typeof Image === 'undefined' || typeof document === 'undefined') {
      return;
    }
    if (this.initPromise) return this.initPromise;

    const loads: Array<Promise<void>> = [];

    for (const charId of CHARACTER_ORDER) {
      const charSpec = BODY_PART_SPECS[charId];
      if (!charSpec) continue;

      const loaded: LoadedCharacterParts = {
        spec: charSpec,
        boxes: {},
        limbs: {},
      };
      this.bank[charId] = loaded;

      for (const slot of BOX_PART_SLOTS) {
        const partSpec = charSpec[slot];
        if (!partSpec) continue;

        loads.push(
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              const crop = atlasPart(img, partSpec.region);
              const source = partSpec.fadeBottom != null ? fadeBottomCanvas(crop, partSpec.fadeBottom) : crop;
              const w = source.width;
              const h = source.height;
              const blended = partSpec.seamBlend
                ? buildSeamBlendedBoxPartCanvases(source, partSpec.seamBlend, charSpec.outlineColor, partSpec.seamReferenceHeight)
                : null;
              const outlineCanvas = blended?.outlineCanvas ?? buildOutlineCanvas(source, w, h, charSpec.outlineColor);
              loaded.boxes[slot] = {
                image: source,
                fillCanvas: blended?.fillCanvas ?? null,
                outlineCanvas,
                spec: partSpec,
              };
              resolve();
            };
            img.onerror = () => {
              // Keep vector fallback active if any modular part fails to load
              resolve();
            };
            img.src = partSpec.url;
          })
        );
      }

      for (const slot of LIMB_SLOTS) {
        const limbSpec = charSpec[slot];
        if (!limbSpec) continue;

        loads.push(
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              const source = atlasPart(img, limbSpec.region);
              const w = source.width;
              const h = source.height;
              const blended = limbSpec.seamBlend
                ? buildSeamBlendedLimbCanvases(source, limbSpec.seamBlend, charSpec.outlineColor)
                : null;
              const fillCanvas = blended?.fillCanvas ?? (limbSpec.overlap ? buildOverlapCanvas(source, limbSpec.overlap) : null);
              const outlineCanvas = blended?.outlineCanvas ?? buildOutlineCanvas(source, w, h, charSpec.outlineColor);
              const shadowCanvas = buildShadowCanvas(fillCanvas ?? source, w, h);
              let alternateFarFill: HTMLCanvasElement | null = null;
              if (charId === 'soy' && slot === 'upperArm') {
                alternateFarFill = buildShadowCanvas(fillCanvas ?? source, w, h, true);
              } else if (charId === 'soy' && slot === 'shin') {
                const knee = buildSeamBlendedLimbCanvases(source, 'shinProximal', charSpec.outlineColor);
                if (knee) alternateFarFill = buildShadowCanvas(knee.fillCanvas, w, h);
              }
              loaded.limbs[slot] = {
                alternateFarFill,
                image: source,
                fillCanvas,
                shadowCanvas,
                outlineCanvas,
                spec: limbSpec,
              };
              resolve();
            };
            img.onerror = () => {
              resolve();
            };
            img.src = limbSpec.url;
          })
        );
      }
    }

    this.initPromise = Promise.all(loads).then(() => undefined);
    return this.initPromise;
  }

  public hasBodyParts(charId: CharacterId): boolean {
    const entry = this.bank[charId];
    return !!entry && (Object.keys(entry.boxes).length > 0 || Object.keys(entry.limbs).length > 0);
  }

  public hasTorso(charId: CharacterId): boolean {
    return !!this.bank[charId]?.boxes.torso;
  }

  public hasPelvis(charId: CharacterId): boolean {
    return !!this.bank[charId]?.boxes.pelvis;
  }

  private getHandSlot(charId: CharacterId, open: boolean, isNearSide: boolean): BoxPartSlot {
    if (!isNearSide) {
      const farSlot: BoxPartSlot = open ? 'openHandFar' : 'fistFar';
      if (this.bank[charId]?.boxes[farSlot]) {
        return farSlot;
      }
    }
    return open ? 'openHand' : 'fist';
  }

  public hasDedicatedFarHand(charId: CharacterId, open: boolean): boolean {
    const farSlot: BoxPartSlot = open ? 'openHandFar' : 'fistFar';
    return !!this.bank[charId]?.boxes[farSlot];
  }

  public hasHand(charId: CharacterId, open: boolean, isNearSide = true): boolean {
    const slot = this.getHandSlot(charId, open, isNearSide);
    return !!this.bank[charId]?.boxes[slot];
  }

  public hasHandSeamBlend(charId: CharacterId, open: boolean, isNearSide: boolean): boolean {
    const slot = this.getHandSlot(charId, open, isNearSide);
    return !!this.bank[charId]?.boxes[slot]?.spec.seamBlend;
  }

  public hasShoe(charId: CharacterId, isNearSide: boolean): boolean {
    const slot: BoxPartSlot = isNearSide ? 'shoeNear' : 'shoeFar';
    return !!this.bank[charId]?.boxes[slot];
  }

  public hasLimb(charId: CharacterId, slot: LimbSlot): boolean {
    return !!this.bank[charId]?.limbs[slot];
  }

  public hasSeamBlend(charId: CharacterId, slot: LimbSlot): boolean {
    const spec = this.bank[charId]?.limbs[slot]?.spec;
    return !!(spec?.seamBlend || spec?.overlap);
  }

  public hasBoxSeamBlend(charId: CharacterId, slot: BoxPartSlot): boolean {
    return !!this.bank[charId]?.boxes[slot]?.spec.seamBlend;
  }

  public hasShinUnderShoe(charId: CharacterId): boolean {
    return !!this.bank[charId]?.spec.shinUnderShoe;
  }

  public getShoeCollarTarget(
    charId: CharacterId,
    ankle: { x: number; y: number },
    isNearSide: boolean,
    footTilt = 0,
    shoeScaleX = 1
  ): { x: number; y: number } | null {
    const part = this.bank[charId]?.boxes[isNearSide ? 'shoeNear' : 'shoeFar'];
    if (!part || part.spec.collarDx == null || part.spec.collarDy == null) return null;
    const collarDx = part.spec.collarDx * shoeScaleX;
    const collarDy = part.spec.collarDy;
    if (footTilt === 0) {
      return { x: ankle.x + collarDx, y: ankle.y + collarDy };
    }
    const c = Math.cos(footTilt);
    const s = Math.sin(footTilt);
    return {
      x: ankle.x + collarDx * c - collarDy * s,
      y: ankle.y + collarDx * s + collarDy * c,
    };
  }

  private drawPart(
    ctx: CanvasRenderingContext2D,
    part: LoadedBoxPart,
    isOutlinePass: boolean,
    pad: number,
    scaleY = 1
  ): boolean {
    const { dx, dy, w, h, angleOffset } = part.spec;
    const drawY = dy * scaleY;
    const drawH = h * scaleY;

    if (angleOffset) {
      ctx.save();
      ctx.rotate(angleOffset);
    }

    if (isOutlinePass) {
      if (!part.outlineCanvas) {
        if (angleOffset) ctx.restore();
        return false;
      }
      drawDilatedOutline(ctx, part.outlineCanvas, dx, drawY, w, drawH, pad);
      if (angleOffset) ctx.restore();
      return true;
    }

    ctx.drawImage(part.fillCanvas ?? part.image, dx, drawY, w, drawH);
    if (angleOffset) ctx.restore();
    return true;
  }

  public drawRasterTorso(
    ctx: CanvasRenderingContext2D,
    charId: CharacterId,
    len: number,
    isOutlinePass: boolean,
    pad: number
  ): boolean {
    const entry = this.bank[charId];
    const part = entry?.boxes.torso;
    if (!entry || !part) return false;
    const refLen = entry.spec.torsoRefLen ?? len;
    const scaleY = refLen > 0 ? len / refLen : 1;
    return this.drawPart(ctx, part, isOutlinePass, pad, scaleY);
  }

  public drawRasterPelvis(
    ctx: CanvasRenderingContext2D,
    charId: CharacterId,
    isOutlinePass: boolean,
    pad: number
  ): boolean {
    const part = this.bank[charId]?.boxes.pelvis;
    return part ? this.drawPart(ctx, part, isOutlinePass, pad) : false;
  }

  public drawRasterHand(
    ctx: CanvasRenderingContext2D,
    charId: CharacterId,
    open: boolean,
    isOutlinePass: boolean,
    pad: number,
    mirrorY = false,
    isNearSide = true
  ): boolean {
    const slot = this.getHandSlot(charId, open, isNearSide);
    const part = this.bank[charId]?.boxes[slot];
    if (!part) return false;
    if (!mirrorY) {
      return this.drawPart(ctx, part, isOutlinePass, pad, 1);
    }
    ctx.save();
    ctx.scale(1, -1);
    const ok = this.drawPart(ctx, part, isOutlinePass, pad, 1);
    ctx.restore();
    return ok;
  }

  public drawRasterShoe(
    ctx: CanvasRenderingContext2D,
    charId: CharacterId,
    isNearSide: boolean,
    isOutlinePass: boolean,
    pad: number
  ): boolean {
    const part = this.bank[charId]?.boxes[isNearSide ? 'shoeNear' : 'shoeFar'];
    if (!part) return false;
    return this.drawPart(ctx, part, isOutlinePass, pad, 1);
  }

  public drawRasterLimb(
    ctx: CanvasRenderingContext2D,
    charId: CharacterId,
    slot: LimbSlot,
    a: { x: number; y: number },
    b: { x: number; y: number },
    isOutlinePass: boolean,
    pad: number,
    isNearSide: boolean,
    useAlternateFarFill = false
  ): boolean {
    const limbs = this.bank[charId]?.limbs;
    const part = slot === 'thigh' && !isNearSide ? limbs?.thighFar ?? limbs?.thigh : limbs?.[slot];
    if (!part) return false;

    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) return false;

    const ang = Math.atan2(dy, dx);
    const {
      startInsetRatio,
      endInsetRatio,
      startCenterYRatio = 0.5,
      endCenterYRatio = 0.5,
      thickness,
      flipTopForLight = true,
    } = part.spec;
    const spanRatio = Math.max(0.15, endInsetRatio - startInsetRatio);
    const drawH = thickness;
    const dySpan = (endCenterYRatio - startCenterYRatio) * drawH;
    const dxSpan = len > Math.abs(dySpan) + 1 ? Math.sqrt(len * len - dySpan * dySpan) : len;
    const drawW = dxSpan / spanRatio;
    const drawX = -drawW * startInsetRatio;
    const drawY = -drawH * startCenterYRatio;
    const intrinsicAng = Math.atan2(dySpan, dxSpan);

    // Key light enters from upper-right; keep top edge of PNG facing upper/front side
    const topDot = (dy * 0.45 + dx * 0.89) / len;
    const flipY = flipTopForLight && topDot < -0.22;

    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(flipY ? ang + intrinsicAng : ang - intrinsicAng);
    if (flipY) {
      ctx.scale(1, -1);
    }

    if (isOutlinePass) {
      if (!part.outlineCanvas) {
        ctx.restore();
        return false;
      }
      drawDilatedOutline(ctx, part.outlineCanvas, drawX, drawY, drawW, drawH, pad);
      ctx.restore();
      return true;
    }

    const farFill = useAlternateFarFill ? part.alternateFarFill ?? part.shadowCanvas : part.shadowCanvas;
    const src = (!isNearSide && farFill) || part.fillCanvas || part.image;
    ctx.drawImage(src, drawX, drawY, drawW, drawH);
    ctx.restore();
    return true;
  }
}

export const bodyPartRegistry = new BodyPartRegistry();
