import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const FRAMES = [
  {
    name: 'p0_windup',
    src: 'src/assets/images/dylan_hk_p0_v2_1797250307127.jpg',
    flop: false,
    targetH: 358,
    // Place lead planted foot ahead (~x=268) so body advances slightly like Guile F1, keeping rear toe inside left margin
    pivotMode: 'center',
    offsetX: 28,
  },
  {
    name: 'p1_chamber',
    src: 'src/assets/images/dylan_hk_p1_1797250284365.jpg',
    flop: false,
    targetH: 364,
    pivotMode: 'plantedFoot',
    offsetX: 8,
    extraSeeds: [
      [379, 419],
      [599, 391],
    ],
  },
  {
    name: 'p2_kick',
    src: 'src/assets/images/dylan_hk_p2_1797250286529.jpg',
    flop: false,
    targetH: 408,
    pivotMode: 'plantedFoot',
    offsetX: 6,
  },
  {
    name: 'p3_sweep',
    src: 'src/assets/images/dylan_hk_p3_1797250284768.jpg',
    flop: false,
    targetH: 348,
    pivotMode: 'plantedFoot',
    offsetX: 12,
  },
  {
    name: 'p4_retract',
    src: 'src/assets/images/dylan_hk_p4_1797250286662.jpg',
    flop: true,
    targetH: 354,
    pivotMode: 'plantedFoot',
    offsetX: 10,
  },
  {
    name: 'p5_recover',
    src: 'src/assets/images/dylan_hk_p5_v2_1797250308778.jpg',
    flop: false,
    targetH: 347,
    pivotMode: 'center',
    offsetX: 6,
  },
];

const CELL_W = 448; // 224 logical * 2
const CELL_H = 464; // 232 logical * 2
const PIVOT_X = 192; // 96 logical * 2
const GROUND_Y = 441; // footPivotY=216 -> 432 + 9px sole bottom (matching idle0 bottom=442)

fs.mkdirSync('output/dylan_hk_cells', { recursive: true });

function removeWhiteBgAndDefringe(rgba, w, h, extraSeeds = []) {
  const n = w * h;
  const visited = new Uint8Array(n);
  const bg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;

  const isNearWhite = (idx) => {
    const o = idx * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    return min >= 232 && max - min <= 18;
  };

  const pushSeed = (x, y) => {
    const idx = y * w + x;
    if (!visited[idx] && isNearWhite(idx)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    pushSeed(x, 0);
    pushSeed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushSeed(0, y);
    pushSeed(w - 1, y);
  }
  for (const [sx, sy] of extraSeeds) {
    pushSeed(sx, sy);
  }

  while (head < tail) {
    const idx = queue[head++];
    bg[idx] = 1;
    const x = idx % w;
    const y = (idx / w) | 0;
    if (x > 0) pushSeed(x - 1, y);
    if (x + 1 < w) pushSeed(x + 1, y);
    if (y > 0) pushSeed(x, y - 1);
    if (y + 1 < h) pushSeed(x, y + 1);
  }

  for (let i = 0; i < n; i++) {
    if (bg[i]) {
      rgba[i * 4 + 3] = 0;
    }
  }

  // 2-pass anti-aliased edge defringe toward dark plum ink (#220C18)
  const DARK_R = 0x22;
  const DARK_G = 0x0c;
  const DARK_B = 0x18;

  for (let pass = 0; pass < 2; pass++) {
    const edge = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const o = idx * 4;
        if (rgba[o + 3] === 0) continue;
        const touchesBg =
          rgba[((y - 1) * w + x) * 4 + 3] === 0 ||
          rgba[((y + 1) * w + x) * 4 + 3] === 0 ||
          rgba[(y * w + x - 1) * 4 + 3] === 0 ||
          rgba[(y * w + x + 1) * 4 + 3] === 0;
        if (!touchesBg) continue;
        const r = rgba[o];
        const g = rgba[o + 1];
        const b = rgba[o + 2];
        const min = Math.min(r, g, b);
        const max = Math.max(r, g, b);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        // Soften bright fringe pixels adjacent to transparent background
        if (lum > 140 && max - min < 40) {
          edge.push(idx);
        }
      }
    }
    for (const idx of edge) {
      const o = idx * 4;
      const lum = (0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2]) / 255;
      if (lum > 0.88) {
        rgba[o + 3] = 0;
      } else {
        const blend = Math.min(1, (lum - 0.55) / 0.35);
        rgba[o] = Math.round(rgba[o] * (1 - blend) + DARK_R * blend);
        rgba[o + 1] = Math.round(rgba[o + 1] * (1 - blend) + DARK_G * blend);
        rgba[o + 2] = Math.round(rgba[o + 2] * (1 - blend) + DARK_B * blend);
        rgba[o + 3] = Math.round(rgba[o + 3] * (1 - blend * 0.45));
      }
    }
  }
}

function getBboxAndFoot(rgba, w, h) {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  // Measure bottom-most sole span (within bottom 14px)
  let footMinX = w;
  let footMaxX = -1;
  const bandTop = Math.max(minY, maxY - 14);
  for (let y = bandTop; y <= maxY; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] > 40) {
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
    width: maxX - minX + 1,
    height: maxY - minY + 1,
    centerX: (minX + maxX) * 0.5,
    footCenterX: (footMinX + footMaxX) * 0.5,
  };
}

const cellFiles = [];

for (let i = 0; i < FRAMES.length; i++) {
  const f = FRAMES[i];
  const raw = execFileSync('convert', [f.src, '-depth', '8', 'rgba:-'], {
    maxBuffer: 32 * 1024 * 1024,
  });
  const w = 1024;
  const h = 1024;
  const rgba = new Uint8Array(raw);
  removeWhiteBgAndDefringe(rgba, w, h, f.extraSeeds ?? []);

  const cleanFullPath = `output/dylan_hk_cells/${f.name}_clean_full.png`;
  execFileSync(
    'convert',
    ['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', ...(f.flop ? ['-flop'] : []), cleanFullPath],
    { input: Buffer.from(rgba) }
  );

  // Read back trimmed bounding info after optional flop
  const trimRaw = execFileSync('convert', [cleanFullPath, '-trim', '+repage', '-depth', '8', 'rgba:-'], {
    maxBuffer: 32 * 1024 * 1024,
  });
  const trimMeta = execFileSync(
    'identify',
    ['-format', '%wx%h', `${cleanFullPath}[0]`]
  ).toString().trim();
  const trimInfo = execFileSync('convert', [cleanFullPath, '-format', '%@', 'info:'])
    .toString()
    .trim();
  const [tw, th] = trimInfo.split('+')[0].split('x').map(Number);

  const scale = f.targetH / th;
  const scaledW = Math.round(tw * scale);
  const scaledH = Math.round(th * scale);

  const croppedPath = `output/dylan_hk_cells/${f.name}_scaled.png`;
  execFileSync('convert', [
    cleanFullPath,
    '-trim',
    '+repage',
    '-filter',
    'Lanczos',
    '-resize',
    `${scaledW}x${scaledH}!`,
    croppedPath,
  ]);

  const scaledRgba = execFileSync('convert', [croppedPath, '-depth', '8', 'rgba:-'], {
    maxBuffer: 16 * 1024 * 1024,
  });
  const stats = getBboxAndFoot(new Uint8Array(scaledRgba), scaledW, scaledH);
  const anchorX = f.pivotMode === 'plantedFoot' ? stats.footCenterX : stats.centerX;
  const destX = Math.round(PIVOT_X + f.offsetX - anchorX);
  const destY = Math.round(GROUND_Y - (stats.maxY + 1));

  const cellPath = `output/dylan_hk_cells/cell_${i}.png`;
  execFileSync('convert', [
    '-size',
    `${CELL_W}x${CELL_H}`,
    'xc:none',
    croppedPath,
    '-geometry',
    `+${destX}+${destY}`,
    '-composite',
    cellPath,
  ]);

  console.log(
    `Frame ${i} (${f.name}): scale=${scale.toFixed(3)} size=${scaledW}x${scaledH} dest=(${destX},${destY}) rightEdge=${destX + stats.maxX}`
  );
  cellFiles.push(cellPath);
}

// Frame 6: reuse approved idle.png cell 0 (384x400, pivot at 192,368 -> pad to 448x464 with pivot at 192,432)
const idleCellPath = 'output/dylan_hk_cells/cell_6.png';
execFileSync('convert', [
  'public/assets/animations/dylan/idle.png',
  '-crop',
  '384x400+0+0',
  '+repage',
  '-background',
  'none',
  '-extent',
  `${CELL_W}x${CELL_H}+0-64`,
  idleCellPath,
]);
cellFiles.push(idleCellPath);

// Pack final 7-frame atlas
const atlasPath = 'public/assets/animations/dylan/heavy-kick.png';
execFileSync('convert', [...cellFiles, '+append', atlasPath]);
console.log('Saved atlas:', atlasPath);
