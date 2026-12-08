import { createCanvas, Image, loadImage } from '@napi-rs/canvas';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

// Run the actual game renderer offscreen, including its raster loading and IK.
// No browser, display server, or changes to the production rendering path needed.
const root = process.cwd();
function AssetImage() {
  const image = new Image();
  const src = Object.getOwnPropertyDescriptor(Image.prototype, 'src')!;
  Object.defineProperty(image, 'src', {
    get: () => src.get!.call(image),
    set: (value: string | Buffer) => src.set!.call(image,
      typeof value === 'string' && value.startsWith('/assets/')
        ? path.join(root, 'public', value) : value),
  });
  return image;
}
Object.assign(globalThis, {
  Image: AssetImage,
  document: { createElement: (tag: string) => {
    assert.equal(tag, 'canvas');
    return createCanvas(1, 1);
  } },
});

const { bodyPartRegistry, BODY_PART_SPECS } = await import('../src/game/sprites/bodyPartRegistry');
const { headSheetRegistry } = await import('../src/game/sprites/headSheetRegistry');
const { renderCharacterInspectorFrame } = await import('../src/game/sprites/characterArtist');
const { ALL_ANIMATION_IDS, animationFor } = await import('../src/game/sprites/spriteMetadata');
const { loadSoyPunchSheets } = await import('../src/game/sprites/soyPunchSheets');
await Promise.all([bodyPartRegistry.ensureInitialized(), headSheetRegistry.ensureInitialized(), loadSoyPunchSheets()]);
assert(headSheetRegistry.hasHead('soy'), 'Big Soy head failed to load');
for (const slot of ['upperArm', 'forearm', 'thigh', 'shin'] as const) {
  assert(bodyPartRegistry.hasLimb('soy', slot), `${slot} failed to load`);
}
assert(bodyPartRegistry.hasTorso('soy'), 'Big Soy torso failed to load');
assert(bodyPartRegistry.hasPelvis('soy'), 'Big Soy pelvis failed to load');
// Catch missing assets instead of silently accepting the runtime vector fallback.
for (const spec of Object.values(BODY_PART_SPECS.soy!)) {
  if (typeof spec === 'object' && spec !== null && 'url' in spec) {
    const source = await loadImage(path.join(root, 'public', spec.url));
    if (spec.region) {
      const { x, y, w, h } = spec.region;
      assert(x >= 0 && y >= 0 && w > 0 && h > 0, 'Invalid atlas rectangle');
      assert(x + w <= source.width && y + h <= source.height, `${spec.url}: atlas rectangle extends outside image`);
    }
  }
}

const outArg = process.argv.indexOf('--out');
const out = path.resolve(outArg >= 0 ? process.argv[outArg + 1] : 'output/rig-review');
await mkdir(out, { recursive: true });
const frame = createCanvas(384, 400);
const samples = [
  ['idle', 0], ['special1', 2], ['special2', 1], ['special3', 2],
  ['attack1L', 1], ['attack1H', 2], ['attack2M', 2], ['crouchAttack2', 2],
  ['airAttack2', 1], ['ryu_crouch_a1H', 2], ['shoulderThrow', 2], ['hipThrow', 2],
] as const;
const review = createCanvas(1536, 1308);
const ctx = review.getContext('2d');
ctx.fillStyle = '#e1e4e8';
ctx.fillRect(0, 0, review.width, review.height);
for (const [i, [anim, f]] of samples.entries()) {
  renderCharacterInspectorFrame(frame as unknown as HTMLCanvasElement, 'soy', anim, f, false, 2);
  const x = (i % 4) * 384;
  const y = Math.floor(i / 4) * 436;
  ctx.drawImage(frame, x, y + 30);
  ctx.fillStyle = '#222936';
  ctx.font = '18px sans-serif';
  ctx.fillText(`${anim} · ${f + 1}`, x + 20, y + 25);
}
await writeFile(path.join(out, 'soy-poses.png'), review.toBuffer('image/png'));

let frames = 0;
const clipped: string[] = [];
const columns = Math.max(...ALL_ANIMATION_IDS.map(id => animationFor('soy', id).frameCount));
const tileW = 240;
const tileH = 274;
const all = createCanvas(columns * tileW, ALL_ANIMATION_IDS.length * tileH);
const allCtx = all.getContext('2d');
allCtx.fillStyle = '#e1e4e8';
allCtx.fillRect(0, 0, all.width, all.height);
for (const [row, anim] of ALL_ANIMATION_IDS.entries()) {
  const meta = animationFor('soy', anim);
  for (let f = 0; f < meta.frameCount; f++) {
    renderCharacterInspectorFrame(frame as unknown as HTMLCanvasElement, 'soy', anim, f, false, 2);
    const rgba = frame.getContext('2d').getImageData(0, 0, frame.width, frame.height).data;
    let filled = 0;
    let edge = 0;
    for (let y = 0; y < frame.height; y++) for (let x = 0; x < frame.width; x++) {
      if (rgba[(y * frame.width + x) * 4 + 3] < 32) continue;
      filled++;
      if (x === 0 || y === 0 || x === frame.width - 1 || y === frame.height - 1) edge++;
    }
    assert(filled > 1000, `${anim}:${f} rendered an empty frame`);
    if (edge) clipped.push(`${anim}:${f}`);
    allCtx.drawImage(frame, f * tileW, row * tileH + 24, tileW, 250);
    allCtx.fillStyle = '#222936';
    allCtx.font = '14px sans-serif';
    allCtx.fillText(`${anim} · ${f + 1}`, f * tileW + 8, row * tileH + 18);
    frames++;
  }
}
await writeFile(path.join(out, 'soy-all-animations.png'), all.toBuffer('image/png'));
// Short pages make the complete frame review legible without scaling a tall sheet.
for (let row = 0; row < ALL_ANIMATION_IDS.length; row += 6) {
  const height = Math.min(6, ALL_ANIMATION_IDS.length - row) * tileH;
  const page = createCanvas(all.width, height);
  page.getContext('2d').drawImage(all, 0, row * tileH, all.width, height, 0, 0, all.width, height);
  await writeFile(path.join(out, `soy-animation-page-${row / 6 + 1}.png`), page.toBuffer('image/png'));
}
const report = { animations: ALL_ANIMATION_IDS.length, frames, clipped, assetsLoaded: true };
await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
console.log(`Pose previews saved to ${out}`);
