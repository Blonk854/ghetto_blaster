import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SRC_AIR = 'src/assets/images/dylan_jump_4poses_1796840452012.jpg';
const SRC_SQUAT = 'src/assets/images/dylan_jump_squat_half_1796840604433.jpg';
const IDLE_PNG = 'public/assets/animations/dylan/idle.png';
const WALK_PNG = 'public/assets/animations/dylan/walking.png';
const OUT_DIR = 'public/assets/animations/dylan';
const OUT_JUMP_PNG = path.join(OUT_DIR, 'jump.png');
const OUT_LAND_PNG = path.join(OUT_DIR, 'jump-land.png');

const CELL_W = 384;
const LAND_H = 400;
const LAND_SOLE_Y = 374;
const JUMP_H = 432; // matches standingKickCell (frameHeight=216, footPivotY=200 at 1x -> 400 at 2x)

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
  const upperBottom = Math.min(maxY, minY + 155);
  let upMinX = w, upMaxX = -1;
  for (let y = minY; y <= upperBottom; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (rgba[(y * w + x) * 4 + 3] > 48) {
        if (x < upMinX) upMinX = x;
        if (x > upMaxX) upMaxX = x;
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
    upperCenterX: (upMinX + upMaxX) / 2,
  };
}

const POSES = [
  { name: 'squat', src: SRC_SQUAT, x: 50, y: 210, w: 480, h: 660, cellH: LAND_H, scale: 0.47 },
  { name: 'extended', src: SRC_AIR, x: 360, y: 20, w: 340, h: 710, cellH: JUMP_H, scale: 0.608, targetMinY: 10 },
  { name: 'halfTuck', src: SRC_AIR, x: 730, y: 40, w: 290, h: 650, cellH: JUMP_H, scale: 0.608, targetMinY: 18 },
  { name: 'fullTuck', src: SRC_AIR, x: 1070, y: 60, w: 270, h: 480, cellH: JUMP_H, scale: 0.608, targetMinY: 26 },
];

const ANCHOR_X = 196;
const cellPngs = [];

for (let i = 0; i < POSES.length; i++) {
  const { name, src, x, y, w, h, cellH, scale, targetMinY } = POSES[i];
  const rawBuf = execFileSync('convert', [
    src,
    '-crop', `${w}x${h}+${x}+${y}`,
    '+repage',
    '-depth', '8',
    'rgba:-',
  ], { maxBuffer: 32 * 1024 * 1024 });
  const rgba = new Uint8Array(rawBuf);
  removeWhiteBgAndDefringe(rgba, w, h);

  const cleanPng = `output/dylan_jump_raw_${i}_${name}.png`;
  execFileSync('convert', [
    '-size', `${w}x${h}`,
    '-depth', '8',
    'rgba:-',
    cleanPng,
  ], { input: Buffer.from(rgba) });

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
  const dx = Math.round(ANCHOR_X - b.upperCenterX);
  const dy = name === 'squat' ? (LAND_SOLE_Y - b.maxY) : (targetMinY - b.minY);

  const cellPng = `output/dylan_jump_cell_${i}_${name}.png`;
  execFileSync('convert', [
    '-size', `${CELL_W}x${cellH}`,
    'xc:none',
    '(',
    cleanPng,
    '-filter', 'Lanczos',
    '-resize', `${scaledW}x${scaledH}!`,
    ')',
    '-geometry', `${dx >= 0 ? '+' : ''}${dx}${dy >= 0 ? '+' : ''}${dy}`,
    '-composite',
    '-depth', '8',
    'PNG32:' + cellPng,
  ]);
  cellPngs.push(cellPng);

  const finalRaw = execFileSync('convert', [cellPng, '-depth', '8', 'rgba:-'], {
    maxBuffer: 16 * 1024 * 1024,
  });
  const fb = measureOpaqueBounds(new Uint8Array(finalRaw), CELL_W, cellH);
  console.log(`Cell ${i} (${name}): x=${fb.minX}..${fb.maxX} y=${fb.minY}..${fb.maxY} (${fb.bw}x${fb.bh})`);
}

// Pack jump.png (3 cells: extended, halfTuck, fullTuck -> 1152x432)
execFileSync('convert', [
  cellPngs[1],
  cellPngs[2],
  cellPngs[3],
  '+append',
  '-depth', '8',
  'PNG32:' + OUT_JUMP_PNG,
]);

// Pack jump-land.png (1 cell: squat -> 384x400)
execFileSync('convert', [
  cellPngs[0],
  '-depth', '8',
  'PNG32:' + OUT_LAND_PNG,
]);

// Dark-background scale check aligned at ground pivot (Idle/Walk/Squat y+32 in 432-tall preview)
execFileSync('convert', [
  '(', '-size', `${CELL_W}x${JUMP_H}`, 'xc:#1E293B', '(', IDLE_PNG, '-crop', `${CELL_W}x${LAND_H}+0+0`, '+repage', ')', '-geometry', '+0+32', '-composite', ')',
  '(', '-size', `${CELL_W}x${JUMP_H}`, 'xc:#1E293B', '(', WALK_PNG, '-crop', `${CELL_W}x${LAND_H}+${CELL_W * 2}+0`, '+repage', ')', '-geometry', '+0+32', '-composite', ')',
  '(', '-size', `${CELL_W}x${JUMP_H}`, 'xc:#1E293B', cellPngs[0], '-geometry', '+0+32', '-composite', ')',
  '(', '-size', `${CELL_W}x${JUMP_H}`, 'xc:#1E293B', cellPngs[1], '-composite', ')',
  '(', '-size', `${CELL_W}x${JUMP_H}`, 'xc:#1E293B', cellPngs[2], '-composite', ')',
  '(', '-size', `${CELL_W}x${JUMP_H}`, 'xc:#1E293B', cellPngs[3], '-composite', ')',
  '+append',
  'output/dylan-jump-dark-check.png',
]);

console.log(`Wrote ${OUT_JUMP_PNG}, ${OUT_LAND_PNG}, and output/dylan-jump-dark-check.png`);
