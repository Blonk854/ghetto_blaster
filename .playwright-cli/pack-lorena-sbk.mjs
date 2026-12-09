import fs from 'node:fs';
import zlib from 'node:zlib';

const CELL_W = 448; // 224 logical * 2x
const CELL_H = 432; // 216 logical * 2x
const PIVOT_X = 224; // 112 logical * 2x
const PIVOT_Y = 400; // 200 logical * 2x
const FRAMES = 16;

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

/**
 * Chroma-key solid #FFFFFF background via 4-border BFS + explicit enclosed hole
 * predicate, then 3-pass dark plum-black (#261622) edge un-matting.
 */
function keyWhiteFrame(name, W, H, shouldClearHole) {
  const src = Buffer.from(fs.readFileSync(`.playwright-cli/raw/sbk_${name}.rgba`));
  const alpha = new Uint8Array(W * H).fill(255);
  const visited = new Uint8Array(W * H);
  const q = new Int32Array(W * H);
  let head = 0;
  let tail = 0;

  const isBg = (idx) => {
    const i = idx * 4;
    const r = src[i], g = src[i + 1], b = src[i + 2];
    const mn = Math.min(r, g, b);
    const mx = Math.max(r, g, b);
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
  console.log(`[${name}] cleared ${cleared.length}/${islands.length}: ${cleared.join(', ')}`);

  // 3-pass dark plum-black (#261622) outline un-matting against #FFFFFF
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

/** Extract a rectangular sub-image from an existing transparent RGBA buffer. */
function cropRgba(buf, srcW, x0, y0, w, h) {
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const s = ((y0 + y) * srcW + x0) * 4;
    buf.copy(out, y * w * 4, s, s + w * 4);
  }
  return { w, h, rgba: out };
}

/** Bilinear area-averaged resample (premultiplied alpha) into destination atlas cell. */
function blitScaled(atlas, atlasW, cellIdx, src, scale, anchorSrcX, anchorSrcY, dstX, dstY, flipX = false) {
  const cellX0 = cellIdx * CELL_W;
  const inv = 1 / scale;
  const radius = Math.max(0.5, inv * 0.55);
  const taps = scale < 0.65 ? 3 : 2;

  for (let dy = 0; dy < CELL_H; dy++) {
    const syCenter = anchorSrcY + (dy - dstY) * inv;
    if (syCenter < -radius || syCenter >= src.h + radius) continue;
    for (let dx = 0; dx < CELL_W; dx++) {
      const localX = flipX ? -(dx - dstX) : (dx - dstX);
      const sxCenter = anchorSrcX + localX * inv;
      if (sxCenter < -radius || sxCenter >= src.w + radius) continue;

      let pr = 0, pg = 0, pb = 0, pa = 0, wSum = 0;
      for (let ty = 0; ty < taps; ty++) {
        const oy = taps === 1 ? 0 : ((ty + 0.5) / taps - 0.5) * inv;
        const sy = syCenter + oy;
        if (sy < 0 || sy >= src.h - 1) continue;
        const y0 = Math.floor(sy);
        const fy = sy - y0;
        for (let tx = 0; tx < taps; tx++) {
          const ox = taps === 1 ? 0 : ((tx + 0.5) / taps - 0.5) * inv;
          const sx = sxCenter + ox;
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

/** Integer-aligned 1:1 copy (with optional H-flip) for existing approved 2x cells. */
function blitExact(atlas, atlasW, cellIdx, src, anchorSrcX, anchorSrcY, dstX, dstY, flipX = false) {
  const cellX0 = cellIdx * CELL_W;
  for (let sy = 0; sy < src.h; sy++) {
    const dy = Math.round(dstY + (sy - anchorSrcY));
    if (dy < 0 || dy >= CELL_H) continue;
    for (let sx = 0; sx < src.w; sx++) {
      const si = (sy * src.w + sx) * 4;
      if (src.rgba[si + 3] === 0) continue;
      const dx = Math.round(dstX + (flipX ? -(sx - anchorSrcX) : (sx - anchorSrcX)));
      if (dx < 0 || dx >= CELL_W) continue;
      const di = (dy * atlasW + cellX0 + dx) * 4;
      atlas[di] = src.rgba[si];
      atlas[di + 1] = src.rgba[si + 1];
      atlas[di + 2] = src.rgba[si + 2];
      atlas[di + 3] = src.rgba[si + 3];
    }
  }
}

// Load approved Lorena cells (already transparent 2x, pivot (192, 368))
const crouchBuf = fs.readFileSync('.playwright-cli/raw/lorena_crouch.rgba');
const crouch = cropRgba(crouchBuf, 384, 0, 0, 384, 400);
const fjBuf = fs.readFileSync('.playwright-cli/raw/lorena_fj.rgba');
const fj0 = cropRgba(fjBuf, 2688, 0 * 384, 0, 384, 400);
const fj1 = cropRgba(fjBuf, 2688, 1 * 384, 0, 384, 400);
const fj2 = cropRgba(fjBuf, 2688, 2 * 384, 0, 384, 400);
const fj3 = cropRgba(fjBuf, 2688, 3 * 384, 0, 384, 400);

// Key out #FFFFFF + enclosed background holes on our 4 newly generated poses
const handstand = keyWhiteFrame(
  'handstand',
  1024,
  1024,
  (isl) => isl.y0 >= 740 && isl.y1 <= 860 && isl.area > 500
);
const split = keyWhiteFrame(
  'split',
  1200,
  896,
  (isl) =>
    (isl.x0 >= 515 && isl.x1 <= 550 && isl.y0 >= 415 && isl.y1 <= 450) ||
    (isl.x0 >= 520 && isl.x1 <= 538 && isl.y0 >= 555 && isl.y1 <= 580)
);
const back = keyWhiteFrame(
  'back',
  1024,
  1024,
  (isl) => isl.y0 >= 615 && isl.y1 <= 670
);
const front = keyWhiteFrame(
  'front',
  1024,
  1024,
  (isl) =>
    (isl.x0 >= 425 && isl.x1 <= 445 && isl.y0 >= 595 && isl.y1 <= 625) ||
    (isl.x0 >= 555 && isl.x1 <= 635 && isl.y0 >= 745 && isl.y1 <= 885 && isl.area > 500)
);

const atlasW = CELL_W * FRAMES;
const atlas = Buffer.alloc(atlasW * CELL_H * 4);

// Ground reference: crouch foot bottom in 384x400 is y=373 (pivot=368 -> +5 below pivot).
// In 448x432 (pivot=400), ground contact bottom is y=405.
// Helicopter spin loop head-bottom lock: y=332 (68px = 34 logical px hovering off ground!).
const SPIN_HEAD_Y = 336;

// [0] Crouch coil (grounded at pivot y=400)
blitExact(atlas, atlasW, 0, crouch, 192, 368, PIVOT_X, PIVOT_Y, false);

// [1] Rising vertical tuck (toe flush with ground pivot y=400)
blitExact(atlas, atlasW, 1, fj0, 192, 368, PIVOT_X, PIVOT_Y - 12, false);

// [2] Forward diving arch (rising arc)
blitExact(atlas, atlasW, 2, fj1, 192, 368, PIVOT_X, PIVOT_Y + 2, false);

// [3] Inverted diagonal flip (high apex)
blitExact(atlas, atlasW, 3, fj2, 192, 368, PIVOT_X, PIVOT_Y - 12, false);

// [4] Straight upside-down pike (hovering before dropping hands to floor)
blitExact(atlas, atlasW, 4, fj3, 192, 368, PIVOT_X, PIVOT_Y - 22, false);

// [5] Handstand push-off (BOTH palms planted flush on ground y=405, sneakers near y=13)
blitScaled(atlas, atlasW, 5, handstand, 0.398, 510, 1003, PIVOT_X, 405, false);

// [6] Straight upside-down pike rebound (launching up into helicopter height)
blitExact(atlas, atlasW, 6, fj3, 192, 368, PIVOT_X, PIVOT_Y - 26, false);

// [7] SPIN LOOP A — Back view (narrow compact silhouette, depth-foreshortened legs)
blitScaled(atlas, atlasW, 7, back, 0.292, 536, 988, PIVOT_X, SPIN_HEAD_Y, false);

// [8] SPIN LOOP B — Iconic wide horizontal helicopter split facing LEFT
blitScaled(atlas, atlasW, 8, split, 0.368, 604, 783, PIVOT_X, SPIN_HEAD_Y, false);

// [9] SPIN LOOP C — Front view (crossed arm + spiked cuff centered, depth-foreshortened legs)
blitScaled(atlas, atlasW, 9, front, 0.285, 523, 988, PIVOT_X, SPIN_HEAD_Y, false);

// [10] SPIN LOOP D — Wide horizontal helicopter split mirrored (facing RIGHT, exact 180° opposite)
blitScaled(atlas, atlasW, 10, split, 0.368, 604, 783, PIVOT_X, SPIN_HEAD_Y, true);

// [11] Exit — Handstand catch (H-flipped, palms planted on ground y=405)
blitScaled(atlas, atlasW, 11, handstand, 0.398, 510, 1003, PIVOT_X, 405, true);

// [12..15] Exit — Un-flip rebound back to landing (mirrored sequence matching SSF2 Row 7)
blitExact(atlas, atlasW, 12, fj3, 192, 368, PIVOT_X, PIVOT_Y - 22, true);
blitExact(atlas, atlasW, 13, fj2, 192, 368, PIVOT_X, PIVOT_Y - 12, true);
blitExact(atlas, atlasW, 14, fj1, 192, 368, PIVOT_X, PIVOT_Y + 2, true);
blitExact(atlas, atlasW, 15, fj0, 192, 368, PIVOT_X, PIVOT_Y - 12, true);

// Report per-cell bounding boxes & verify zero edge clipping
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
  console.log(`cell[${String(c).padStart(2)}]: x=${x0}..${x1} (w=${x1 - x0 + 1}) y=${y0}..${y1} (h=${y1 - y0 + 1})${warn}`);
}

const outPath = 'public/assets/animations/lorena/spinning-bird-kick.png';
writePng(outPath, atlasW, CELL_H, atlas);
console.log(`Wrote ${outPath} (${atlasW}x${CELL_H}, ${fs.statSync(outPath).size} bytes)`);

// Build 4x4 dark-slate checkerboard inspection grid (2x downscaled -> 896x864 for crisp view_file)
const COLS = 4, ROWS = 4, S = 2;
const gw = COLS * (CELL_W / S);
const gh = ROWS * (CELL_H / S);
const grid = Buffer.alloc(gw * gh * 4);
const cw = CELL_W / S;
const ch = CELL_H / S;

for (let gy = 0; gy < gh; gy++) {
  const row = Math.floor(gy / ch);
  const cy = gy % ch;
  for (let gx = 0; gx < gw; gx++) {
    const col = Math.floor(gx / cw);
    const cx = gx % cw;
    const cell = row * COLS + col;
    const checker = ((gx >> 3) + (gy >> 3)) & 1;
    let br = checker ? 42 : 30;
    let bg = checker ? 48 : 35;
    let bb = checker ? 58 : 44;

    // Guide lines: pivot X (subtle cyan), ground Y (amber), spin head Y (magenta on spin row)
    if (cx === Math.round(PIVOT_X / S)) { br = 48; bg = 82; bb = 96; }
    if (cy === Math.round(PIVOT_Y / S)) { br = 120; bg = 86; bb = 38; }
    if (cell >= 7 && cell <= 10 && cy === Math.round(SPIN_HEAD_Y / S)) { br = 115; bg = 48; bb = 92; }
    if (cx === 0 || cy === 0) { br = 80; bg = 90; bb = 110; }

    // 2x2 box average of sprite cell
    let pr = 0, pg = 0, pb = 0, pa = 0;
    for (let oy = 0; oy < S; oy++) {
      for (let ox = 0; ox < S; ox++) {
        const si = ((cy * S + oy) * atlasW + cell * CELL_W + (cx * S + ox)) * 4;
        const a = atlas[si + 3] / 255;
        pr += atlas[si] * a;
        pg += atlas[si + 1] * a;
        pb += atlas[si + 2] * a;
        pa += a;
      }
    }
    const a = pa / (S * S);
    const di = (gy * gw + gx) * 4;
    grid[di] = Math.round(br * (1 - a) + (pa > 0 ? pr / (S * S) : 0));
    grid[di + 1] = Math.round(bg * (1 - a) + (pa > 0 ? pg / (S * S) : 0));
    grid[di + 2] = Math.round(bb * (1 - a) + (pa > 0 ? pb / (S * S) : 0));
    grid[di + 3] = 255;
  }
}
writePng('.playwright-cli/lorena-sbk-grid.png', gw, gh, grid);
console.log(`Wrote .playwright-cli/lorena-sbk-grid.png (${gw}x${gh})`);

// Also export FULL-RES 1:1 2x2 dark checkerboard zoom of the 4 NEW frames [5, 7, 8, 9]!
const zCells = [5, 7, 8, 9];
const zw = CELL_W * 2, zh = CELL_H * 2;
const zoom = Buffer.alloc(zw * zh * 4);
for (let zy = 0; zy < zh; zy++) {
  const row = Math.floor(zy / CELL_H);
  const cy = zy % CELL_H;
  for (let zx = 0; zx < zw; zx++) {
    const col = Math.floor(zx / CELL_W);
    const cx = zx % CELL_W;
    const cell = zCells[row * 2 + col];
    const checker = ((zx >> 4) + (zy >> 4)) & 1;
    let br = checker ? 42 : 30;
    let bg = checker ? 48 : 35;
    let bb = checker ? 58 : 44;
    if (cx === PIVOT_X) { br = 48; bg = 82; bb = 96; }
    if (cy === PIVOT_Y) { br = 120; bg = 86; bb = 38; }
    if (cell >= 7 && cy === SPIN_HEAD_Y) { br = 115; bg = 48; bb = 92; }
    if (cx === 0 || cy === 0) { br = 90; bg = 100; bb = 120; }
    const si = (cy * atlasW + cell * CELL_W + cx) * 4;
    const a = atlas[si + 3] / 255;
    const di = (zy * zw + zx) * 4;
    zoom[di] = Math.round(br * (1 - a) + atlas[si] * a);
    zoom[di + 1] = Math.round(bg * (1 - a) + atlas[si + 1] * a);
    zoom[di + 2] = Math.round(bb * (1 - a) + atlas[si + 2] * a);
    zoom[di + 3] = 255;
  }
}
writePng('.playwright-cli/lorena-sbk-new4.png', zw, zh, zoom);
console.log(`Wrote .playwright-cli/lorena-sbk-new4.png (${zw}x${zh})`);
