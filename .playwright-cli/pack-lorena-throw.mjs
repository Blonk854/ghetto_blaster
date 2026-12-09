import fs from 'node:fs';
import zlib from 'node:zlib';

const CELL_W = 448; // 224 logical * 2x
const CELL_H = 400; // 200 logical * 2x
const PIVOT_X = 224; // 112 logical * 2x
const PIVOT_Y = 368; // 184 logical * 2x (matches idle.png / crouch.png!)
const GROUND_BOTTOM_Y = 374; // matches idle[0] y1=374 & crouch y1=373
const FRAMES = 4;

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const b = Buffer.alloc(8 + data.length + 4);
  b.writeUInt32BE(data.length, 0);
  b.write(type, 4, 4, 'ascii');
  data.copy(b, 8);
  b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
  return b;
}

function writePng(path, w, h, rgba) {
  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 4)] = 0;
    rgba.copy(raw, y * (1 + w * 4) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  fs.writeFileSync(
    path,
    Buffer.concat([
      sig,
      chunk('IHDR', ihdr),
      chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ])
  );
}

const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

function keyWhiteFrame(name, W, H, shouldClearHole) {
  const src = Buffer.from(fs.readFileSync(`.playwright-cli/raw/throw_${name}.rgba`));
  const alpha = new Uint8Array(W * H).fill(255);
  const visited = new Uint8Array(W * H);
  const q = new Int32Array(W * H);
  let head = 0;
  let tail = 0;

  const isBg = (idx) => {
    const i = idx * 4;
    const r = src[i], g = src[i + 1], b = src[i + 2];
    const mn = Math.min(r, g, b), mx = Math.max(r, g, b);
    return mn >= 234 && mx - mn <= 16;
  };
  const enqueue = (idx) => {
    if (!visited[idx] && isBg(idx)) {
      visited[idx] = 1;
      alpha[idx] = 0;
      q[tail++] = idx;
    }
  };
  for (let x = 0; x < W; x++) {
    enqueue(x);
    enqueue((H - 1) * W + x);
  }
  for (let y = 1; y < H - 1; y++) {
    enqueue(y * W);
    enqueue(y * W + W - 1);
  }
  while (head < tail) {
    const cur = q[head++];
    const cx = cur % W, cy = (cur / W) | 0;
    if (cx > 0) enqueue(cur - 1);
    if (cx + 1 < W) enqueue(cur + 1);
    if (cy > 0) enqueue(cur - W);
    if (cy + 1 < H) enqueue(cur + W);
  }

  // Enclosed pure-white islands
  const vis2 = new Uint8Array(W * H);
  const islands = [];
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const idx = y * W + x;
      if (visited[idx] || vis2[idx]) continue;
      const i = idx * 4;
      const r = src[i], g = src[i + 1], b = src[i + 2];
      const mn = Math.min(r, g, b), mx = Math.max(r, g, b);
      if (mn >= 244 && mx - mn <= 7) {
        const iq = [idx];
        vis2[idx] = 1;
        let ix0 = x, ix1 = x, iy0 = y, iy1 = y;
        for (let ih = 0; ih < iq.length; ih++) {
          const c = iq[ih];
          const cx = c % W, cy = (c / W) | 0;
          if (cx < ix0) ix0 = cx;
          if (cx > ix1) ix1 = cx;
          if (cy < iy0) iy0 = cy;
          if (cy > iy1) iy1 = cy;
          for (const nc of [c - 1, c + 1, c - W, c + W]) {
            if (nc < 0 || nc >= W * H || visited[nc] || vis2[nc]) continue;
            const ni = nc * 4;
            const nr = src[ni], ng = src[ni + 1], nb = src[ni + 2];
            if (Math.min(nr, ng, nb) >= 238 && Math.max(nr, ng, nb) - Math.min(nr, ng, nb) <= 10) {
              vis2[nc] = 1;
              iq.push(nc);
            }
          }
        }
        if (iq.length >= 20) {
          islands.push({ area: iq.length, x0: ix0, x1: ix1, y0: iy0, y1: iy1, pixels: iq });
        }
      }
    }
  }
  const cleared = [];
  for (const isl of islands) {
    if (shouldClearHole && shouldClearHole(isl)) {
      cleared.push(`${isl.x0}..${isl.x1},${isl.y0}..${isl.y1}(${isl.area})`);
      for (const p of isl.pixels) {
        visited[p] = 1;
        alpha[p] = 0;
        q[tail++] = p;
      }
    }
  }
  while (head < tail) {
    const cur = q[head++];
    const cx = cur % W, cy = (cur / W) | 0;
    if (cx > 0) enqueue(cur - 1);
    if (cx + 1 < W) enqueue(cur + 1);
    if (cy > 0) enqueue(cur - W);
    if (cy + 1 < H) enqueue(cur + W);
  }
  console.log(`[throw_${name}] cleared ${cleared.length}/${islands.length}: ${cleared.join(', ')}`);

  // 3-pass dark plum-black (#261622) outline un-matting
  const INK_R = 38, INK_G = 22, INK_B = 34;
  const inkLum = lum(INK_R, INK_G, INK_B);
  const out = Buffer.from(src);
  for (let i = 0; i < W * H; i++) out[i * 4 + 3] = alpha[i];

  for (let pass = 0; pass < 3; pass++) {
    const prev = Uint8Array.from(alpha);
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const idx = y * W + x;
        if (prev[idx] === 0) continue;
        const near =
          prev[idx - 1] < 210 ||
          prev[idx + 1] < 210 ||
          prev[idx - W] < 210 ||
          prev[idx + W] < 210 ||
          (pass === 0 &&
            (prev[idx - W - 1] === 0 ||
              prev[idx - W + 1] === 0 ||
              prev[idx + W - 1] === 0 ||
              prev[idx + W + 1] === 0));
        if (!near) continue;
        const i = idx * 4;
        const r = out[i], g = out[i + 1], b = out[i + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const L = lum(r, g, b);
        if (sat <= 34 && L > inkLum + 10) {
          const a = Math.max(0, Math.min(255, Math.round(((255 - L) / (255 - inkLum)) * 255)));
          if (a < 22) {
            alpha[idx] = 0;
            out[i + 3] = 0;
          } else {
            alpha[idx] = Math.min(alpha[idx], a);
            out[i] = INK_R;
            out[i + 1] = INK_G;
            out[i + 2] = INK_B;
            out[i + 3] = alpha[idx];
          }
        } else if (L > 220 && sat <= 46) {
          const a = Math.max(0, Math.min(255, Math.round(((255 - L) / 35) * alpha[idx])));
          alpha[idx] = a;
          out[i + 3] = a;
        }
      }
    }
  }
  for (let i = 0; i < W * H; i++) {
    if (out[i * 4 + 3] === 0) {
      out[i * 4] = 0;
      out[i * 4 + 1] = 0;
      out[i * 4 + 2] = 0;
    }
  }
  return { w: W, h: H, rgba: out };
}

function blitScaled(atlas, atlasW, cellIdx, src, scale, anchorSrcX, anchorSrcY, dstX, dstY) {
  const cellX0 = cellIdx * CELL_W;
  const inv = 1 / scale;
  const radius = Math.max(0.5, inv * 0.55);
  const taps = 3;

  for (let dy = 0; dy < CELL_H; dy++) {
    const syCenter = anchorSrcY + (dy - dstY) * inv;
    if (syCenter < -radius || syCenter >= src.h + radius) continue;
    for (let dx = 0; dx < CELL_W; dx++) {
      const sxCenter = anchorSrcX + (dx - dstX) * inv;
      if (sxCenter < -radius || sxCenter >= src.w + radius) continue;

      let pr = 0, pg = 0, pb = 0, pa = 0, wSum = 0;
      for (let ty = 0; ty < taps; ty++) {
        const sy = syCenter + ((ty + 0.5) / taps - 0.5) * inv;
        if (sy < 0 || sy >= src.h - 1) continue;
        const y0 = Math.floor(sy);
        const fy = sy - y0;
        for (let tx = 0; tx < taps; tx++) {
          const sx = sxCenter + ((tx + 0.5) / taps - 0.5) * inv;
          if (sx < 0 || sx >= src.w - 1) continue;
          const x0 = Math.floor(sx);
          const fx = sx - x0;

          const i00 = (y0 * src.w + x0) * 4;
          const i10 = i00 + 4;
          const i01 = i00 + src.w * 4;
          const i11 = i01 + 4;
          const w00 = (1 - fx) * (1 - fy);
          const w10 = fx * (1 - fy);
          const w01 = (1 - fx) * fy;
          const w11 = fx * fy;

          const a00 = src.rgba[i00 + 3] / 255;
          const a10 = src.rgba[i10 + 3] / 255;
          const a01 = src.rgba[i01 + 3] / 255;
          const a11 = src.rgba[i11 + 3] / 255;

          pa += a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
          pr += src.rgba[i00] * a00 * w00 + src.rgba[i10] * a10 * w10 + src.rgba[i01] * a01 * w01 + src.rgba[i11] * a11 * w11;
          pg += src.rgba[i00 + 1] * a00 * w00 + src.rgba[i10 + 1] * a10 * w10 + src.rgba[i01 + 1] * a01 * w01 + src.rgba[i11 + 1] * a11 * w11;
          pb += src.rgba[i00 + 2] * a00 * w00 + src.rgba[i10 + 2] * a10 * w10 + src.rgba[i01 + 2] * a01 * w01 + src.rgba[i11 + 2] * a11 * w11;
          wSum += 1;
        }
      }
      if (wSum === 0) continue;
      const a = pa / wSum;
      if (a < 0.015) continue;
      const di = (dy * atlasW + cellX0 + dx) * 4;
      atlas[di] = Math.min(255, Math.round(pr / pa));
      atlas[di + 1] = Math.min(255, Math.round(pg / pa));
      atlas[di + 2] = Math.min(255, Math.round(pb / pa));
      atlas[di + 3] = Math.min(255, Math.round(a * 255));
    }
  }
}

const f0 = keyWhiteFrame(
  '0',
  1024,
  1024,
  (isl) =>
    (isl.x0 >= 415 && isl.x1 <= 480 && isl.y0 >= 180 && isl.y1 <= 248 && isl.area > 400) ||
    (isl.x0 >= 470 && isl.x1 <= 492 && isl.y0 >= 244 && isl.y1 <= 280 && isl.area > 80)
);
const f1 = keyWhiteFrame(
  '1',
  1200,
  896,
  (isl) => isl.x0 >= 625 && isl.x1 <= 662 && isl.y0 >= 555 && isl.y1 <= 622 && isl.area > 200
);
const f2 = keyWhiteFrame('2', 1200, 896, () => false);

const atlasW = CELL_W * FRAMES;
const atlas = Buffer.alloc(atlasW * CELL_H * 4);

// [0] Standing overhead collar-grab load (h ≈ 342px matching idle[0] 325px + raised elbow!)
blitScaled(atlas, atlasW, 0, f0, 0.398, 495, 976, PIVOT_X, GROUND_BOTTOM_Y);

// [1] Deep forward judo lunge pull (h ≈ 256px matching SSF2 58:51 crouch ratio; front foot locked near x=338!)
blitScaled(atlas, atlasW, 1, f1, 0.354, 600, 835, PIVOT_X, GROUND_BOTTOM_Y);

// [2] Low kneeling body-toss slam follow-through (h ≈ 221px matching SSF2 48:51 drop; front foot locked near x=338!)
blitScaled(atlas, atlasW, 2, f2, 0.318, 470, 845, PIVOT_X, GROUND_BOTTOM_Y);

// [3] Recovery lunge (reuses frame 1 verbatim matching SSF2 Chun-Li Row 7!)
blitScaled(atlas, atlasW, 3, f1, 0.354, 600, 835, PIVOT_X, GROUND_BOTTOM_Y);

for (let c = 0; c < FRAMES; c++) {
  let x0 = CELL_W, x1 = -1, y0 = CELL_H, y1 = -1;
  for (let y = 0; y < CELL_H; y++) {
    for (let x = 0; x < CELL_W; x++) {
      if (atlas[(y * atlasW + c * CELL_W + x) * 4 + 3] > 20) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  const warn = x0 <= 2 || x1 >= CELL_W - 3 || y0 <= 2 || y1 >= CELL_H - 3 ? ' !!EDGE' : '';
  console.log(`cell[${c}]: x=${x0}..${x1} (w=${x1 - x0 + 1}) y=${y0}..${y1} (h=${y1 - y0 + 1})${warn}`);
}

const outPath = 'public/assets/animations/lorena/body-toss.png';
writePng(outPath, atlasW, CELL_H, atlas);
console.log(`Wrote ${outPath} (${atlasW}x${CELL_H}, ${fs.statSync(outPath).size} bytes)`);

// Build 2x3 dark-checkerboard inspection grid: [idle0, crouch, throw0] / [throw1, throw2, throw3]
const idle0 = fs.readFileSync('.playwright-cli/raw/lorena_idle0.rgba');
const crouch = fs.readFileSync('.playwright-cli/raw/lorena_crouch.rgba');

const COLS = 3, ROWS = 2;
const gw = COLS * CELL_W, gh = ROWS * CELL_H;
const grid = Buffer.alloc(gw * gh * 4);
const slots = [
  { kind: 'ref', buf: idle0 },
  { kind: 'ref', buf: crouch },
  { kind: 'cell', idx: 0 },
  { kind: 'cell', idx: 1 },
  { kind: 'cell', idx: 2 },
  { kind: 'cell', idx: 3 },
];
for (let gy = 0; gy < gh; gy++) {
  const row = Math.floor(gy / CELL_H);
  const cy = gy % CELL_H;
  for (let gx = 0; gx < gw; gx++) {
    const col = Math.floor(gx / CELL_W);
    const cx = gx % CELL_W;
    const slot = slots[row * COLS + col];
    const checker = ((gx >> 4) + (gy >> 4)) & 1;
    let br = checker ? 42 : 30;
    let bg = checker ? 48 : 35;
    let bb = checker ? 58 : 44;
    if (cx === PIVOT_X) { br = 48; bg = 82; bb = 96; }
    if (cy === PIVOT_Y) { br = 120; bg = 86; bb = 38; }
    if (cy === GROUND_BOTTOM_Y) { br = 140; bg = 64; bb = 64; }
    if (cx === 0 || cy === 0) { br = 90; bg = 100; bb = 120; }

    let r = 0, g = 0, b = 0, a = 0;
    if (slot.kind === 'cell') {
      const si = (cy * atlasW + slot.idx * CELL_W + cx) * 4;
      r = atlas[si]; g = atlas[si + 1]; b = atlas[si + 2]; a = atlas[si + 3] / 255;
    } else {
      const rx = cx - (PIVOT_X - 192);
      if (rx >= 0 && rx < 384) {
        const si = (cy * 384 + rx) * 4;
        r = slot.buf[si]; g = slot.buf[si + 1]; b = slot.buf[si + 2]; a = slot.buf[si + 3] / 255;
      }
    }
    const di = (gy * gw + gx) * 4;
    grid[di] = Math.round(br * (1 - a) + r * a);
    grid[di + 1] = Math.round(bg * (1 - a) + g * a);
    grid[di + 2] = Math.round(bb * (1 - a) + b * a);
    grid[di + 3] = 255;
  }
}
writePng('.playwright-cli/lorena-throw-grid.png', gw, gh, grid);
console.log(`Wrote .playwright-cli/lorena-throw-grid.png (${gw}x${gh})`);
