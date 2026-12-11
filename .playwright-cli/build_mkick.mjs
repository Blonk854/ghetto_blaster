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

function padCellBottom(img, dstW, dstH, padTop = 32) {
  const out = new Uint8Array(dstW * dstH * 4);
  const copyW = Math.min(img.width, dstW);
  for (let y = 0; y < img.height; y++) {
    const ty = y + padTop;
    if (ty < 0 || ty >= dstH) continue;
    const srcOff = y * img.width * 4;
    const dstOff = ty * dstW * 4;
    out.set(img.data.subarray(srcOff, srcOff + copyW * 4), dstOff);
  }
  return { width: dstW, height: dstH, data: out };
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

// Cleanly remove the extra floating middle half-leg from generated p4_touchdown
// while preserving both the planted right leg (screen-left) and tucked left knee+sneaker (screen-right).
function cleanTouchdownExtraLeg(img) {
  const { width, height } = img;
  const data = new Uint8Array(img.data);
  const isInk = (x, y) => {
    const o = (y * width + x) * 4;
    return data[o] < 75 && data[o + 1] < 55 && data[o + 2] < 65;
  };
  const isWhite = (x, y) => {
    const o = (y * width + x) * 4;
    return Math.min(data[o], data[o + 1], data[o + 2]) >= 225;
  };
  const setWhite = (x, y) => {
    const o = (y * width + x) * 4;
    data[o] = 255; data[o + 1] = 255; data[o + 2] = 255; data[o + 3] = 255;
  };

  for (let y = 634; y <= 980; y++) {
    // 1. Find where the gap between left thigh and floating leg starts (or x=418 below y=760)
    let xStart = y >= 800 ? 418 : 435;
    if (y <= 765) {
      let foundGap = false;
      for (let x = 440; x <= 530; x++) {
        if (isWhite(x, y)) {
          foundGap = true;
          while (x <= 540 && isWhite(x, y)) x++;
          xStart = x;
          break;
        }
      }
      if (!foundGap && y < 652) xStart = 480;
    }

    // 2. Determine right bound xEnd:
    //    - Rows 634..649: above the tucked sneaker opening; the floating knee/crotch seam ends cleanly before x=522.
    //    - Rows 650..832: locate the left dark #220C18 outline of the upper-right tucked sneaker (or cap safely at 540).
    let xEnd = y < 650 ? 521 : (y <= 832 ? 540 : 685);
    if (y >= 650 && y <= 832) {
      let searchFrom = Math.max(xStart + 10, 498);
      for (let x = searchFrom; x <= 610; x++) {
        if (isInk(x, y)) {
          // Verify there is white/cream sneaker interior right after this ink stroke
          let hasSneakerAfter = false;
          for (let dx = 3; dx <= 16; dx++) {
            const o = (y * width + x + dx) * 4;
            if (data[o] > 180 && data[o + 1] > 170) { hasSneakerAfter = true; break; }
          }
          if (hasSneakerAfter) {
            xEnd = x - 1; // keep the dark #220C18 outline of the tucked sneaker intact!
            break;
          }
        }
      }
    }

    for (let x = xStart; x <= xEnd; x++) {
      setWhite(x, y);
    }
  }

  return { width, height, data };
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
const CELL_H = 432; // frameHeight=216 logical * 2x, footPivotY=200 logical -> y=400, ground=406 at 2x
const GROUND_2X = 406;

const idleSheet = readPng('public/assets/animations/dylan/idle.png');
const idle0 = padCellBottom(cropCell(idleSheet, 0, 0, 384, 400), CELL_W, CELL_H, 32);

const crouchSheet = readPng('public/assets/animations/dylan/crouch.png');
const cell5 = padCellBottom(cropCell(crouchSheet, 0, 0, 384, 400), CELL_W, CELL_H, 32);

const landSheet = readPng('public/assets/animations/dylan/jump-land.png');
const cell6 = padCellBottom(cropCell(landSheet, 0, 0, 384, 400), CELL_W, CELL_H, 32);

const names = ['p0_launch', 'p1_tuck', 'p2_kick', 'p3_recoil', 'p4_touchdown'];
const p0 = removeWhiteBgAndDefringe(readPng('/tmp/mk_p0.png'), names[0]);
const p1 = removeWhiteBgAndDefringe(readPng('/tmp/mk_p1.png'), names[1]);
const p2 = removeWhiteBgAndDefringe(readPng('/tmp/mk_p2.png'), names[2]);
const p3 = removeWhiteBgAndDefringe(readPng('/tmp/mk_p3.png'), names[3], [[570, 665]]);
const p4 = removeWhiteBgAndDefringe(cleanTouchdownExtraLeg(readPng('/tmp/mk_p4.png')), names[4]);
const raws = [p0, p1, p2, p3, p4];

raws.forEach((clean, i) => {
  console.log(`${names[i]} raw bbox:`, getBBox(clean));
});

// Scale factors tuned to preserve Dylan's exact head & torso scale (~340px idle standing)
const scales = [0.388, 0.375, 0.392, 0.356, 0.365];

const genCells = raws.map((clean, i) => {
  const b = getBBox(clean);
  const crop = cropCell(clean, b.minX, b.minY, b.w, b.h);
  const scaled = resizeLanczosPremul(crop, Math.round(b.w * scales[i]), Math.round(b.h * scales[i]));
  const sb = getBBox(scaled);
  let dx, dy;
  if (i === 0) {
    // Coiled hop launch: feet centered around pivot x=192, bottom on ground y=406
    const feet = getBBox(scaled, sb.maxY - 35, sb.maxY);
    const feetCx = (feet.minX + feet.maxX) / 2;
    dx = Math.round(192 - feetCx);
    dy = GROUND_2X - sb.maxY;
  } else if (i === 1) {
    // Airborne tuck ascent: body elevated in air, centered slightly forward of pivot
    dx = Math.round(196 - sb.w * 0.48);
    dy = 30;
  } else if (i === 2) {
    // Active Airborne Side Thrust Kick: torso leaned back over pivot, sneaker extending far right inside 448px cell
    dx = Math.min(CELL_W - 10 - sb.w, 84);
    dy = 18;
  } else if (i === 3) {
    // Airborne recoil tuck: descending slightly forward before touchdown
    dx = Math.round(202 - sb.w * 0.45);
    dy = 42;
  } else {
    // i === 4: Touchdown landing: planted foot anchored near pivot (~182), bottom on ground y=406
    const foot = getBBox(scaled, sb.maxY - 35, sb.maxY);
    const footCx = (foot.minX + foot.maxX) / 2;
    dx = Math.round(182 - footCx);
    dy = GROUND_2X - sb.maxY;
  }
  const cell = placeIntoCell(scaled, CELL_W, CELL_H, dx, dy);
  console.log(`${names[i]} placed ->`, getBBox(cell));
  return cell;
});

const allCells = [...genCells, cell5, cell6];
console.log('p5_squat (crouch) placed ->', getBBox(cell5));
console.log('p6_recover (jumpLand) placed ->', getBBox(cell6));
console.log('p2_kick sneaker right bbox:', getBBox(allCells[2], 120, 260));

// Pack 3136 x 432 (7 frames)
const sheetW = CELL_W * 7, sheetH = CELL_H;
const sheet = new Uint8Array(sheetW * sheetH * 4);
for (let i = 0; i < 7; i++) {
  for (let y = 0; y < CELL_H; y++) {
    const srcOff = y * CELL_W * 4;
    const dstOff = (y * sheetW + i * CELL_W) * 4;
    sheet.set(allCells[i].data.subarray(srcOff, srcOff + CELL_W * 4), dstOff);
  }
}
writePng('public/assets/animations/dylan/medium-kick.png', sheetW, sheetH, sheet);
console.log(`Wrote public/assets/animations/dylan/medium-kick.png (${sheetW}x${sheetH})`);

// Check sheet: 8 cols (idle0 + 7 frames) x 2 rows = 3584 x 864
const chkCols = 8;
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
for (let i = 0; i < 7; i++) {
  blendOver(chk, chkW, allCells[i], CELL_W * (i + 1), 0);
}

// Hitbox preview on col 3 (pose2 active kick): pivot y=400 at 2x
// VISUAL_HITBOX_SCALE = 1.8871
// Tuned a2M hitbox: { x: 24, y: -132, w: 104, h: 48 }
const drawBox = (ox, box, col) => {
  const x1 = Math.round(192 + box.x * 1.8871);
  const x2 = Math.round(192 + (box.x + box.w) * 1.8871);
  const y1 = Math.round(400 + box.y * 1.8871);
  const y2 = Math.round(400 + (box.y + box.h) * 1.8871);
  for (let x = x1; x <= x2; x++) {
    for (const y of [y1, y2]) {
      const o = (y * chkW + ox + x) * 4;
      chk[o] = col[0]; chk[o + 1] = col[1]; chk[o + 2] = col[2];
    }
  }
  for (let y = y1; y <= y2; y++) {
    for (const x of [x1, x2]) {
      const o = (y * chkW + ox + x) * 4;
      chk[o] = col[0]; chk[o + 1] = col[1]; chk[o + 2] = col[2];
    }
  }
};
drawBox(CELL_W * 3, { x: 24, y: -132, w: 104, h: 48 }, [255, 60, 60]);

const pairs = [
  [idle0, allCells[0]],
  [allCells[0], allCells[1]],
  [allCells[1], allCells[2]],
  [allCells[2], allCells[3]],
  [allCells[3], allCells[4]],
  [allCells[4], allCells[5]],
  [allCells[5], allCells[6]],
  [allCells[6], idle0],
];
pairs.forEach(([a, b], idx) => {
  blendOver(chk, chkW, a, CELL_W * idx, CELL_H, [0.4, 0.7, 1.0, 0.45]);
  blendOver(chk, chkW, b, CELL_W * idx, CELL_H, [1.0, 1.0, 1.0, 0.85]);
});

writePng('.playwright-cli/mkick_check.png', chkW, chkH, chk);
console.log('Wrote .playwright-cli/mkick_check.png');
