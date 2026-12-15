import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

fs.mkdirSync('output/dylan_crouch_l_cells', { recursive: true });
fs.mkdirSync('.playwright-cli', { recursive: true });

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

function getOpaqueBbox(rgba, w, h) {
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
  return { minX, minY, maxX, maxY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

function processPose({ name, src, targetH, cellW, cellH, destX, groundY, extraSeeds = [] }) {
  const raw = execFileSync('convert', [src, '-depth', '8', 'rgba:-'], {
    maxBuffer: 32 * 1024 * 1024,
  });
  const rgba = new Uint8Array(raw);
  removeWhiteBgAndDefringe(rgba, 1024, 1024, extraSeeds);

  const cleanFull = `output/dylan_crouch_l_cells/${name}_clean_full.png`;
  execFileSync('convert', ['-size', '1024x1024', '-depth', '8', 'rgba:-', cleanFull], {
    input: Buffer.from(rgba),
  });

  const trimInfo = execFileSync('identify', ['-format', '%@', cleanFull]).toString().trim();
  const [tw, th] = trimInfo.split('+')[0].split('x').map(Number);
  const scale = targetH / th;
  const scaledW = Math.round(tw * scale);
  const scaledH = Math.round(th * scale);

  const scaledPath = `output/dylan_crouch_l_cells/${name}_scaled.png`;
  execFileSync('convert', [
    cleanFull,
    '-trim',
    '+repage',
    '-filter',
    'Lanczos',
    '-resize',
    `${scaledW}x${scaledH}!`,
    scaledPath,
  ]);

  const scaledRgba = execFileSync('convert', [scaledPath, '-depth', '8', 'rgba:-'], {
    maxBuffer: 16 * 1024 * 1024,
  });
  const stats = getOpaqueBbox(new Uint8Array(scaledRgba), scaledW, scaledH);
  const destY = Math.round(groundY - (stats.maxY + 1));

  const cellPath = `output/dylan_crouch_l_cells/${name}_cell.png`;
  execFileSync('convert', [
    '-size',
    `${cellW}x${cellH}`,
    'xc:none',
    scaledPath,
    '-geometry',
    `+${destX}+${destY}`,
    '-composite',
    cellPath,
  ]);

  console.log(
    `${name}: scale=${scale.toFixed(4)} scaled=${scaledW}x${scaledH} dest=(${destX},${destY}) rightEdge=${destX + scaledW} bottom=${destY + stats.maxY}`
  );
  return { cellPath, scaledW, scaledH, destX, destY };
}

const CELL_H = 400; // 200 logical * 2
const GROUND_Y = 375; // matching crouch.png maxY=374 (bottom exclusive=375)

// 1. Crouch L./M. Punch (crouch-light-punch.png): 3 cells of 416x400 (208x200 logical, pivot 96,184 -> 192,368 at 2x)
// Reuse crouch.png (x=79..276, y=130..374) padded to 416x400 at +0+0 so footPivotX=96 stays at x=192!
const LP_CELL_W = 416;
const crouchGuardCell416 = 'output/dylan_crouch_l_cells/crouch_guard_416.png';
execFileSync('convert', [
  'public/assets/animations/dylan/crouch.png',
  '-background',
  'none',
  '-extent',
  `${LP_CELL_W}x${CELL_H}`,
  crouchGuardCell416,
]);

// Align punch cell rear heel (minX=79) cleanly to crouch.png's rear heel (x=79)
const lpPunch = processPose({
  name: 'lp_punch',
  src: 'src/assets/images/dylan_crouch_lp_punch_1797276420767.jpg',
  targetH: 245,
  cellW: LP_CELL_W,
  cellH: CELL_H,
  destX: 79,
  groundY: GROUND_Y,
});

const lpAtlas = 'public/assets/animations/dylan/crouch-light-punch.png';
execFileSync('convert', [crouchGuardCell416, lpPunch.cellPath, crouchGuardCell416, '+append', lpAtlas]);
console.log('Saved:', lpAtlas);

// 2. Crouch L. Kick (crouch-light-kick.png): 3 cells of 448x400 (224x200 logical, pivot 96,184 -> 192,368 at 2x)
const LK_CELL_W = 448;

// Chamber pose: scale ~0.308 -> 244px tall (matching crouch.png), rear heel aligned near crouch.png with enclosed arm-to-waist gap seeded
const lkChamber = processPose({
  name: 'lk_chamber',
  src: 'src/assets/images/dylan_crouch_lk_chamber_v2_1797276458938.jpg',
  targetH: 244,
  cellW: LK_CELL_W,
  cellH: CELL_H,
  destX: 84,
  groundY: GROUND_Y,
  extraSeeds: [[310, 619]],
});

// Active low kick pose: scale ~0.353 -> 230px tall, ~327px wide; supporting hand+foot bracket pivot x=192 cleanly
const lkKick = processPose({
  name: 'lk_kick',
  src: 'src/assets/images/dylan_crouch_lk_kick_1797276425197.jpg',
  targetH: 230,
  cellW: LK_CELL_W,
  cellH: CELL_H,
  destX: 52,
  groundY: GROUND_Y,
});

const lkAtlas = 'public/assets/animations/dylan/crouch-light-kick.png';
execFileSync('convert', [lkChamber.cellPath, lkKick.cellPath, lkChamber.cellPath, '+append', lkAtlas]);
console.log('Saved:', lkAtlas);

// 3. Visual verification strip with dark backdrop + pivot plumb lines (x=192 + cellWidth*i) + ground line (y=374)
function makeDebugStrip(atlasPath, cellW, frameCount, outPath) {
  const args = [
    '-size',
    `${cellW * frameCount}x${CELL_H}`,
    'xc:#141821',
    atlasPath,
    '-composite',
    '-fill',
    'none',
    '-stroke',
    '#34D399',
    '-strokewidth',
    '2',
    '-draw',
    `line 0,${GROUND_Y - 1} ${cellW * frameCount},${GROUND_Y - 1}`,
  ];
  for (let i = 0; i < frameCount; i++) {
    const px = i * cellW + 192;
    args.push('-stroke', '#F59E0B', '-draw', `line ${px},0 ${px},${CELL_H}`);
    if (i > 0) {
      args.push('-stroke', '#334155', '-draw', `line ${i * cellW},0 ${i * cellW},${CELL_H}`);
    }
  }
  args.push(outPath);
  execFileSync('convert', args);
}

makeDebugStrip(lpAtlas, LP_CELL_W, 3, '.playwright-cli/crouch_lp_debug.png');
makeDebugStrip(lkAtlas, LK_CELL_W, 3, '.playwright-cli/crouch_lk_debug.png');
