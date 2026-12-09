import fs from 'node:fs';
import zlib from 'node:zlib';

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
  const src = Buffer.from(fs.readFileSync(`.playwright-cli/raw/${name}.rgba`));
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
      if (mn >= 240 && mx - mn <= 10) {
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
            if (Math.min(nr, ng, nb) >= 234 && Math.max(nr, ng, nb) - Math.min(nr, ng, nb) <= 14) {
              vis2[nc] = 1;
              iq.push(nc);
            }
          }
        }
        if (iq.length >= 25) {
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

function cropRgba(buf, srcW, x0, y0, w, h) {
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const s = ((y0 + y) * srcW + x0) * 4;
    buf.copy(out, y * w * 4, s, s + w * 4);
  }
  return { w, h, rgba: out };
}

function blitExact(atlas, atlasW, cellW, cellH, cellIdx, src, anchorSrcX, anchorSrcY, dstX, dstY) {
  const cellX0 = cellIdx * cellW;
  for (let sy = 0; sy < src.h; sy++) {
    const dy = Math.round(dstY + (sy - anchorSrcY));
    if (dy < 0 || dy >= cellH) continue;
    for (let sx = 0; sx < src.w; sx++) {
      const si = (sy * src.w + sx) * 4;
      if (src.rgba[si + 3] === 0) continue;
      const dx = Math.round(dstX + (sx - anchorSrcX));
      if (dx < 0 || dx >= cellW) continue;
      const di = (dy * atlasW + cellX0 + dx) * 4;
      atlas[di] = src.rgba[si];
      atlas[di + 1] = src.rgba[si + 1];
      atlas[di + 2] = src.rgba[si + 2];
      atlas[di + 3] = src.rgba[si + 3];
    }
  }
}

function renderCell(src, scale, anchorSrcX, anchorSrcY, dstX, dstY, cellW, cellH) {
  const rgba = Buffer.alloc(cellW * cellH * 4);
  const inv = 1 / scale;
  const radius = Math.max(0.5, inv * 0.55);
  const taps = 3;

  for (let dy = 0; dy < cellH; dy++) {
    const oyBase = dy - dstY;
    for (let dx = 0; dx < cellW; dx++) {
      const oxBase = dx - dstX;
      const sxCenter = anchorSrcX + oxBase * inv;
      const syCenter = anchorSrcY + oyBase * inv;
      if (sxCenter < -radius || sxCenter >= src.w + radius || syCenter < -radius || syCenter >= src.h + radius) continue;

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
      const di = (dy * cellW + dx) * 4;
      rgba[di] = Math.min(255, Math.round(pr / pa));
      rgba[di + 1] = Math.min(255, Math.round(pg / pa));
      rgba[di + 2] = Math.min(255, Math.round(pb / pa));
      rgba[di + 3] = Math.min(255, Math.round(a * 255));
    }
  }
  return { w: cellW, h: cellH, rgba };
}

function logCells(label, atlas, atlasW, cellW, cellH, count) {
  for (let c = 0; c < count; c++) {
    let x0 = cellW, x1 = -1, y0 = cellH, y1 = -1;
    for (let y = 0; y < cellH; y++) {
      for (let x = 0; x < cellW; x++) {
        if (atlas[(y * atlasW + c * cellW + x) * 4 + 3] > 20) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    const warn = x0 <= 2 || x1 >= cellW - 3 || y0 <= 2 || y1 >= cellH - 3 ? ' !!EDGE' : '';
    console.log(`${label}[${c}]: x=${x0}..${x1} (w=${x1 - x0 + 1}) y=${y0}..${y1} (h=${y1 - y0 + 1})${warn}`);
  }
}

function packSheet(outPath, label, frames, cellW, cellH) {
  const atlasW = cellW * frames.length;
  const atlas = Buffer.alloc(atlasW * cellH * 4);
  for (let i = 0; i < frames.length; i++) {
    blitExact(atlas, atlasW, cellW, cellH, i, frames[i], 0, 0, 0, 0);
  }
  logCells(label, atlas, atlasW, cellW, cellH, frames.length);
  writePng(outPath, atlasW, cellH, atlas);
}

// 1) Key white background + only true background enclosed holes
const rawStand = keyWhiteFrame(
  'vic_stand',
  1024,
  1024,
  (isl) =>
    (isl.y0 >= 370 && isl.y1 <= 535 && ((isl.x0 >= 395 && isl.x1 <= 455) || (isl.x0 >= 570 && isl.x1 <= 630))) ||
    (isl.y0 >= 570 && isl.y1 <= 595 && ((isl.x0 >= 370 && isl.x1 <= 382) || (isl.x0 >= 642 && isl.x1 <= 654)))
);
const rawSalute = keyWhiteFrame('vic_salute', 1024, 1024, () => false);
const rawClasp = keyWhiteFrame(
  'vic_clasp',
  1024,
  1024,
  (isl) => isl.x0 >= 375 && isl.x1 <= 438 && isl.y0 >= 242 && isl.y1 <= 308 && isl.area > 500
);
const rawYattaV = keyWhiteFrame(
  'vic_yatta_v',
  1024,
  1024,
  (isl) =>
    isl.y0 >= 295 &&
    isl.y1 <= 345 &&
    ((isl.x0 >= 442 && isl.x1 <= 485) || (isl.x0 >= 538 && isl.x1 <= 582)) &&
    isl.area > 300
);
const rawYattaTuck = keyWhiteFrame(
  'vic_yatta_tuck',
  1024,
  1024,
  (isl) =>
    isl.y0 >= 298 &&
    isl.y1 <= 375 &&
    ((isl.x0 >= 432 && isl.x1 <= 482) || (isl.x0 >= 542 && isl.x1 <= 592)) &&
    isl.area > 500
);

// 2) Render each pose into standardized 384x400 (192x200 logical @ 2x) cells aligned to PX=192, GROUND_Y2=374
const CW = 384, CH = 400, PX = 192, GROUND_Y2 = 374;

const cellStand = renderCell(rawStand, 0.356, 512, 1002, PX, GROUND_Y2, CW, CH);
const cellSalute = renderCell(rawSalute, 0.362, 512, 980, PX, GROUND_Y2, CW, CH);
const cellClasp = renderCell(rawClasp, 0.358, 504, 966, PX, GROUND_Y2, CW, CH);
// Jumping poses lifted into celebration arc (no ground clipping, clean headroom)
const cellYattaV = renderCell(rawYattaV, 0.350, 512, 974, PX, 344, CW, CH);
const cellYattaTuck = renderCell(rawYattaTuck, 0.342, 512, 932, PX, 322, CW, CH);

// Existing pixel-exact crouch-down[0] & idle[0] for seamless Match Flow transitions
const cdBuf = fs.readFileSync('.playwright-cli/raw/lorena_cd.rgba');
const cellCd0 = cropRgba(cdBuf, 768, 0, 0, CW, CH);
const idleBuf = fs.readFileSync('.playwright-cli/raw/lorena_idle_sheet.rgba');
const cellIdle0 = cropRgba(idleBuf, 1536, 0, 0, CW, CH);

// 3) Pack all 5 Match Flow sprite sheets
packSheet(
  'public/assets/animations/lorena/intro.png',
  'intro',
  [cellSalute, cellSalute, cellStand, cellStand, cellCd0, cellIdle0],
  CW,
  CH
);
packSheet(
  'public/assets/animations/lorena/victory.png',
  'victory',
  [cellStand, cellClasp, cellYattaV, cellYattaTuck, cellYattaV, cellClasp, cellYattaV, cellYattaTuck],
  CW,
  CH
);
packSheet(
  'public/assets/animations/lorena/victory-intro.png',
  'victoryIntro',
  [cellClasp, cellYattaV, cellYattaTuck, cellYattaV],
  CW,
  CH
);
packSheet(
  'public/assets/animations/lorena/victory-action.png',
  'victoryAction',
  [cellClasp, cellStand, cellStand, cellSalute],
  CW,
  CH
);
packSheet(
  'public/assets/animations/lorena/victory-hold.png',
  'victoryHold',
  [cellSalute, cellSalute],
  CW,
  CH
);

// 4) Export 3x2 dark-slate checkerboard inspection grid comparing idle0 + all 5 new poses
const COLS = 3, ROWS = 2;
const gw = COLS * CW, gh = ROWS * CH;
const grid = Buffer.alloc(gw * gh * 4);
const slots = [cellIdle0, cellStand, cellSalute, cellClasp, cellYattaV, cellYattaTuck];

for (let gy = 0; gy < gh; gy++) {
  const row = Math.floor(gy / CH);
  const cy = gy % CH;
  for (let gx = 0; gx < gw; gx++) {
    const col = Math.floor(gx / CW);
    const cx = gx % CW;
    const slot = slots[row * COLS + col];
    const checker = ((gx >> 4) + (gy >> 4)) & 1;
    let br = checker ? 42 : 30;
    let bg = checker ? 48 : 35;
    let bb = checker ? 58 : 44;
    if (cx === PX) { br = 48; bg = 82; bb = 96; }
    if (cy === 368) { br = 120; bg = 86; bb = 38; }
    if (cy === GROUND_Y2) { br = 140; bg = 64; bb = 64; }
    if (cx === 0 || cy === 0) { br = 90; bg = 100; bb = 120; }

    const si = (cy * CW + cx) * 4;
    const r = slot.rgba[si];
    const g = slot.rgba[si + 1];
    const b = slot.rgba[si + 2];
    const a = slot.rgba[si + 3] / 255;

    const di = (gy * gw + gx) * 4;
    grid[di] = Math.round(br * (1 - a) + r * a);
    grid[di + 1] = Math.round(bg * (1 - a) + g * a);
    grid[di + 2] = Math.round(bb * (1 - a) + b * a);
    grid[di + 3] = 255;
  }
}
writePng('.playwright-cli/lorena-intro-victory-grid.png', gw, gh, grid);
console.log('Wrote all 5 Match Flow PNGs and .playwright-cli/lorena-intro-victory-grid.png');
