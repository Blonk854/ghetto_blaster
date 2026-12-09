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

function blitScaledRot(atlas, atlasW, cellW, cellH, cellIdx, src, scale, anchorSrcX, anchorSrcY, dstX, dstY, angleRad = 0) {
  const cellX0 = cellIdx * cellW;
  const inv = 1 / scale;
  const cos = Math.cos(-angleRad);
  const sin = Math.sin(-angleRad);
  const radius = Math.max(0.5, inv * 0.55);
  const taps = 3;

  for (let dy = 0; dy < cellH; dy++) {
    const oyBase = dy - dstY;
    for (let dx = 0; dx < cellW; dx++) {
      const oxBase = dx - dstX;
      const sxCenter = anchorSrcX + (oxBase * cos - oyBase * sin) * inv;
      const syCenter = anchorSrcY + (oxBase * sin + oyBase * cos) * inv;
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
      const di = (dy * atlasW + cellX0 + dx) * 4;
      atlas[di] = Math.min(255, Math.round(pr / pa));
      atlas[di + 1] = Math.min(255, Math.round(pg / pa));
      atlas[di + 2] = Math.min(255, Math.round(pb / pa));
      atlas[di + 3] = Math.min(255, Math.round(a * 255));
    }
  }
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

const hitBody = keyWhiteFrame('hit_body', 1024, 1024, () => false);
const hitFace = keyWhiteFrame('hit_face', 1024, 1024, () => false);
const kdTumble = keyWhiteFrame(
  'kd_tumble',
  1024,
  1024,
  (isl) => isl.x0 >= 555 && isl.x1 <= 630 && isl.y0 >= 405 && isl.y1 <= 490 && isl.area > 400
);
const kdLegsUp = keyWhiteFrame(
  'kd_legs_up',
  1024,
  1024,
  (isl) => isl.x0 >= 520 && isl.x1 <= 582 && isl.y0 >= 850 && isl.y1 <= 878 && isl.area > 120
);
const kdFlat = keyWhiteFrame(
  'kd_flat',
  1200,
  896,
  (isl) => isl.x0 >= 655 && isl.x1 <= 765 && isl.y0 >= 375 && isl.y1 <= 478 && isl.area > 500
);
const wakeupPush = keyWhiteFrame(
  'wakeup_push',
  1200,
  896,
  (isl) =>
    (isl.x0 >= 795 && isl.x1 <= 900 && isl.y0 >= 550 && isl.y1 <= 775 && isl.area > 1000) ||
    (isl.x0 >= 710 && isl.x1 <= 755 && isl.y0 >= 670 && isl.y1 <= 755 && isl.area > 400)
);

// Load existing crouch-down[0] & crouch-down[1] for smooth wakeup rise
const cdBuf = fs.readFileSync('.playwright-cli/raw/lorena_cd.rgba');
const cd0 = cropRgba(cdBuf, 768, 0, 0, 384, 400);
const cd1 = cropRgba(cdBuf, 768, 384, 0, 384, 400);

// 1) hitstun.png — 2 frames of 192x200 logical -> 384x400 at 2x (footPivot: 96, 184)
const HIT_CW = 384, HIT_CH = 400, HIT_PX = 192, GROUND_Y2 = 374;
const hitAtlasW = HIT_CW * 2;
const hitAtlas = Buffer.alloc(hitAtlasW * HIT_CH * 4);
blitScaledRot(hitAtlas, hitAtlasW, HIT_CW, HIT_CH, 0, hitFace, 0.345, 505, 974, HIT_PX, GROUND_Y2);
blitScaledRot(hitAtlas, hitAtlasW, HIT_CW, HIT_CH, 1, hitBody, 0.340, 508, 972, HIT_PX, GROUND_Y2);
logCells('hitstun', hitAtlas, hitAtlasW, HIT_CW, HIT_CH, 2);
writePng('public/assets/animations/lorena/hitstun.png', hitAtlasW, HIT_CH, hitAtlas);

// 2) knockdown.png — 4 frames of 224x200 logical -> 448x400 at 2x (footPivot: 112, 184)
const KD_CW = 448, KD_CH = 400, KD_PX = 224;
const kdAtlasW = KD_CW * 4;
const kdAtlas = Buffer.alloc(kdAtlasW * KD_CH * 4);
blitScaledRot(kdAtlas, kdAtlasW, KD_CW, KD_CH, 0, kdTumble, 0.305, 512, 915, KD_PX, 326);
blitScaledRot(kdAtlas, kdAtlasW, KD_CW, KD_CH, 1, kdLegsUp, 0.295, 512, 983, KD_PX, 368);
// [2] Supine lower-back settling bounce (~22 deg clockwise tilt, knees dropping toward flat pose)
blitScaledRot(kdAtlas, kdAtlasW, KD_CW, KD_CH, 2, kdLegsUp, 0.295, 480, 740, KD_PX - 12, 282, 0.38);
// [3] Flat supine on floor (resting knocked-down pose)
blitScaledRot(kdAtlas, kdAtlasW, KD_CW, KD_CH, 3, kdFlat, 0.310, 595, 790, KD_PX, 376);
logCells('knockdown', kdAtlas, kdAtlasW, KD_CW, KD_CH, 4);
writePng('public/assets/animations/lorena/knockdown.png', kdAtlasW, KD_CH, kdAtlas);

// 3) wakeup.png — 3 frames of 224x200 logical -> 448x400 at 2x (footPivot: 112, 184)
const WU_CW = 448, WU_CH = 400, WU_PX = 224;
const wuAtlasW = WU_CW * 3;
const wuAtlas = Buffer.alloc(wuAtlasW * WU_CH * 4);
blitScaledRot(wuAtlas, wuAtlasW, WU_CW, WU_CH, 0, wakeupPush, 0.288, 610, 849, WU_PX, GROUND_Y2);
blitExact(wuAtlas, wuAtlasW, WU_CW, WU_CH, 1, cd1, 192, 368, WU_PX, 368);
blitExact(wuAtlas, wuAtlasW, WU_CW, WU_CH, 2, cd0, 192, 368, WU_PX, 368);
logCells('wakeup', wuAtlas, wuAtlasW, WU_CW, WU_CH, 3);
writePng('public/assets/animations/lorena/wakeup.png', wuAtlasW, WU_CH, wuAtlas);

// 4) defeat.png — 2 frames of 224x200 logical -> 448x400 at 2x (footPivot: 112, 184)
const DEF_CW = 448, DEF_CH = 400, DEF_PX = 224;
const defAtlasW = DEF_CW * 2;
const defAtlas = Buffer.alloc(defAtlasW * DEF_CH * 4);
blitScaledRot(defAtlas, defAtlasW, DEF_CW, DEF_CH, 0, kdTumble, 0.305, 512, 915, DEF_PX, 364);
blitScaledRot(defAtlas, defAtlasW, DEF_CW, DEF_CH, 1, kdFlat, 0.310, 595, 790, DEF_PX, 376);
logCells('defeat', defAtlas, defAtlasW, DEF_CW, DEF_CH, 2);
writePng('public/assets/animations/lorena/defeat.png', defAtlasW, DEF_CH, defAtlas);

// Export 3x3 dark-slate checkerboard inspection grid:
// Row 0: [idle0_ref, hitstun0 (face), hitstun1 (body)]
// Row 1: [kd0 (tumble), kd1 (legs up), kd2 (bounce)]
// Row 2: [kd3 (flat), wakeup0 (push), wakeup1 (crouch rise)]
const idle0 = fs.readFileSync('.playwright-cli/raw/lorena_idle0.rgba');
const G_CW = 448, G_CH = 400;
const COLS = 3, ROWS = 3;
const gw = COLS * G_CW, gh = ROWS * G_CH;
const grid = Buffer.alloc(gw * gh * 4);

const cells = [
  { kind: 'ref', buf: idle0, w: 384 },
  { kind: 'atlas', buf: hitAtlas, aw: hitAtlasW, cw: HIT_CW, idx: 0 },
  { kind: 'atlas', buf: hitAtlas, aw: hitAtlasW, cw: HIT_CW, idx: 1 },
  { kind: 'atlas', buf: kdAtlas, aw: kdAtlasW, cw: KD_CW, idx: 0 },
  { kind: 'atlas', buf: kdAtlas, aw: kdAtlasW, cw: KD_CW, idx: 1 },
  { kind: 'atlas', buf: kdAtlas, aw: kdAtlasW, cw: KD_CW, idx: 2 },
  { kind: 'atlas', buf: kdAtlas, aw: kdAtlasW, cw: KD_CW, idx: 3 },
  { kind: 'atlas', buf: wuAtlas, aw: wuAtlasW, cw: WU_CW, idx: 0 },
  { kind: 'atlas', buf: wuAtlas, aw: wuAtlasW, cw: WU_CW, idx: 1 },
];

for (let gy = 0; gy < gh; gy++) {
  const row = Math.floor(gy / G_CH);
  const cy = gy % G_CH;
  for (let gx = 0; gx < gw; gx++) {
    const col = Math.floor(gx / G_CW);
    const cx = gx % G_CW;
    const slot = cells[row * COLS + col];
    const checker = ((gx >> 4) + (gy >> 4)) & 1;
    let br = checker ? 42 : 30;
    let bg = checker ? 48 : 35;
    let bb = checker ? 58 : 44;
    if (cx === G_CW / 2) { br = 48; bg = 82; bb = 96; }
    if (cy === 368) { br = 120; bg = 86; bb = 38; }
    if (cy === GROUND_Y2) { br = 140; bg = 64; bb = 64; }
    if (cx === 0 || cy === 0) { br = 90; bg = 100; bb = 120; }

    let r = 0, g = 0, b = 0, a = 0;
    if (slot.kind === 'ref') {
      const rx = cx - (G_CW - slot.w) / 2;
      if (rx >= 0 && rx < slot.w) {
        const si = (cy * slot.w + rx) * 4;
        r = slot.buf[si]; g = slot.buf[si + 1]; b = slot.buf[si + 2]; a = slot.buf[si + 3] / 255;
      }
    } else {
      const rx = cx - (G_CW - slot.cw) / 2;
      if (rx >= 0 && rx < slot.cw) {
        const si = (cy * slot.aw + slot.idx * slot.cw + rx) * 4;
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
writePng('.playwright-cli/lorena-hit-kd-grid.png', gw, gh, grid);
console.log('Wrote .playwright-cli/lorena-hit-kd-grid.png');
