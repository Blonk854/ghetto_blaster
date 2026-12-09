import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SRC_012 = 'src/assets/images/dylan_walk_fixed_1796810018167.jpg';
const SRC_34 = 'src/assets/images/dylan_walk_45_1796810053069.jpg';
const IDLE_PNG = 'public/assets/animations/dylan/idle.png';
const OUT_DIR = 'public/assets/animations/dylan';
const OUT_PNG = path.join(OUT_DIR, 'walking.png');

const CELL_W = 384;
const CELL_H = 400;
const SOLE_Y = 374;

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
        if (maxC - minC <= 28 && minC >= 70) {
          const t = Math.max(0, Math.min(1, (250 - maxC) / (250 - 34)));
          updates.push([p, 34, 12, 24, Math.round(t * 255)]);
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
  const bh = maxY - minY + 1;
  // Measure head-and-torso horizontal center in top 46% of figure height (head + chest)
  const upperBottom = minY + Math.round(bh * 0.46);
  let upMinX = w, upMaxX = -1;
  // Also measure crown width specifically (top 18% of figure height) for ultra-clean scale matching
  const crownBottom = minY + Math.round(bh * 0.18);
  let crownMinX = w, crownMaxX = -1;
  for (let y = minY; y <= upperBottom; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (rgba[(y * w + x) * 4 + 3] > 48) {
        if (x < upMinX) upMinX = x;
        if (x > upMaxX) upMaxX = x;
        if (y <= crownBottom) {
          if (x < crownMinX) crownMinX = x;
          if (x > crownMaxX) crownMaxX = x;
        }
      }
    }
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    bw: maxX - minX + 1,
    bh,
    upperCenterX: (upMinX + upMaxX) / 2,
    upperWidth: upMaxX - upMinX + 1,
    crownWidth: crownMaxX - crownMinX + 1,
  };
}

// Measure reference Dylan Idle Pose 0 (cell 0 of public/assets/animations/dylan/idle.png)
const idleRaw = execFileSync('convert', [
  IDLE_PNG,
  '-crop', `${CELL_W}x${CELL_H}+0+0`,
  '+repage',
  '-depth', '8',
  'rgba:-',
], { maxBuffer: 16 * 1024 * 1024 });
const idleBounds = measureOpaqueBounds(new Uint8Array(idleRaw), CELL_W, CELL_H);
console.log(
  `Idle Pose 0 ref: bh=${idleBounds.bh} upperWidth=${idleBounds.upperWidth} crownWidth=${idleBounds.crownWidth} upperCenterX=${idleBounds.upperCenterX.toFixed(1)}`
);

const POSES = [
  { src: SRC_012, x: 8, y: 50, w: 324, h: 680 },
  { src: SRC_012, x: 332, y: 50, w: 250, h: 680 },
  { src: SRC_012, x: 582, y: 50, w: 252, h: 680 },
  { src: SRC_34, x: 20, y: 10, w: 560, h: 876 },
  { src: SRC_34, x: 600, y: 10, w: 580, h: 876 },
];

// First pass: clean alpha and measure raw upperWidth of each pose
const rawMeasurements = [];
for (let i = 0; i < POSES.length; i++) {
  const { src, x, y, w, h } = POSES[i];
  const rawBuf = execFileSync('convert', [
    src,
    '-crop', `${w}x${h}+${x}+${y}`,
    '+repage',
    '-depth', '8',
    'rgba:-',
  ], { maxBuffer: 32 * 1024 * 1024 });
  const rgba = new Uint8Array(rawBuf);
  removeWhiteBgAndDefringe(rgba, w, h);

  const cleanPng = `output/dylan_walk_pose_${i}_clean.png`;
  execFileSync('convert', [
    '-size', `${w}x${h}`,
    '-depth', '8',
    'rgba:-',
    cleanPng,
  ], { input: Buffer.from(rgba) });

  const b = measureOpaqueBounds(rgba, w, h);
  rawMeasurements.push({ i, w, h, cleanPng, b });
  console.log(`Raw Pose ${i}: bh=${b.bh} upperWidth=${b.upperWidth} crownWidth=${b.crownWidth}`);
}

// Match upright stature cleanly to Dylan Idle (Idle Pose 0=340px, Pose 2=362px -> Walk Pose 0 ~349px, Pose 2 ~356px)
const scale012 = 349 / rawMeasurements[0].b.bh;
const avgBh34 = (rawMeasurements[3].b.bh + rawMeasurements[4].b.bh) / 2;
const scale34 = 350 / avgBh34;
console.log(`Computed matched scales: 0..2=${scale012.toFixed(4)}, 3..4=${scale34.toFixed(4)}`);

// Slight vertical stride cadence matching Guile's walk (Pose 1 tucked 2px higher)
const TARGET_SOLE_Y = [SOLE_Y, SOLE_Y - 2, SOLE_Y, SOLE_Y, SOLE_Y];
const ANCHOR_UPPER_X = Math.round(idleBounds.upperCenterX);

const cellPngs = [];
for (let i = 0; i < rawMeasurements.length; i++) {
  const { w, h, cleanPng } = rawMeasurements[i];
  const scale = i <= 2 ? scale012 : scale34;
  const scaledW = Math.round(w * scale);
  const scaledH = Math.round(h * scale);

  const scaledRaw = execFileSync('convert', [
    cleanPng,
    '-filter', 'Lanczos',
    '-resize', `${scaledW}x${scaledH}!`,
    '-depth', '8',
    'rgba:-',
  ], { maxBuffer: 32 * 1024 * 1024 });

  const b = measureOpaqueBounds(new Uint8Array(scaledRaw), scaledW, scaledH);
  const dx = Math.round(ANCHOR_UPPER_X - b.upperCenterX);
  const dy = TARGET_SOLE_Y[i] - b.maxY;

  const cellPng = `output/dylan_walk_cell_${i}.png`;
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

  const finalRaw = execFileSync('convert', [cellPng, '-depth', '8', 'rgba:-'], {
    maxBuffer: 16 * 1024 * 1024,
  });
  const fb = measureOpaqueBounds(new Uint8Array(finalRaw), CELL_W, CELL_H);
  console.log(
    `Cell ${i}: x=${fb.minX}..${fb.maxX} y=${fb.minY}..${fb.maxY} (${fb.bw}x${fb.bh}) upperCenterX=${fb.upperCenterX.toFixed(1)}`
  );
}

// Pack 8 frames [0, 1, 2, 3, 4, 3, 2, 1] into 3072x400 (8-bit RGBA)
const order = [0, 1, 2, 3, 4, 3, 2, 1];
execFileSync('convert', [
  ...order.map((idx) => cellPngs[idx]),
  '+append',
  '-depth', '8',
  'PNG32:' + OUT_PNG,
]);

execFileSync('convert', [
  '-size', `${CELL_W * 8}x${CELL_H}`,
  'xc:#1E293B',
  OUT_PNG,
  '-composite',
  'output/dylan-walking-dark-check.png',
]);

console.log(`Wrote ${OUT_PNG}`);
