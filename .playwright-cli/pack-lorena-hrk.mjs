import fs from 'node:fs';
import zlib from 'node:zlib';

const W = 1024;
const H = 1024;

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
 * Chroma-keys pure #FFFFFF white background via 4-border BFS + enclosed-hole
 * clearing predicate, then applies dual-mode edge un-matting (dark ink #261622 for
 * neutral outlines/speed-lines, sky-blue #5FA8E8 for blue lightning-kick blur rims).
 */
function keyWhiteFrame(name, shouldClearHole) {
  const src = Buffer.from(fs.readFileSync(`.playwright-cli/raw/hrk_${name}.rgba`));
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

  // Detect enclosed pure-white islands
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
  console.log(
    `[${name}] cleared ${cleared.length}/${islands.length}:`,
    cleared.join(', ')
  );

  // Dual-mode 3-pass edge un-matting against #FFFFFF
  const INK_R = 38, INK_G = 22, INK_B = 34;
  const inkLum = lum(INK_R, INK_G, INK_B);
  const SKY_R = 95, SKY_G = 168, SKY_B = 232;
  const skyLum = lum(SKY_R, SKY_G, SKY_B);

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
        const r = src[i], g = src[i + 1], b = src[i + 2];
        const mn = Math.min(r, g, b), mx = Math.max(r, g, b);
        const sat = mx - mn;
        const L = lum(r, g, b);
        if (sat <= 22 && L > 75) {
          if (L >= 240) {
            alpha[idx] = 0;
          } else {
            const cov = Math.max(0, Math.min(1, (255 - L) / (255 - inkLum)));
            const na = Math.round(cov * 255);
            if (na < alpha[idx]) alpha[idx] = na;
            src[i] = INK_R;
            src[i + 1] = INK_G;
            src[i + 2] = INK_B;
          }
        } else if (b - r >= 12 && L > skyLum + 10) {
          const cov = Math.max(0, Math.min(1, (255 - r) / (255 - SKY_R)));
          const na = Math.round(cov * 255);
          if (na < 18) {
            alpha[idx] = 0;
          } else if (na < alpha[idx]) {
            alpha[idx] = na;
            src[i] = Math.max(0, Math.min(255, Math.round((r - (1 - cov) * 255) / cov)));
            src[i + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - cov) * 255) / cov)));
            src[i + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - cov) * 255) / cov)));
          }
        }
      }
    }
  }

  for (let p = 0; p < W * H; p++) {
    src[p * 4 + 3] = alpha[p];
    if (alpha[p] === 0) src[p * 4] = src[p * 4 + 1] = src[p * 4 + 2] = 0;
  }
  return src;
}

// Common enclosed white body triangles across Lorena's standing kick pose:
// 1. Rear forearm-to-neck/ribbon gap (~x=180..300, y=220..340) + tiny ribbon pinhole
// 2. Far armpit-to-waist triangle (~x=390..460, y=340..415)
const isRearArmTriangle = (o) => o.x0 >= 175 && o.x1 <= 305 && o.y0 >= 210 && o.y1 <= 345;
const isFarArmpitTriangle = (o) => o.x0 >= 388 && o.x1 <= 462 && o.y0 >= 315 && o.y1 <= 415;

const k0 = keyWhiteFrame('f0', (o) => {
  if (isRearArmTriangle(o) || isFarArmpitTriangle(o)) return true;
  // Two white wedges trapped between f0's solid high leg, middle ghost leg, and lower ghost leg
  if (o.x0 >= 685 && o.x1 <= 800 && o.y0 >= 225 && o.y1 <= 385 && o.area >= 900) return true;
  return false;
});
const k1 = keyWhiteFrame('f1', (o) => {
  if (isRearArmTriangle(o) || isFarArmpitTriangle(o)) return true;
  if (o.x0 >= 220 && o.x1 <= 290 && o.y0 >= 150 && o.y1 <= 260) return true;
  return false;
});
const k2 = keyWhiteFrame('f2', (o) => {
  if (isRearArmTriangle(o) || isFarArmpitTriangle(o)) return true;
  return false;
});
const k3 = keyWhiteFrame('f3', (o) => {
  if (isRearArmTriangle(o) || isFarArmpitTriangle(o)) return true;
  // Tiny gap between black shin blur and far wrist cuff
  if (o.x0 >= 550 && o.x1 <= 575 && o.y0 >= 400 && o.y1 <= 425) return true;
  return false;
});
const k4 = keyWhiteFrame('f4', (o) => {
  if (isRearArmTriangle(o) || isFarArmpitTriangle(o)) return true;
  if (o.x0 >= 720 && o.x1 <= 780 && o.y0 >= 470 && o.y1 <= 490) return true;
  return false;
});
const k6 = keyWhiteFrame('f6', (o) => {
  if (isRearArmTriangle(o) || isFarArmpitTriangle(o)) return true;
  // White triangles trapped between f6's upper solid leg and lower ghost leg
  if (o.x0 >= 615 && o.x1 <= 820 && o.y0 >= 300 && o.y1 <= 415 && o.area >= 500) return true;
  return false;
});

// Soften alpha of ghosted mid-grey trailing leggings so they look genuinely translucent on dark stages!
function ghostifyGreyRegion(buf, maskFn, targetDark = 44) {
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!maskFn(x, y)) continue;
      const i = (y * W + x) * 4;
      if (buf[i + 3] === 0) continue;
      const r = buf[i], g = buf[i + 1], b = buf[i + 2];
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      const L = lum(r, g, b);
      if (sat <= 16 && L >= 95 && L <= 240) {
        const a = Math.max(0.08, Math.min(0.85, (255 - L) / (255 - targetDark)));
        buf[i] = targetDark;
        buf[i + 1] = targetDark + 3;
        buf[i + 2] = targetDark + 9;
        buf[i + 3] = Math.round(buf[i + 3] * a);
      }
    }
  }
}
ghostifyGreyRegion(k0, (x, y) => x >= 475 && x <= 758 && y >= 275 && y <= 515 && y > 475 - (x - 460) * 0.68);
ghostifyGreyRegion(k6, (x, y) => x >= 500 && x <= 758 && y >= 375 && y <= 505 && y > 485 - (x - 460) * 0.45);
ghostifyGreyRegion(k1, (x, y) => x >= 575 && x <= 665 && y >= 480 && y <= 615);

// Exact smooth front-panel mask of canonical k4 (standing body, gold waist sash, FULL magenta front skirt flap, planted leg)
// Verified by scanning right for the LAST magenta/gold pixel of the FRONT panel (before hitting the >=12px black kicking-leg/empty gap)!
const frontSkirtMaxX = new Int32Array(H);
for (let y = 0; y < H; y++) {
  if (y < 325) {
    // Full head, hair buns, raised rear arm, upper qipao & far black sleeve shoulder
    frontSkirtMaxX[y] = 460;
  } else if (y < 372) {
    // Upper torso + far black short sleeve (exclude only the lower tan arm beyond x=440 so we can attach aligned arm cleanly)
    let sleeveRight = 415;
    for (let x = 350; x <= 448; x++) {
      const i = (y * W + x) * 4;
      if (k4[i + 3] < 30) continue;
      const r = k4[i], g = k4[i + 1], b = k4[i + 2];
      // Include torso pink/gold and dark black sleeve, stop before tan skin past x=410
      const isTan = r > 150 && g > 100 && b < 110 && r - b > 60 && x > 406;
      if (!isTan) sleeveRight = x;
    }
    frontSkirtMaxX[y] = sleeveRight;
  } else if (y < 410) {
    // Gold waist sash right curve (x ~ 410..428)
    let sashRight = 412;
    for (let x = 350; x <= 436; x++) {
      const i = (y * W + x) * 4;
      if (k4[i + 3] < 30) continue;
      const r = k4[i], g = k4[i + 1], b = k4[i + 2];
      const isGoldOrPink = (r > 130 && r - b > 35) || (r > 125 && r - g > 35);
      if (isGoldOrPink) sashRight = x + 3;
    }
    frontSkirtMaxX[y] = sashRight;
  } else if (y <= 696) {
    // FULL front magenta/gold skirt flap: scan x=350..448, stop ONLY after 12 consecutive non-pink/non-gold dark/empty pixels past the panel!
    let sawPanel = false;
    let darkRun = 0;
    let panelRight = 418;
    for (let x = 350; x <= 448; x++) {
      const i = (y * W + x) * 4;
      const a = k4[i + 3];
      const r = k4[i], g = k4[i + 1], b = k4[i + 2];
      const isPink = a > 50 && r > 110 && r - g > 28 && b > 50;
      const isGold = a > 50 && r > 130 && g > 100 && b < 135 && r - b > 35;
      if (isPink || isGold) {
        sawPanel = true;
        darkRun = 0;
        panelRight = x + 4; // include crisp outer plum outline!
      } else if (sawPanel) {
        darkRun++;
        if (darkRun >= 12) break;
      }
    }
    frontSkirtMaxX[y] = sawPanel ? panelRight : 418;
  } else {
    // Planted vertical leg & ice-white sneaker
    frontSkirtMaxX[y] = 445;
  }
}

// Verify frontSkirtMaxX is completely continuous with no dropouts across the skirt
console.log(
  'frontSkirtMaxX sample:',
  [380, 400, 420, 450, 500, 550, 600, 640, 670].map((y) => `${y}:${frontSkirtMaxX[y]}`).join(' ')
);

function blendOver(dst, di, sr, sg, sb, sa) {
  if (sa <= 0) return;
  const a = sa / 255;
  const da = dst[di + 3] / 255;
  const outA = a + da * (1 - a);
  if (outA <= 0) return;
  dst[di] = Math.min(255, Math.round((sr * a + dst[di] * da * (1 - a)) / outA));
  dst[di + 1] = Math.min(255, Math.round((sg * a + dst[di + 1] * da * (1 - a)) / outA));
  dst[di + 2] = Math.min(255, Math.round((sb * a + dst[di + 2] * da * (1 - a)) / outA));
  dst[di + 3] = Math.min(255, Math.round(outA * 255));
}

function sampleBilinear(buf, fx, fy) {
  const x0 = Math.floor(fx), y0 = Math.floor(fy);
  if (x0 < 0 || y0 < 0 || x0 + 1 >= W || y0 + 1 >= H) return [0, 0, 0, 0];
  const tx = fx - x0, ty = fy - y0;
  const w00 = (1 - tx) * (1 - ty);
  const w10 = tx * (1 - ty);
  const w01 = (1 - tx) * ty;
  const w11 = tx * ty;
  const i00 = (y0 * W + x0) * 4;
  const i10 = i00 + 4;
  const i01 = i00 + W * 4;
  const i11 = i01 + 4;
  const a00 = (buf[i00 + 3] / 255) * w00;
  const a10 = (buf[i10 + 3] / 255) * w10;
  const a01 = (buf[i01 + 3] / 255) * w01;
  const a11 = (buf[i11 + 3] / 255) * w11;
  const pa = a00 + a10 + a01 + a11;
  if (pa < 0.008) return [0, 0, 0, 0];
  return [
    (buf[i00] * a00 + buf[i10] * a10 + buf[i01] * a01 + buf[i11] * a11) / pa,
    (buf[i00 + 1] * a00 + buf[i10 + 1] * a10 + buf[i01 + 1] * a01 + buf[i11 + 1] * a11) / pa,
    (buf[i00 + 2] * a00 + buf[i10 + 2] * a10 + buf[i01 + 2] * a01 + buf[i11 + 2] * a11) / pa,
    Math.min(255, pa * 255),
  ];
}

function drawCanonicalBackSkirt(dst) {
  for (let y = 478; y <= 650; y++) {
    for (let x = 420; x <= 498; x++) {
      const i = (y * W + x) * 4;
      const a = k4[i + 3];
      if (a === 0) continue;
      blendOver(dst, i, k4[i], k4[i + 1], k4[i + 2], a);
    }
  }
}

function drawCanonicalFrontBody(dst) {
  for (let y = 0; y < H; y++) {
    const maxX = frontSkirtMaxX[y];
    for (let x = 0; x <= maxX; x++) {
      const i = (y * W + x) * 4;
      const a = k4[i + 3];
      if (a === 0) continue;
      blendOver(dst, i, k4[i], k4[i + 1], k4[i + 2], a);
    }
  }
}

// Stamp a clean far arm reaching down-right behind the kicking hip (from k1's natural downward arm!)
function drawTuckedFarArm(dst, angleDeg = 0, shiftX = 0, shiftY = 0) {
  stampRotated(
    dst,
    k1,
    { x0: 392, x1: 562, y0: 272, y1: 448 },
    404,
    296,
    404 + shiftX,
    314 + shiftY,
    angleDeg,
    848 / 899,
    (sx, sy) => {
      if (sx < 400) return false;
      const i = (Math.round(sy) * W + Math.round(sx)) * 4;
      const r = k1[i], g = k1[i + 1], b = k1[i + 2];
      // Exclude magenta/gold qipao torso pixels on left edge
      if (sx < 425 && r > 125 && r - g > 35 && b > 55) return false;
      // Keep entire smooth tan forearm + cuff behind kicking thigh, stopping before thigh dark mass below
      if (sy > 392 + (sx - 405) * 0.44) return false;
      return true;
    }
  );
}

function stampRotated(dst, src, srcBounds, srcCx, srcCy, dstCx, dstCy, angleDeg, scale = 1.0, filterFn = null) {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const invS = 1 / scale;
  const { x0, x1, y0, y1 } = srcBounds;
  let dx0 = W, dx1 = 0, dy0 = H, dy1 = 0;
  for (const [cx, cy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
    const rx = (cx - srcCx) * scale;
    const ry = (cy - srcCy) * scale;
    const px = dstCx + rx * cos - ry * sin;
    const py = dstCy + rx * sin + ry * cos;
    if (px < dx0) dx0 = px;
    if (px > dx1) dx1 = px;
    if (py < dy0) dy0 = py;
    if (py > dy1) dy1 = py;
  }
  const ix0 = Math.max(0, Math.floor(dx0) - 2);
  const ix1 = Math.min(W - 1, Math.ceil(dx1) + 2);
  const iy0 = Math.max(0, Math.floor(dy0) - 2);
  const iy1 = Math.min(H - 1, Math.ceil(dy1) + 2);

  for (let y = iy0; y <= iy1; y++) {
    const ry = (y - dstCy) * invS;
    for (let x = ix0; x <= ix1; x++) {
      const rx = (x - dstCx) * invS;
      const sx = srcCx + rx * cos + ry * sin;
      const sy = srcCy - rx * sin + ry * cos;
      if (sx < x0 || sx > x1 || sy < y0 || sy > y1) continue;
      if (filterFn && !filterFn(sx, sy)) continue;
      const [r, g, b, a] = sampleBilinear(src, sx, sy);
      if (a < 2) continue;
      blendOver(dst, (y * W + x) * 4, r, g, b, a);
    }
  }
}

// --- Build the 7 high-res (1024x1024) canonical-body-aligned frames ---

// Frame 0: High diagonal triple-kick blur (+36° / +20° / +10°) — directly from k0!
const frame0 = Buffer.from(k0);

// Frame 1: Low-retracted blurred thigh (-26°) + 2 floating HIGH-diagonal blue-white comet bursts!
// Canonical k4 body (no stray gold chest curls!) + natural downward far arm behind hip!
const frame1Base = Buffer.alloc(W * H * 4, 0);
drawCanonicalBackSkirt(frame1Base);
drawTuckedFarArm(frame1Base, 6, -4, 4);
stampRotated(
  frame1Base,
  k1,
  { x0: 400, x1: 665, y0: 360, y1: 660 },
  412,
  412,
  412,
  434,
  0,
  848 / 899,
  (sx, sy) => {
    if (sx < 406 && sy > 410) return false;
    if (sy < 382 && sx < 495) return false;
    // Exclude k1's duplicate rear pink skirt panel & dark vertical outline below the retracted thigh
    if (sx < 473 && sy > 504 + Math.max(0, sx - 434) * 0.72) return false;
    return true;
  }
);
drawCanonicalFrontBody(frame1Base);

const frame1 = Buffer.from(frame1Base);
stampRotated(frame1, k1, { x0: 615, x1: 915, y0: 32, y1: 262 }, 765, 148, 742, 218, 0, 0.88);
stampRotated(frame1, k1, { x0: 695, x1: 925, y0: 215, y1: 390 }, 810, 300, 780, 368, 0, 0.84);

// Frame 2: Mid-low diagonal thrust kick (-18° downward-forward, matching Chun-Li Frame 2!)
const frame2 = Buffer.alloc(W * H * 4, 0);
drawCanonicalBackSkirt(frame2);
drawTuckedFarArm(frame2, 12, -6, 6);
stampRotated(
  frame2,
  k2,
  { x0: 416, x1: 915, y0: 190, y1: 525 },
  428,
  442,
  410,
  438,
  36,
  1.0,
  (sx, sy) => {
    if (sx >= 522 && sx <= 628 && sy >= 420 && sy <= 525) {
      const thighBottomY = 485 - (sx - 430) * 0.42;
      if (sy > thighBottomY) return false;
      const i = (Math.round(sy) * W + Math.round(sx)) * 4;
      if (k2[i] > 135 && k2[i] - k2[i + 2] > 40) return false;
    }
    if (sx < 448 && sy < 375) return false;
    if (sx < 432 && sy > 495) return false;
    const i = (Math.round(sy) * W + Math.round(sx)) * 4;
    const r = k2[i], g = k2[i + 1], b = k2[i + 2];
    if (sx < 495 && r > 140 && r - g > 38 && b > 65) return false;
    if (sx < 480 && r > 165 && g > 130 && b < 120 && r - b > 50) return false;
    return true;
  }
);
drawCanonicalFrontBody(frame2);

// Frame 3: High-chambered blurred thigh (+30°) + 2 floating LOW-diagonal comet bursts — directly from k3!
const frame3 = Buffer.from(k3);

// Frame 4: Mid horizontal DOUBLE-kick fan blur (+10° / -3°) — directly from k4!
const frame4 = Buffer.from(k4);

// Frame 5: Exact Capcom SSF2 shared body + retracted downward thigh from Frame 1 + 2 floating HORIZONTAL parallel comet bursts!
const frame5 = Buffer.from(frame1Base);
stampRotated(frame5, k1, { x0: 615, x1: 915, y0: 32, y1: 262 }, 765, 148, 785, 424, 40, 0.78);
stampRotated(frame5, k1, { x0: 695, x1: 925, y0: 215, y1: 390 }, 810, 300, 785, 534, 33, 0.78);

// Frame 6: Low diagonal DOUBLE-kick blur (-25° / -46° downward-forward, matching Chun-Li Frame 6!)
const frame6 = Buffer.alloc(W * H * 4, 0);
drawCanonicalBackSkirt(frame6);
drawTuckedFarArm(frame6, 18, -6, 6);
stampRotated(
  frame6,
  k6,
  { x0: 416, x1: 900, y0: 165, y1: 615 },
  428,
  446,
  412,
  446,
  48,
  0.96,
  (sx, sy) => {
    if (sx >= 542 && sx <= 622 && sy >= 462 && sy <= 525) return false;
    if (sx < 448 && sy < 375) return false;
    if (sx < 495) {
      const i = (Math.round(sy) * W + Math.round(sx)) * 4;
      const r = k6[i], g = k6[i + 1], b = k6[i + 2];
      if (r > 135 && r - g > 38 && b > 65) return false;
      if (sx < 475 && r > 165 && g > 130 && b < 120 && r - b > 50) return false;
    }
    return true;
  }
);
drawCanonicalFrontBody(frame6);

function measureAnchor(buf) {
  let crownY = H, footY = 0, fx0 = W, fx1 = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (buf[(y * W + x) * 4 + 3] < 40) continue;
      if (x >= 210 && x <= 410 && y < 230 && y < crownY) crownY = y;
      if (x >= 250 && x <= 440 && y > 820) {
        if (y > footY) footY = y;
        if (y > 920) {
          if (x < fx0) fx0 = x;
          if (x > fx1) fx1 = x;
        }
      }
    }
  }
  return { crownY, footY, bodyH: footY - crownY + 1, footCx: (fx0 + fx1) * 0.5 };
}

// Target cell: 448 x 432 at 2x (224 x 216 logical, lorenaKickCell, pivot (96, 200) / 2x (192, 400))
const cellW = 448;
const cellH = 432;
const frameCount = 7;
const outW = cellW * frameCount;
const outH = cellH;
const out = Buffer.alloc(outW * outH * 4, 0);

const allFrames = [
  { name: 'f0', buf: frame0, targetH: 355, footY: 405 },
  { name: 'f1', buf: frame1, targetH: 355, footY: 405 },
  { name: 'f2', buf: frame2, targetH: 355, footY: 405 },
  { name: 'f3', buf: frame3, targetH: 355, footY: 405 },
  { name: 'f4', buf: frame4, targetH: 351, footY: 405 },
  { name: 'f5', buf: frame5, targetH: 355, footY: 405 },
  { name: 'f6', buf: frame6, targetH: 351, footY: 405 },
];

for (let fi = 0; fi < allFrames.length; fi++) {
  const { name, buf, targetH, footY: dstFootY } = allFrames[fi];
  const anc = measureAnchor(buf);
  const scale = targetH / anc.bodyH;
  const dstFootCx = 155;
  const ox = dstFootCx - anc.footCx * scale;
  const oy = dstFootY - anc.footY * scale;
  const inv = 1 / scale;

  let bx0 = cellW, bx1 = -1, by0 = cellH, by1 = -1;
  for (let dy = 0; dy < cellH; dy++) {
    const sy0 = (dy - oy) * inv, sy1 = (dy + 1 - oy) * inv;
    if (sy1 <= 0 || sy0 >= H) continue;
    const iy0 = Math.max(0, Math.floor(sy0)), iy1 = Math.min(H - 1, Math.floor(sy1));
    for (let dx = 0; dx < cellW; dx++) {
      const sx0 = (dx - ox) * inv, sx1 = (dx + 1 - ox) * inv;
      if (sx1 <= 0 || sx0 >= W) continue;
      const ix0 = Math.max(0, Math.floor(sx0)), ix1 = Math.min(W - 1, Math.floor(sx1));
      let pr = 0, pg = 0, pb = 0, pa = 0, wt = 0;
      for (let sy = iy0; sy <= iy1; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
        if (wy <= 0) continue;
        for (let sx = ix0; sx <= ix1; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
          if (wx <= 0) continue;
          const wgt = wx * wy;
          const si = (sy * W + sx) * 4;
          const a = buf[si + 3] / 255;
          pr += buf[si] * a * wgt;
          pg += buf[si + 1] * a * wgt;
          pb += buf[si + 2] * a * wgt;
          pa += a * wgt;
          wt += wgt;
        }
      }
      if (wt <= 0 || pa <= 0) continue;
      const outA = pa / wt;
      if (outA < 0.02) continue;
      const di = (dy * outW + fi * cellW + dx) * 4;
      out[di] = Math.min(255, Math.round(pr / pa));
      out[di + 1] = Math.min(255, Math.round(pg / pa));
      out[di + 2] = Math.min(255, Math.round(pb / pa));
      out[di + 3] = Math.min(255, Math.round(outA * 255));
      if (outA > 0.12) {
        if (dx < bx0) bx0 = dx;
        if (dx > bx1) bx1 = dx;
        if (dy < by0) by0 = dy;
        if (dy > by1) by1 = dy;
      }
    }
  }
  console.log(
    `cell[${fi}] ${name}: bbox x=${bx0}..${bx1} y=${by0}..${by1} | logical x=${((bx0 - 192) / 2).toFixed(1)}..${((bx1 - 192) / 2).toFixed(1)} y=${((by0 - 400) / 2).toFixed(1)}..${((by1 - 400) / 2).toFixed(1)}`
  );
}

writePng('public/assets/animations/lorena/hyaku-retsu-kyaku.png', outW, outH, out);

// Render dark checkerboard 4+3 grid preview
const prev = Buffer.alloc(outW * outH * 4);
for (let y = 0; y < outH; y++) {
  for (let x = 0; x < outW; x++) {
    const cx = x % cellW;
    const chk = ((x >> 4) + (y >> 4)) & 1;
    let br = chk ? 22 : 34, bg = chk ? 26 : 40, bb = chk ? 38 : 54;
    if (cx === 0) { br = 70; bg = 82; bb = 110; }
    else if (y === 400 && (cx & 7) < 4) { br = 120; bg = 95; bb = 45; }
    else if (cx === 192 && (y & 7) < 4) { br = 60; bg = 100; bb = 120; }
    const i = (y * outW + x) * 4;
    const a = out[i + 3] / 255;
    prev[i] = Math.round(out[i] * a + br * (1 - a));
    prev[i + 1] = Math.round(out[i + 1] * a + bg * (1 - a));
    prev[i + 2] = Math.round(out[i + 2] * a + bb * (1 - a));
    prev[i + 3] = 255;
  }
}
writePng('.playwright-cli/lorena-hrk-preview.png', outW, outH, prev);

const gridW = cellW * 4, gridH = cellH * 2;
const grid = Buffer.alloc(gridW * gridH * 4, 24);
for (let p = 0; p < gridW * gridH; p++) grid[p * 4 + 3] = 255;
for (let fi = 0; fi < frameCount; fi++) {
  const gx = (fi % 4) * cellW;
  const gy = Math.floor(fi / 4) * cellH;
  for (let y = 0; y < cellH; y++) {
    prev.copy(grid, ((gy + y) * gridW + gx) * 4, (y * outW + fi * cellW) * 4, (y * outW + (fi + 1) * cellW) * 4);
  }
}
writePng('.playwright-cli/lorena-hrk-grid.png', gridW, gridH, grid);
console.log('Done.');
