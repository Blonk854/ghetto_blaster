import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

fs.mkdirSync('output/dylan_crouch_lp_cells', { recursive: true });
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
    if (bg[i]) rgba[i * 4 + 3] = 0;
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
        if (lum > 140 && max - min < 40) edge.push(idx);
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

function loadClean1024(src, outPath, extraSeeds = []) {
  const raw = execFileSync('convert', [src, '-depth', '8', 'rgba:-'], {
    maxBuffer: 32 * 1024 * 1024,
  });
  const rgba = new Uint8Array(raw);
  removeWhiteBgAndDefringe(rgba, 1024, 1024, extraSeeds);
  execFileSync('convert', ['-size', '1024x1024', '-depth', '8', 'rgba:-', outPath], {
    input: Buffer.from(rgba),
  });
  return rgba;
}

// Cleanly add outer #220C18 contour around an image ONLY on transparent boundary pixels in a mask region
function outlineRegion(pngPath, w, h, pred) {
  const rgba = new Uint8Array(
    execFileSync('convert', [pngPath, '-depth', '8', 'rgba:-'], { maxBuffer: 32 * 1024 * 1024 })
  );
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      if (!pred(x, y)) continue;
      const o = (y * w + x) * 4;
      if (rgba[o + 3] < 160) continue;
      let nearEmpty = false;
      for (let dy = -3; dy <= 3 && !nearEmpty; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          if (dx * dx + dy * dy <= 9 && rgba[((y + dy) * w + (x + dx)) * 4 + 3] < 40) {
            nearEmpty = true;
            break;
          }
        }
      }
      if (nearEmpty) {
        rgba[o] = 0x22;
        rgba[o + 1] = 0x0c;
        rgba[o + 2] = 0x18;
      }
    }
  }
  execFileSync('convert', ['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', pngPath], {
    input: Buffer.from(rgba),
  });
}

// 1. Clean 1024x1024 sources
const f0Full = 'output/dylan_crouch_lp_cells/f0_full.png';
const punchFull = 'output/dylan_crouch_lp_cells/punch_full.png';

// Seed [480, 495] removes the isolated enclosed white gap between Dylan's torso, front thigh, and left upper arm.
const f0Rgba = loadClean1024(
  'src/assets/images/dylan_crouch_lp_frame0_1797575848987.jpg',
  f0Full,
  [[480, 495]]
);
const punchRgba = loadClean1024(
  'src/assets/images/dylan_crouch_lp_punch_1797569424619.jpg',
  punchFull
);

// Helper: bilinear RGBA sample on premultiplied colors to prevent dark-edge haloing
function sampleBilinearPremul(rgba, w, h, fx, fy) {
  if (fx < 0 || fy < 0 || fx >= w - 1 || fy >= h - 1) return [0, 0, 0, 0];
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const idx00 = (y0 * w + x0) * 4;
  const idx10 = idx00 + 4;
  const idx01 = idx00 + w * 4;
  const idx11 = idx01 + 4;
  const w00 = (1 - tx) * (1 - ty);
  const w10 = tx * (1 - ty);
  const w01 = (1 - tx) * ty;
  const w11 = tx * ty;

  const a00 = rgba[idx00 + 3], a10 = rgba[idx10 + 3], a01 = rgba[idx01 + 3], a11 = rgba[idx11 + 3];
  const a = a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
  if (a < 1) return [0, 0, 0, 0];
  const pr = rgba[idx00] * a00 * w00 + rgba[idx10] * a10 * w10 + rgba[idx01] * a01 * w01 + rgba[idx11] * a11 * w11;
  const pg = rgba[idx00 + 1] * a00 * w00 + rgba[idx10 + 1] * a10 * w10 + rgba[idx01 + 1] * a01 * w01 + rgba[idx11 + 1] * a11 * w11;
  const pb = rgba[idx00 + 2] * a00 * w00 + rgba[idx10 + 2] * a10 * w10 + rgba[idx01 + 2] * a01 * w01 + rgba[idx11 + 2] * a11 * w11;
  return [pr / a, pg / a, pb / a, a];
}

function alphaOver(dst, idx, r, g, b, a) {
  if (a <= 0) return;
  const sa = a / 255;
  const da = dst[idx + 3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  dst[idx] = Math.round((r * sa + dst[idx] * da * (1 - sa)) / outA);
  dst[idx + 1] = Math.round((g * sa + dst[idx + 1] * da * (1 - sa)) / outA);
  dst[idx + 2] = Math.round((b * sa + dst[idx + 2] * da * (1 - sa)) / outA);
  dst[idx + 3] = Math.round(outA * 255);
}

const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// 2. FRAME 2 (Half-retract recovery matching Guile c_02):
// Step A: Keep f0Rgba base with ONLY its rising forearm/vertical fist erased cleanly to the right of the bicep & elbow.
function f0BicepCreaseX(y) {
  if (y < 406) return 555;
  if (y <= 448) {
    // Smooth cosine bulge peaking at (560, 422) and curving into (549, 448) with no sharp corner
    const t = (y - 406) / 42;
    return 555 + 5.5 * Math.sin(t * Math.PI) - 6 * t * t;
  }
  if (y <= 478) return 549 - ((y - 448) / 30) * 2;
  return 547;
}

const f2BaseRgba = new Uint8Array(f0Rgba);
for (let y = 260; y <= 540; y++) {
  let eraseFromX = 920;
  if (y < 406) eraseFromX = 555;
  else if (y <= 478) eraseFromX = Math.round(f0BicepCreaseX(y));
  // Keep f0's elbow skin solid underneath armBentRgba's fade-in zone (up to x=590), hugging the rounded elbow bottom curve
  else if (y <= 516) eraseFromX = Math.round(570 + ((y - 478) / 38) * 20); // 570..590
  else if (y <= 527) eraseFromX = Math.round(590 - ((y - 516) / 11) * 16); // 590..574
  else eraseFromX = 574;
  for (let x = eraseFromX; x < 920; x++) {
    f2BaseRgba[(y * 1024 + x) * 4 + 3] = 0;
  }
}
// Cleanly round off any f0 elbow pixels strictly below/right of the tangent from (570,528) to (592,512)
for (let x = 570; x <= 605; x++) {
  const maxY = Math.round(528 - (x - 570) * 0.72);
  for (let y = Math.max(510, maxY + 1); y <= 538; y++) {
    f2BaseRgba[(y * 1024 + x) * 4 + 3] = 0;
  }
}

// Step B: Build a smooth C1 bent forearm + palm-down fist by deforming punchRgba (x=608..882, y=318..426)
// along a continuous spline from elbow (546, 498) -> forearm (-37 deg) -> smoothly flexed wrist -> horizontal fist (-4 deg).
const SRC_X0 = 608;
const SRC_Y_MID = 368;
const S_MAX = 274;
const STEP = 0.5;
const SAMPLES = Math.round(S_MAX / STEP) + 1;
const curve = [];

let cx = 546;
let cy = 498;
for (let i = 0; i < SAMPLES; i++) {
  const s = i * STEP;
  const wristT = smoothstep(126, 186, s);
  const thetaDeg = -37 * (1 - wristT) + -4 * wristT;
  const theta = (thetaDeg * Math.PI) / 180;
  const scS = 0.91 * (1 - wristT) + 0.94 * wristT;
  const scN = 0.93 * (1 - wristT) + 0.95 * wristT;
  const tx = Math.cos(theta);
  const ty = Math.sin(theta);
  const nx = -ty;
  const ny = tx;
  curve.push({ s, cx, cy, tx, ty, nx, ny, scN });
  cx += tx * scS * STEP;
  cy += ty * scS * STEP;
}

const armBentRgba = new Uint8Array(1024 * 1024 * 4);
for (let y = 320; y <= 545; y++) {
  for (let x = 510; x <= 810; x++) {
    let bestI = -1;
    let bestD2 = 1e9;
    for (let i = 0; i < SAMPLES; i++) {
      const dx = x - curve[i].cx;
      const dy = y - curve[i].cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestI = i;
      }
    }
    const c = curve[bestI];
    const dx = x - c.cx;
    const dy = y - c.cy;
    const along = dx * c.tx + dy * c.ty;
    const perp = dx * c.nx + dy * c.ny;
    const sEst = c.s + along / (0.91 + 0.03 * smoothstep(126, 186, c.s));
    if (sEst < 0 || sEst > S_MAX) continue;
    const fx = SRC_X0 + sEst;
    const fy = SRC_Y_MID + perp / c.scN;
    if (fy < 318 || fy > 426) continue;

    let [r, g, b, a] = sampleBilinearPremul(punchRgba, 1024, 1024, fx, fy);
    if (a < 2) continue;
    // Feather interior proximal skin (s < 16) over solid elbow skin, while keeping bottom elbow contour crisp from s >= 4
    if (fy <= 398 && sEst < 16) a *= smoothstep(0, 16, sEst);
    else if (fy > 398 && sEst < 4) a *= sEst / 4;
    // Strip punch's upper dark contour inside bicep/inner-elbow overlap so no stray dark tick appears
    if (sEst < 48 && fy < 346 && r < 165) {
      a *= smoothstep(28, 48, sEst);
    }
    const o = (y * 1024 + x) * 4;
    armBentRgba[o] = Math.round(r);
    armBentRgba[o + 1] = Math.round(g);
    armBentRgba[o + 2] = Math.round(b);
    armBentRgba[o + 3] = Math.round(a);
  }
}

// Step C: Composite cleanly:
// 1. f2BaseRgba (torso, legs, shoulder, bicep, solid elbow cradle)
// 2. armBentRgba (continuous forearm + smoothly flexed wrist + palm-down fist)
// 3. Re-overlay f0's flexed bicep & inner-elbow crease ON TOP of proximal forearm overlap (y <= 474)
const f2Rgba = new Uint8Array(f2BaseRgba);
for (let y = 320; y <= 545; y++) {
  for (let x = 510; x <= 810; x++) {
    const o = (y * 1024 + x) * 4;
    alphaOver(f2Rgba, o, armBentRgba[o], armBentRgba[o + 1], armBentRgba[o + 2], armBentRgba[o + 3]);
  }
}
for (let y = 385; y <= 472; y++) {
  const maxX = Math.round(f0BicepCreaseX(y));
  for (let x = 490; x <= maxX; x++) {
    const o = (y * 1024 + x) * 4;
    if (f0Rgba[o + 3] > 0) {
      alphaOver(f2Rgba, o, f0Rgba[o], f0Rgba[o + 1], f0Rgba[o + 2], f0Rgba[o + 3]);
    }
  }
}

const f2Full = 'output/dylan_crouch_lp_cells/f2_full.png';
execFileSync('convert', ['-size', '1024x1024', '-depth', '8', 'rgba:-', f2Full], {
  input: Buffer.from(f2Rgba),
});
outlineRegion(f2Full, 1024, 1024, (x, y) => x >= 540 && x <= 790 && y >= 335 && y <= 536);

// 3. Pack 3-frame atlas (416x400 cells, pivot 192,368 at 2x, groundY=375)
function getOpaqueBbox(rgba, w, h) {
  let minX = w, minY = h, maxX = -1, maxY = -1;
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

function packCell(name, fullPng, scale, destX, groundY, cellW, cellH) {
  const trimInfo = execFileSync('identify', ['-format', '%@', fullPng]).toString().trim();
  const [tw, th] = trimInfo.split('+')[0].split('x').map(Number);
  const scaledW = Math.round(tw * scale);
  const scaledH = Math.round(th * scale);
  const scaledPath = `output/dylan_crouch_lp_cells/${name}_scaled.png`;
  execFileSync('convert', [
    fullPng,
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
  const cellPath = `output/dylan_crouch_lp_cells/${name}_cell.png`;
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
  console.log(`${name}: scaled=${scaledW}x${scaledH} dest=(${destX},${destY}) rightEdge=${destX + scaledW} bottom=${destY + stats.maxY}`);
  return cellPath;
}

const punchTrim = execFileSync('identify', ['-format', '%@', punchFull]).toString().trim();
const [, punchH] = punchTrim.split('+')[0].split('x').map(Number);
const TARGET_H = 246;
const UNIFORM_SCALE = TARGET_H / punchH;

const CELL_W = 416;
const CELL_H = 400;
const GROUND_Y = 375;
const DEST_X = 78;

const c0 = packCell('f0_chamber', f0Full, UNIFORM_SCALE, DEST_X, GROUND_Y, CELL_W, CELL_H);
const c1 = packCell('f1_punch', punchFull, UNIFORM_SCALE, DEST_X, GROUND_Y, CELL_W, CELL_H);
const c2 = packCell('f2_retract', f2Full, UNIFORM_SCALE, DEST_X, GROUND_Y, CELL_W, CELL_H);

const atlasPath = 'public/assets/animations/dylan/crouch-light-punch.png';
execFileSync('convert', [c0, c1, c2, '+append', atlasPath]);
console.log('Saved atlas:', atlasPath);

const args = [
  '-size',
  `${CELL_W * 3}x${CELL_H}`,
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
  `line 0,${GROUND_Y - 1} ${CELL_W * 3},${GROUND_Y - 1}`,
];
for (let i = 0; i < 3; i++) {
  const px = i * CELL_W + 192;
  args.push('-stroke', '#F59E0B', '-draw', `line ${px},0 ${px},${CELL_H}`);
  if (i > 0) args.push('-stroke', '#334155', '-draw', `line ${i * CELL_W},0 ${i * CELL_W},${CELL_H}`);
}
args.push('output/dylan_crouch_lp_cells/debug_strip.png');
execFileSync('convert', args);

execFileSync('convert', [
  f0Full,
  '-background',
  '#141821',
  '-flatten',
  '-crop',
  '420x300+420+260',
  '+repage',
  'output/dylan_crouch_lp_cells/f0_zoom.png',
]);
execFileSync('convert', [
  f2Full,
  '-background',
  '#141821',
  '-flatten',
  '-crop',
  '420x300+420+260',
  '+repage',
  'output/dylan_crouch_lp_cells/f2_zoom.png',
]);
