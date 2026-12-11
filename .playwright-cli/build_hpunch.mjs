import fs from 'node:fs';
import zlib from 'node:zlib';

// ---------- Minimal pure-Node PNG RGBA decoder & encoder ----------
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function readPng(filePath) {
  const buf = fs.readFileSync(filePath);
  let pos = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0;
  const idatChunks = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) {
    throw new Error(`Unsupported PNG format: bitDepth=${bitDepth}, colorType=${colorType} (${filePath})`);
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const recon = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const srcOff = y * (stride + 1) + 1;
    const dstOff = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[srcOff + x];
      const a = x >= bpp ? recon[dstOff + x - bpp] : 0;
      const b = y > 0 ? recon[dstOff - stride + x] : 0;
      const c = x >= bpp && y > 0 ? recon[dstOff - stride + x - bpp] : 0;
      let out = val;
      if (filter === 1) out = (val + a) & 0xff;
      else if (filter === 2) out = (val + b) & 0xff;
      else if (filter === 3) out = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) out = (val + paeth(a, b, c)) & 0xff;
      recon[dstOff + x] = out;
    }
  }
  const rgba = new Uint8Array(width * height * 4);
  if (bpp === 4) {
    rgba.set(recon);
  } else {
    for (let i = 0, j = 0; i < recon.length; i += 3, j += 4) {
      rgba[j] = recon[i];
      rgba[j + 1] = recon[i + 1];
      rgba[j + 2] = recon[i + 2];
      rgba[j + 3] = 255;
    }
  }
  return { width, height, data: rgba };
}

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}
function writePng(filePath, width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  fs.writeFileSync(filePath, Buffer.concat([sig, makeChunk('IHDR', ihdr), makeChunk('IDAT', idat), makeChunk('IEND', Buffer.alloc(0))]));
}

// ---------- Helpers ----------
function cropCell(img, cx, cy, cw, ch) {
  const out = new Uint8Array(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    const srcOff = ((cy + y) * img.width + cx) * 4;
    out.set(img.data.subarray(srcOff, srcOff + cw * 4), y * cw * 4);
  }
  return { width: cw, height: ch, data: out };
}

function padCell(img, dstW, dstH) {
  const out = new Uint8Array(dstW * dstH * 4);
  const copyW = Math.min(img.width, dstW);
  const copyH = Math.min(img.height, dstH);
  for (let y = 0; y < copyH; y++) {
    const srcOff = y * img.width * 4;
    const dstOff = y * dstW * 4;
    out.set(img.data.subarray(srcOff, srcOff + copyW * 4), dstOff);
  }
  return { width: dstW, height: dstH, data: out };
}

function shiftCellX(img, shiftX) {
  const { width, height, data } = img;
  const out = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tx = x + shiftX;
      if (tx < 0 || tx >= width) continue;
      const so = (y * width + x) * 4;
      const to = (y * width + tx) * 4;
      out[to] = data[so];
      out[to + 1] = data[so + 1];
      out[to + 2] = data[so + 2];
      out[to + 3] = data[so + 3];
    }
  }
  return { width, height, data: out };
}

function getBBox(img, yStart = 0, yEnd = img.height - 1, alphaThresh = 16) {
  let minX = img.width, maxX = -1, minY = img.height, maxY = -1;
  for (let y = Math.max(0, yStart); y <= Math.min(img.height - 1, yEnd); y++) {
    for (let x = 0; x < img.width; x++) {
      if (img.data[(y * img.width + x) * 4 + 3] >= alphaThresh) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, maxX, minY, maxY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function removeWhiteBgAndDefringe(img, label, extraSeeds = []) {
  const { width, height } = img;
  const data = new Uint8Array(img.data);
  const bg = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let qHead = 0, qTail = 0;

  function isWhiteBg(idx) {
    const o = idx * 4;
    const r = data[o], g = data[o + 1], b = data[o + 2];
    const mn = Math.min(r, g, b);
    const mx = Math.max(r, g, b);
    return mn >= 232 && (mx - mn) <= 18;
  }

  for (const [sx, sy] of extraSeeds) {
    const idx = sy * width + sx;
    if (!bg[idx] && isWhiteBg(idx)) { bg[idx] = 1; queue[qTail++] = idx; }
  }
  for (let x = 0; x < width; x++) {
    for (const y of [0, height - 1]) {
      const idx = y * width + x;
      if (!bg[idx] && isWhiteBg(idx)) { bg[idx] = 1; queue[qTail++] = idx; }
    }
  }
  for (let y = 0; y < height; y++) {
    for (const x of [0, width - 1]) {
      const idx = y * width + x;
      if (!bg[idx] && isWhiteBg(idx)) { bg[idx] = 1; queue[qTail++] = idx; }
    }
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % width;
    const y = (idx - x) / width;
    if (x > 0 && !bg[idx - 1] && isWhiteBg(idx - 1)) { bg[idx - 1] = 1; queue[qTail++] = idx - 1; }
    if (x + 1 < width && !bg[idx + 1] && isWhiteBg(idx + 1)) { bg[idx + 1] = 1; queue[qTail++] = idx + 1; }
    if (y > 0 && !bg[idx - width] && isWhiteBg(idx - width)) { bg[idx - width] = 1; queue[qTail++] = idx - width; }
    if (y + 1 < height && !bg[idx + width] && isWhiteBg(idx + width)) { bg[idx + width] = 1; queue[qTail++] = idx + width; }
  }

  for (let i = 0; i < width * height; i++) {
    if (bg[i]) {
      const o = i * 4;
      data[o] = 0; data[o + 1] = 0; data[o + 2] = 0; data[o + 3] = 0;
    }
  }

  const vis = new Uint8Array(width * height);
  const whiteRegions = [];
  for (let i = 0; i < width * height; i++) {
    if (bg[i] || vis[i]) continue;
    const o = i * 4;
    const mn = Math.min(data[o], data[o + 1], data[o + 2]);
    const mx = Math.max(data[o], data[o + 1], data[o + 2]);
    if (mn >= 246 && (mx - mn) <= 6) {
      let head = 0, tail = 0;
      const comp = [];
      vis[i] = 1;
      queue[tail++] = i;
      let minX = width, maxX = -1, minY = height, maxY = -1;
      while (head < tail) {
        const cur = queue[head++];
        comp.push(cur);
        const cx = cur % width, cy = (cur - cx) / width;
        if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
        const nbs = [];
        if (cx > 0) nbs.push(cur - 1);
        if (cx + 1 < width) nbs.push(cur + 1);
        if (cy > 0) nbs.push(cur - width);
        if (cy + 1 < height) nbs.push(cur + width);
        for (const nb of nbs) {
          if (bg[nb] || vis[nb]) continue;
          const no = nb * 4;
          const nmn = Math.min(data[no], data[no + 1], data[no + 2]);
          const nmx = Math.max(data[no], data[no + 1], data[no + 2]);
          if (nmn >= 246 && (nmx - nmn) <= 6) { vis[nb] = 1; queue[tail++] = nb; }
        }
      }
      if (comp.length >= 40) {
        whiteRegions.push({ count: comp.length, minX, maxX, minY, maxY });
      }
    }
  }
  console.log(`[${label}] interior pure-white regions (>=40px):`, whiteRegions);

  const OR = 34, OG = 12, OB = 24;
  for (let pass = 0; pass < 2; pass++) {
    const snap = new Uint8Array(data);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const o = idx * 4;
        if (snap[o + 3] === 0) continue;
        const hasTransNb =
          snap[(idx - 1) * 4 + 3] < 64 ||
          snap[(idx + 1) * 4 + 3] < 64 ||
          snap[(idx - width) * 4 + 3] < 64 ||
          snap[(idx + width) * 4 + 3] < 64;
        if (!hasTransNb) continue;

        const r = snap[o], g = snap[o + 1], b = snap[o + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);

        if (sat <= 40 && lum > 110) {
          if (lum >= 220) {
            data[o] = 0; data[o + 1] = 0; data[o + 2] = 0; data[o + 3] = 0;
          } else {
            const alpha = Math.max(0, Math.min(1, (235 - lum) / (235 - 30)));
            data[o] = OR;
            data[o + 1] = OG;
            data[o + 2] = OB;
            data[o + 3] = Math.round(alpha * snap[o + 3]);
          }
        }
      }
    }
  }

  return { width, height, data };
}

function lanczos3(x) {
  if (x === 0) return 1;
  if (Math.abs(x) >= 3) return 0;
  const px = Math.PI * x;
  return (Math.sin(px) / px) * (Math.sin(px / 3) / (px / 3));
}

function resizeLanczosPremul(src, dstW, dstH) {
  const { width: sw, height: sh, data: sd } = src;
  const tmp = new Float32Array(dstW * sh * 4);
  const scaleX = sw / dstW;
  const supportX = Math.max(1, scaleX) * 3;
  for (let x = 0; x < dstW; x++) {
    const center = (x + 0.5) * scaleX - 0.5;
    const left = Math.max(0, Math.floor(center - supportX));
    const right = Math.min(sw - 1, Math.ceil(center + supportX));
    const weights = [];
    let wSum = 0;
    for (let sx = left; sx <= right; sx++) {
      const w = lanczos3((sx - center) / Math.max(1, scaleX));
      weights.push(w);
      wSum += w;
    }
    for (let y = 0; y < sh; y++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let i = 0, sx = left; sx <= right; sx++, i++) {
        const w = weights[i] / wSum;
        const o = (y * sw + sx) * 4;
        const alpha = sd[o + 3] / 255;
        r += sd[o] * alpha * w;
        g += sd[o + 1] * alpha * w;
        b += sd[o + 2] * alpha * w;
        a += alpha * w;
      }
      const to = (y * dstW + x) * 4;
      tmp[to] = r; tmp[to + 1] = g; tmp[to + 2] = b; tmp[to + 3] = a;
    }
  }
  const out = new Uint8Array(dstW * dstH * 4);
  const scaleY = sh / dstH;
  const supportY = Math.max(1, scaleY) * 3;
  for (let y = 0; y < dstH; y++) {
    const center = (y + 0.5) * scaleY - 0.5;
    const top = Math.max(0, Math.floor(center - supportY));
    const bottom = Math.min(sh - 1, Math.ceil(center + supportY));
    const weights = [];
    let wSum = 0;
    for (let sy = top; sy <= bottom; sy++) {
      const w = lanczos3((sy - center) / Math.max(1, scaleY));
      weights.push(w);
      wSum += w;
    }
    for (let x = 0; x < dstW; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let i = 0, sy = top; sy <= bottom; sy++, i++) {
        const w = weights[i] / wSum;
        const to = (sy * dstW + x) * 4;
        r += tmp[to] * w;
        g += tmp[to + 1] * w;
        b += tmp[to + 2] * w;
        a += tmp[to + 3] * w;
      }
      const oo = (y * dstW + x) * 4;
      const ca = Math.max(0, Math.min(1, a));
      if (ca < 1 / 255) {
        out[oo] = 0; out[oo + 1] = 0; out[oo + 2] = 0; out[oo + 3] = 0;
      } else {
        out[oo] = Math.max(0, Math.min(255, Math.round(r / ca)));
        out[oo + 1] = Math.max(0, Math.min(255, Math.round(g / ca)));
        out[oo + 2] = Math.max(0, Math.min(255, Math.round(b / ca)));
        out[oo + 3] = Math.round(ca * 255);
      }
    }
  }
  return { width: dstW, height: dstH, data: out };
}

function placeIntoCell(scaled, cellW, cellH, dx, dy) {
  const out = new Uint8Array(cellW * cellH * 4);
  for (let y = 0; y < scaled.height; y++) {
    const ty = y + dy;
    if (ty < 0 || ty >= cellH) continue;
    for (let x = 0; x < scaled.width; x++) {
      const tx = x + dx;
      if (tx < 0 || tx >= cellW) continue;
      const so = (y * scaled.width + x) * 4;
      const to = (ty * cellW + tx) * 4;
      out[to] = scaled.data[so];
      out[to + 1] = scaled.data[so + 1];
      out[to + 2] = scaled.data[so + 2];
      out[to + 3] = scaled.data[so + 3];
    }
  }
  return { width: cellW, height: cellH, data: out };
}

function blendOver(dst, dstW, src, ox, oy, tint = null) {
  for (let y = 0; y < src.height; y++) {
    const ty = oy + y;
    for (let x = 0; x < src.width; x++) {
      const tx = ox + x;
      const so = (y * src.width + x) * 4;
      const sa = src.data[so + 3] / 255;
      if (sa <= 0) continue;
      const sr = tint ? Math.round(src.data[so] * tint[0]) : src.data[so];
      const sg = tint ? Math.round(src.data[so + 1] * tint[1]) : src.data[so + 1];
      const sb = tint ? Math.round(src.data[so + 2] * tint[2]) : src.data[so + 2];
      const effA = tint ? sa * tint[3] : sa;
      const to = (ty * dstW + tx) * 4;
      dst[to] = Math.round(sr * effA + dst[to] * (1 - effA));
      dst[to + 1] = Math.round(sg * effA + dst[to + 1] * (1 - effA));
      dst[to + 2] = Math.round(sb * effA + dst[to + 2] * (1 - effA));
      dst[to + 3] = 255;
    }
  }
}

// ---------- Main ----------
const CELL_W = 448; // frameWidth=224 logical * 2x, footPivotX=96 logical -> x=192 at 2x
const CELL_H = 400; // frameHeight=200 logical * 2x, footPivotY=184 logical -> y=368, ground=374 at 2x
const GROUND_2X = 374;

const idleSheet = readPng('public/assets/animations/dylan/idle.png');
const idle0 = padCell(cropCell(idleSheet, 0, 0, 384, 400), CELL_W, CELL_H);
const idleB = getBBox(idle0);
const idleFeet = getBBox(idle0, idleB.maxY - 35, idleB.maxY);
const idleFeetCx = (idleFeet.minX + idleFeet.maxX) / 2;
console.log('idle0 bbox:', idleB, 'feet:', idleFeet, 'feetCx:', idleFeetCx);

// Preserve approved frames 2 (idx 1), 4 (idx 3), 5 (idx 4) from original heavy-punch sheet
const origSheet = readPng('/tmp/heavy_punch_orig.png');
const keptF2Base = cropCell(origSheet, CELL_W * 1, 0, CELL_W, CELL_H);
const keptF4Base = cropCell(origSheet, CELL_W * 3, 0, CELL_W, CELL_H);
const keptF5Base = cropCell(origSheet, CELL_W * 4, 0, CELL_W, CELL_H);

// Clean & scale the 2 new replacement poses: frame 1 (wind-up) and frame 3 (wide-lunge backfist)
const f1Clean = removeWhiteBgAndDefringe(readPng('/tmp/hpunch_f1.png'), 'f1_windup');
const f3Clean = removeWhiteBgAndDefringe(readPng('/tmp/hpunch_f3.png'), 'f3_backfist');

const f1B = getBBox(f1Clean);
const f3B = getBBox(f3Clean);
console.log('f1 raw bbox:', f1B);
console.log('f3 raw bbox:', f3B);

// Frame 1 (coiled stance): scale to 322px tall (crouched wind-up matching Dylan's idle head proportions)
const f1Scale = 322 / f1B.h;
const f1Crop = cropCell(f1Clean, f1B.minX, f1B.minY, f1B.w, f1B.h);
const f1Scaled = resizeLanczosPremul(f1Crop, Math.round(f1B.w * f1Scale), Math.round(f1B.h * f1Scale));
const f1SB = getBBox(f1Scaled);
const f1Feet = getBBox(f1Scaled, f1SB.maxY - 35, f1SB.maxY);
const f1FeetCx = (f1Feet.minX + f1Feet.maxX) / 2;
// Slight forward coil (+8px from idleFeetCx)
const f1Dx = Math.round(idleFeetCx + 8 - f1FeetCx);
const f1Dy = GROUND_2X - f1SB.maxY;
const cell0 = placeIntoCell(f1Scaled, CELL_W, CELL_H, f1Dx, f1Dy);

// Frame 2 (approved back-turn): step forward +20px toward the strike
const cell1 = shiftCellX(keptF2Base, 20);

// Frame 3 (wide-lunge back-turned Spinning Backfist): scale to 326px tall (wide lower lunge matching Dylan's head/torso proportions)
const f3Scale = 326 / f3B.h;
const f3Crop = cropCell(f3Clean, f3B.minX, f3B.minY, f3B.w, f3B.h);
const f3Scaled = resizeLanczosPremul(f3Crop, Math.round(f3B.w * f3Scale), Math.round(f3B.h * f3Scale));
const f3SB = getBBox(f3Scaled);
const f3Feet = getBBox(f3Scaled, f3SB.maxY - 35, f3SB.maxY);
const f3FeetCx = (f3Feet.minX + f3Feet.maxX) / 2;
// Step forward strongly on impact (+40px from idleFeetCx, clamped to leave clean right margin inside 448px cell)
const maxF3Dx = CELL_W - 10 - f3SB.maxX;
const f3Dx = Math.min(maxF3Dx, Math.round(idleFeetCx + 40 - f3FeetCx));
const f3Dy = GROUND_2X - f3SB.maxY;
const cell2 = placeIntoCell(f3Scaled, CELL_W, CELL_H, f3Dx, f3Dy);

// Frame 4 (approved follow-through): step slightly back (+16px forward of original, mid-way back to ready)
const cell3 = shiftCellX(keptF4Base, 16);

// Frame 5 (approved ready guard): planted cleanly back at ready pivot (0 shift)
const cell4 = keptF5Base;

const cells = [cell0, cell1, cell2, cell3, cell4];
cells.forEach((c, idx) => {
  const cb = getBBox(c);
  const cFeet = getBBox(c, GROUND_2X - 35, GROUND_2X);
  console.log(`FINAL frame ${idx}:`, cb, 'feet:', cFeet, 'rightMargin:', CELL_W - 1 - cb.maxX);
});

// Check arm tip Y on pose 2 (cell2, x > 320)
const f3ArmTip = getBBox({
  width: CELL_W,
  height: CELL_H,
  data: (() => {
    const sub = new Uint8Array(cell2.data);
    for (let y = 0; y < CELL_H; y++) {
      for (let x = 0; x < 320; x++) sub[(y * CELL_W + x) * 4 + 3] = 0;
    }
    return sub;
  })(),
});
console.log('cell2 backfist armTip bbox:', f3ArmTip);

// Pack 2240 x 400 = [cell0, cell1, cell2, cell3, cell4]
const sheetW = CELL_W * 5, sheetH = CELL_H;
const sheet = new Uint8Array(sheetW * sheetH * 4);
for (let i = 0; i < 5; i++) {
  for (let y = 0; y < CELL_H; y++) {
    const srcOff = y * CELL_W * 4;
    const dstOff = (y * sheetW + i * CELL_W) * 4;
    sheet.set(cells[i].data.subarray(srcOff, srcOff + CELL_W * 4), dstOff);
  }
}
writePng('public/assets/animations/dylan/heavy-punch.png', sheetW, sheetH, sheet);
console.log(`Wrote public/assets/animations/dylan/heavy-punch.png (${sheetW}x${sheetH})`);

// Build visual inspection sheet: 6 cols (idle0 + 5 frames) x 2 rows = 2688 x 800
const chkCols = 6;
const chkW = CELL_W * chkCols, chkH = CELL_H * 2;
const chk = new Uint8Array(chkW * chkH * 4);
for (let y = 0; y < chkH; y++) {
  const isTop = y < CELL_H;
  const r = isTop ? 136 : 27, g = isTop ? 136 : 31, b = isTop ? 148 : 48;
  for (let x = 0; x < chkW; x++) {
    const o = (y * chkW + x) * 4;
    chk[o] = r; chk[o + 1] = g; chk[o + 2] = b; chk[o + 3] = 255;
  }
}
for (let row = 0; row < 2; row++) {
  const oy = row * CELL_H;
  for (let col = 0; col < chkCols; col++) {
    const ox = col * CELL_W;
    for (let x = ox; x < ox + CELL_W; x++) {
      const o = ((oy + GROUND_2X) * chkW + x) * 4;
      chk[o] = 255; chk[o + 1] = 0; chk[o + 2] = 200;
    }
    for (let y = oy; y < oy + CELL_H; y++) {
      const o = (y * chkW + ox + 192) * 4;
      chk[o] = 0; chk[o + 1] = 210; chk[o + 2] = 255;
    }
    if (col > 0) {
      for (let y = oy; y < oy + CELL_H; y++) {
        const o = (y * chkW + ox) * 4;
        chk[o] = 60; chk[o + 1] = 60; chk[o + 2] = 70;
      }
    }
  }
}

blendOver(chk, chkW, idle0, 0, 0);
for (let i = 0; i < 5; i++) {
  blendOver(chk, chkW, cells[i], CELL_W * (i + 1), 0);
}

// Draw tuned a1H hitbox ({ x: 32, y: -138, w: 96, h: 48 })
// scale = 1.24, renderScale = 1.17 -> world-to-2x = (1.17 / 1.24) * 2 = 1.8871
const S = (1.17 / 1.24) * 2;
const hb = { x: 32, y: -138, w: 96, h: 48 };
const hbX1 = Math.round(192 + hb.x * S);
const hbX2 = Math.round(192 + (hb.x + hb.w) * S);
const hbY1 = Math.round(368 + hb.y * S);
const hbY2 = Math.round(368 + (hb.y + hb.h) * S);
console.log('Hitbox 2x preview:', { hbX1, hbX2, hbY1, hbY2 });
for (let x = hbX1; x <= hbX2; x++) {
  for (const y of [hbY1, hbY2]) {
    const o = (y * chkW + CELL_W * 3 + x) * 4;
    chk[o] = 255; chk[o + 1] = 60; chk[o + 2] = 60;
  }
}
for (let y = hbY1; y <= hbY2; y++) {
  for (const x of [hbX1, hbX2]) {
    const o = (y * chkW + CELL_W * 3 + x) * 4;
    chk[o] = 255; chk[o + 1] = 60; chk[o + 2] = 60;
  }
}

const pairs = [
  [idle0, cells[0]],
  [cells[0], cells[1]],
  [cells[1], cells[2]],
  [cells[2], cells[3]],
  [cells[3], cells[4]],
  [cells[4], idle0],
];
pairs.forEach(([a, b], idx) => {
  blendOver(chk, chkW, a, CELL_W * idx, CELL_H, [0.4, 0.7, 1.0, 0.45]);
  blendOver(chk, chkW, b, CELL_W * idx, CELL_H, [1.0, 1.0, 1.0, 0.85]);
});

writePng('.playwright-cli/hpunch_check.png', chkW, chkH, chk);
console.log('Wrote .playwright-cli/hpunch_check.png');
