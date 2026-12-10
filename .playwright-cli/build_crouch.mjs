import fs from 'node:fs';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function readPng(path) {
  const buf = fs.readFileSync(path);
  let offset = 8, w = 0, h = 0, colorType = 0;
  const idat = [];
  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === 'IDAT') {
      idat.push(data);
    }
    offset += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = colorType === 6 ? 4 : 3;
  const stride = w * bpp;
  const rgba = Buffer.alloc(w * h * 4);
  const scan = Buffer.alloc(h * stride);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const rowIn = y * (stride + 1) + 1;
    const rowOut = y * stride;
    for (let i = 0; i < stride; i++) {
      const x = raw[rowIn + i];
      const a = i >= bpp ? scan[rowOut + i - bpp] : 0;
      const b = y > 0 ? scan[rowOut - stride + i] : 0;
      const c = y > 0 && i >= bpp ? scan[rowOut - stride + i - bpp] : 0;
      let v = x;
      if (f === 1) v = (x + a) & 255;
      else if (f === 2) v = (x + b) & 255;
      else if (f === 3) v = (x + ((a + b) >> 1)) & 255;
      else if (f === 4) v = (x + paeth(a, b, c)) & 255;
      scan[rowOut + i] = v;
    }
  }
  if (bpp === 4) {
    scan.copy(rgba);
  } else {
    for (let i = 0, j = 0; i < scan.length; i += 3, j += 4) {
      rgba[j] = scan[i];
      rgba[j + 1] = scan[i + 1];
      rgba[j + 2] = scan[i + 2];
      rgba[j + 3] = 255;
    }
  }
  return { w, h, data: rgba };
}

function writePng(path, w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) {
    const rowStart = y * (w * 4 + 1);
    raw[rowStart] = 1;
    for (let x = 0; x < w * 4; x++) {
      const cur = rgba[y * w * 4 + x];
      const left = x >= 4 ? rgba[y * w * 4 + x - 4] : 0;
      raw[rowStart + 1 + x] = (cur - left) & 255;
    }
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  fs.writeFileSync(
    path,
    Buffer.concat([
      sig,
      makeChunk('IHDR', ihdr),
      makeChunk('IDAT', compressed),
      makeChunk('IEND', Buffer.alloc(0)),
    ])
  );
}

function removeWhiteBgAndDefringe(img) {
  const { w, h, data } = img;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;

  const isNearWhite = (idx) => {
    const i = idx * 4;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    return min >= 232 && max - min <= 18;
  };

  const push = (x, y) => {
    const idx = y * w + x;
    if (!visited[idx] && isNearWhite(idx)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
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
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    const i = idx * 4;
    data[i] = 0;
    data[i + 1] = 0;
    data[i + 2] = 0;
    data[i + 3] = 0;

    if (x > 0) push(x - 1, y);
    if (x + 1 < w) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y + 1 < h) push(x, y + 1);
  }

  const INK_R = 34, INK_G = 12, INK_B = 24;
  const INK_AVG = (INK_R + INK_G + INK_B) / 3;
  for (let pass = 0; pass < 2; pass++) {
    const prevAlpha = new Uint8Array(w * h);
    for (let idx = 0; idx < w * h; idx++) prevAlpha[idx] = data[idx * 4 + 3];

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const a = prevAlpha[idx];
        if (a === 0) continue;

        let touchesExterior = false;
        for (let dy = -1; dy <= 1 && !touchesExterior; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nIdx = (y + dy) * w + (x + dx);
            if (prevAlpha[nIdx] < (pass === 0 ? 1 : 180)) {
              touchesExterior = true;
              break;
            }
          }
        }
        if (!touchesExterior) continue;

        const i = idx * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const avg = (r + g + b) / 3;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);

        if (avg > 45 && sat < 45) {
          const newA = Math.max(0, Math.min(1, (255 - avg) / (255 - INK_AVG)));
          const finalA = Math.round(newA * 255);
          if (finalA < 10) {
            data[i] = 0;
            data[i + 1] = 0;
            data[i + 2] = 0;
            data[i + 3] = 0;
          } else {
            data[i] = INK_R;
            data[i + 1] = INK_G;
            data[i + 2] = INK_B;
            data[i + 3] = Math.min(a, finalA);
          }
        }
      }
    }
  }
  return img;
}

function sinc(x) {
  if (x === 0) return 1;
  const px = Math.PI * x;
  return Math.sin(px) / px;
}

function lanczos3(x) {
  const ax = Math.abs(x);
  if (ax >= 3) return 0;
  return sinc(x) * sinc(x / 3);
}

function blitScaledLanczos(src, dst, scale, dstOriginX, dstOriginY) {
  let minX = src.w, maxX = -1, minY = src.h, maxY = -1;
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      if (src.data[(y * src.w + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const outX0 = Math.max(0, Math.floor(dstOriginX + minX * scale) - 2);
  const outX1 = Math.min(dst.w - 1, Math.ceil(dstOriginX + maxX * scale) + 2);
  const outY0 = Math.max(0, Math.floor(dstOriginY + minY * scale) - 2);
  const outY1 = Math.min(dst.h - 1, Math.ceil(dstOriginY + maxY * scale) + 2);

  const invScale = 1 / scale;
  const radius = 3 * invScale;

  for (let dy = outY0; dy <= outY1; dy++) {
    const syCenter = (dy + 0.5 - dstOriginY) * invScale - 0.5;
    const sy0 = Math.max(0, Math.floor(syCenter - radius));
    const sy1 = Math.min(src.h - 1, Math.ceil(syCenter + radius));

    for (let dx = outX0; dx <= outX1; dx++) {
      const sxCenter = (dx + 0.5 - dstOriginX) * invScale - 0.5;
      const sx0 = Math.max(0, Math.floor(sxCenter - radius));
      const sx1 = Math.min(src.w - 1, Math.ceil(sxCenter + radius));

      let sumR = 0, sumG = 0, sumB = 0, sumA = 0, sumW = 0;
      for (let sy = sy0; sy <= sy1; sy++) {
        const wy = lanczos3((sy - syCenter) * scale);
        if (wy === 0) continue;
        for (let sx = sx0; sx <= sx1; sx++) {
          const wx = lanczos3((sx - sxCenter) * scale);
          if (wx === 0) continue;
          const w = wx * wy;
          const i = (sy * src.w + sx) * 4;
          const a = src.data[i + 3] / 255;
          sumR += src.data[i] * a * w;
          sumG += src.data[i + 1] * a * w;
          sumB += src.data[i + 2] * a * w;
          sumA += a * w;
          sumW += w;
        }
      }

      if (sumW <= 0) continue;
      const aNorm = Math.max(0, Math.min(1, sumA / sumW));
      const outA = Math.round(aNorm * 255);
      if (outA < 4) continue;
      const r = Math.max(0, Math.min(255, Math.round(sumR / sumA)));
      const g = Math.max(0, Math.min(255, Math.round(sumG / sumA)));
      const b = Math.max(0, Math.min(255, Math.round(sumB / sumA)));
      const o = (dy * dst.w + dx) * 4;
      dst.data[o] = r;
      dst.data[o + 1] = g;
      dst.data[o + 2] = b;
      dst.data[o + 3] = outA;
    }
  }
}

function bboxAlpha(img) {
  let minX = img.w, maxX = -1, minY = img.h, maxY = -1;
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      if (img.data[(y * img.w + x) * 4 + 3] > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, maxX, minY, maxY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function blitOver(src, dst, offX, offY, opacity = 1) {
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const si = (y * src.w + x) * 4;
      const sa = (src.data[si + 3] / 255) * opacity;
      if (sa <= 0) continue;
      const dx = x + offX, dy = y + offY;
      if (dx < 0 || dx >= dst.w || dy < 0 || dy >= dst.h) continue;
      const di = (dy * dst.w + dx) * 4;
      const da = dst.data[di + 3] / 255;
      const outA = sa + da * (1 - sa);
      if (outA <= 0) continue;
      dst.data[di] = Math.round((src.data[si] * sa + dst.data[di] * da * (1 - sa)) / outA);
      dst.data[di + 1] = Math.round((src.data[si + 1] * sa + dst.data[di + 1] * da * (1 - sa)) / outA);
      dst.data[di + 2] = Math.round((src.data[si + 2] * sa + dst.data[di + 2] * da * (1 - sa)) / outA);
      dst.data[di + 3] = Math.round(outA * 255);
    }
  }
}

const raw = readPng('.playwright-cli/crouch_raw.png');
removeWhiteBgAndDefringe(raw);
const rawBox = bboxAlpha(raw);
console.log('Cleaned raw bbox:', rawBox);

const scale = 0.326;
const targetMaxY = 374;
const targetMaxX = 276;
const dstOriginX = targetMaxX - rawBox.maxX * scale;
const dstOriginY = targetMaxY - rawBox.maxY * scale;

const crouchCell = { w: 384, h: 400, data: Buffer.alloc(384 * 400 * 4) };
blitScaledLanczos(raw, crouchCell, scale, dstOriginX, dstOriginY);
const crouchBox = bboxAlpha(crouchCell);
console.log('crouch.png bbox:', crouchBox);

writePng('public/assets/animations/dylan/crouch.png', 384, 400, crouchCell.data);

const jumpLand = readPng('public/assets/animations/dylan/jump-land.png');
const crouchDownSheet = { w: 768, h: 400, data: Buffer.alloc(768 * 400 * 4) };
blitOver(jumpLand, crouchDownSheet, 0, 0);
blitOver(crouchCell, crouchDownSheet, 384, 0);
writePng('public/assets/animations/dylan/crouch-down.png', 768, 400, crouchDownSheet.data);

const checkW = 384 * 3;
const checkH = 400 * 2;
const check = { w: checkW, h: checkH, data: Buffer.alloc(checkW * checkH * 4) };
for (let y = 0; y < checkH; y++) {
  const isTop = y < 400;
  const r = isTop ? 128 : 27, g = isTop ? 128 : 31, b = isTop ? 128 : 48;
  for (let x = 0; x < checkW; x++) {
    const i = (y * checkW + x) * 4;
    check.data[i] = r; check.data[i + 1] = g; check.data[i + 2] = b; check.data[i + 3] = 255;
  }
}
const idleSheet = readPng('public/assets/animations/dylan/idle.png');
const idle0 = { w: 384, h: 400, data: Buffer.alloc(384 * 400 * 4) };
for (let y = 0; y < 400; y++) {
  idleSheet.data.copy(idle0.data, y * 384 * 4, y * idleSheet.w * 4, y * idleSheet.w * 4 + 384 * 4);
}

blitOver(jumpLand, check, 0, 0);
blitOver(crouchCell, check, 384, 0);
blitOver(jumpLand, check, 768, 0, 0.4);
blitOver(crouchCell, check, 768, 0, 0.85);

blitOver(jumpLand, check, 0, 400);
blitOver(crouchCell, check, 384, 400);
blitOver(idle0, check, 768, 400);

for (let x = 0; x < checkW; x++) {
  for (const gy of [374, 774]) {
    const i = (gy * checkW + x) * 4;
    check.data[i] = 255; check.data[i + 1] = 0; check.data[i + 2] = 255;
  }
}

writePng('.playwright-cli/crouch_check.png', checkW, checkH, check.data);
console.log('Wrote crouch.png, crouch-down.png, and .playwright-cli/crouch_check.png');
