import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SRC = 'src/assets/images/dylan_idle_guile_1796808278404.jpg';
const OUT_DIR = 'public/assets/animations/dylan';
const OUT_PNG = path.join(OUT_DIR, 'idle.png');
const OUT_JSON = path.join(OUT_DIR, 'idle.generation.json');

const CELL_W = 384;
const CELL_H = 400;
const SOLE_Y = 374;
const PIVOT_X = 192;
const SCALE = 0.635;

// Generous padded crop windows around each of the 3 figures in 1376x768
const CROPS = [
  { x: 60, y: 60, w: 398, h: 660 },
  { x: 480, y: 60, w: 400, h: 660 },
  { x: 900, y: 60, w: 416, h: 660 },
];

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync('output', { recursive: true });

function removeWhiteBgAndDefringe(rgba, w, h) {
  const idx = (x, y) => (y * w + x) * 4;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBgWhite = (p) => {
    const r = rgba[p];
    const g = rgba[p + 1];
    const b = rgba[p + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    return minC >= 232 && maxC - minC <= 22;
  };

  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const pos = y * w + x;
    if (visited[pos]) return;
    if (!isBgWhite(pos * 4)) return;
    visited[pos] = 1;
    queue[tail++] = pos;
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    const p = pos * 4;
    rgba[p] = 0;
    rgba[p + 1] = 0;
    rgba[p + 2] = 0;
    rgba[p + 3] = 0;
    const x = pos % w;
    const y = (pos / w) | 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  // Softly un-premultiply the 1-2px anti-aliased fringe outside the dark plum ink outline (#220C18)
  const isTransparent = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return true;
    return rgba[(y * w + x) * 4 + 3] === 0;
  };

  for (let pass = 0; pass < 2; pass++) {
    const updates = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = idx(x, y);
        if (rgba[p + 3] === 0) continue;
        const neighborsTransparent =
          isTransparent(x - 1, y) ||
          isTransparent(x + 1, y) ||
          isTransparent(x, y - 1) ||
          isTransparent(x, y + 1);
        if (!neighborsTransparent) continue;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        // Bright desaturated fringe pixel blended toward white from the dark plum outline
        if (maxC - minC <= 28 && minC >= 70) {
          const t = Math.max(0, Math.min(1, (250 - maxC) / (250 - 34)));
          const alpha = Math.round(t * 255);
          updates.push([p, 34, 12, 24, alpha]);
        }
      }
    }
    for (const [p, r, g, b, a] of updates) {
      rgba[p] = r;
      rgba[p + 1] = g;
      rgba[p + 2] = b;
      rgba[p + 3] = a;
    }
  }
}

function measureOpaqueBounds(rgba, w, h) {
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  // Measure foot horizontal span in bottom 12% of sprite height
  const bandTop = Math.max(minY, maxY - Math.round((maxY - minY) * 0.12));
  let footMinX = w, footMaxX = -1;
  for (let y = bandTop; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (rgba[(y * w + x) * 4 + 3] > 64) {
        if (x < footMinX) footMinX = x;
        if (x > footMaxX) footMaxX = x;
      }
    }
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    bw: maxX - minX + 1,
    bh: maxY - minY + 1,
    footMinX,
    footMaxX,
    footCenterX: (footMinX + footMaxX) / 2,
  };
}

const cellPngs = [];

for (let i = 0; i < CROPS.length; i++) {
  const { x, y, w, h } = CROPS[i];
  const rawBuf = execFileSync('convert', [
    SRC,
    '-crop', `${w}x${h}+${x}+${y}`,
    '+repage',
    '-depth', '8',
    'rgba:-',
  ], { maxBuffer: 32 * 1024 * 1024 });

  const rgba = new Uint8Array(rawBuf);
  removeWhiteBgAndDefringe(rgba, w, h);

  const cleanPng = `output/dylan_idle_pose_${i}_clean.png`;
  execFileSync('convert', [
    '-size', `${w}x${h}`,
    '-depth', '8',
    'rgba:-',
    cleanPng,
  ], { input: Buffer.from(rgba) });

  // Scale cleanly using Lanczos in ImageMagick
  const scaledW = Math.round(w * SCALE);
  const scaledH = Math.round(h * SCALE);
  const scaledRaw = execFileSync('convert', [
    cleanPng,
    '-filter', 'Lanczos',
    '-resize', `${scaledW}x${scaledH}!`,
    '-depth', '8',
    'rgba:-',
  ], { maxBuffer: 32 * 1024 * 1024 });

  const bounds = measureOpaqueBounds(new Uint8Array(scaledRaw), scaledW, scaledH);
  const dx = Math.round(PIVOT_X - bounds.footCenterX);
  const dy = SOLE_Y - bounds.maxY;

  const cellPng = `output/dylan_idle_cell_${i}.png`;
  execFileSync('convert', [
    '-size', `${CELL_W}x${CELL_H}`,
    'xc:none',
    '(',
    cleanPng,
    '-filter', 'Lanczos',
    '-resize', `${scaledW}x${scaledH}!`,
    ')',
    '-geometry', `${dx >= 0 ? '+' : ''}${dx}${dy >= 0 ? '+' : ''}${dy}`,
    '-composite',
    cellPng,
  ]);
  cellPngs.push(cellPng);

  // Measure final cell bounds
  const finalRaw = execFileSync('convert', [cellPng, '-depth', '8', 'rgba:-'], {
    maxBuffer: 16 * 1024 * 1024,
  });
  const fb = measureOpaqueBounds(new Uint8Array(finalRaw), CELL_W, CELL_H);
  console.log(`Pose ${i}: scaled=${bounds.bw}x${bounds.bh} dx=${dx} dy=${dy} -> cell bounds x=${fb.minX}..${fb.maxX} y=${fb.minY}..${fb.maxY} (${fb.bw}x${fb.bh}) footCenter=${fb.footCenterX.toFixed(1)}`);
}

// Pack 4 frames [0, 1, 2, 1] into 1536x400 (8-bit RGBA)
execFileSync('convert', [
  cellPngs[0],
  cellPngs[1],
  cellPngs[2],
  cellPngs[1],
  '+append',
  '-depth', '8',
  'PNG32:' + OUT_PNG,
]);

// Also render a dark-background preview to inspect for white halos or internal holes
execFileSync('convert', [
  '-size', `${CELL_W * 4}x${CELL_H}`,
  'xc:#1E293B',
  OUT_PNG,
  '-composite',
  'output/dylan-idle-dark-check.png',
]);

console.log(`Wrote ${OUT_PNG}`);
