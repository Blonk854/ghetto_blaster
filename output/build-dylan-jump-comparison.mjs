import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

fs.mkdirSync('output', { recursive: true });

const FONT = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf';

// 1. Extract Guile's 4 Jump poses cleanly onto transparent canvas
const guileCrops = [
  { label: 'Guile Jump Squat (Land)', x: 446, y: 43, w: 42, h: 61, dy: 32 },
  { label: 'Guile Jump Pose 0 (Ext)', x: 537, y: 11, w: 44, h: 95, dy: 0 },
  { label: 'Guile Jump Pose 1 (Half)', x: 584, y: 13, w: 36, h: 84, dy: 2 },
  { label: 'Guile Jump Pose 2 (Tuck)', x: 624, y: 15, w: 35, h: 62, dy: 4 },
];

const TILE_W = 384;
const TILE_H = 468;
const FLOOR_Y = 432;

const guileRawPngs = [];
const guileCells = [];
for (let i = 0; i < guileCrops.length; i++) {
  const { label, x, y, w, h, dy } = guileCrops[i];
  const raw4x = `output/cmp_jump_guile_raw_${i}.png`;
  execFileSync('convert', [
    'public/assets/aistudio/Guile_fd9ae286.png',
    '-crop', `${w}x${h}+${x}+${y}`,
    '+repage',
    '-alpha', 'set',
    '-fuzz', '4%',
    '-transparent', '#4898E0',
    '-transparent', '#585040',
    '-filter', 'point',
    '-resize', '400%',
    raw4x,
  ]);
  guileRawPngs.push({ path: raw4x, w: w * 4, h: h * 4, dy: dy * 4 });

  const cell = `output/cmp_jump_guile_${i}.png`;
  const topY = i === 0 ? FLOOR_Y - h * 4 : 44 + dy * 4;
  const offX = Math.round((TILE_W - w * 4) / 2);
  execFileSync('convert', [
    '-size', `${TILE_W}x${TILE_H}`,
    'xc:#141821',
    '-fill', 'none',
    '-stroke', '#334155',
    '-draw', `line 0,${FLOOR_Y} ${TILE_W},${FLOOR_Y}`,
    '-draw', `line 192,40 192,${TILE_H - 12}`,
    raw4x,
    '-geometry', `+${offX}+${topY}`,
    '-composite',
    '-font', FONT,
    '-stroke', 'none',
    '-fill', '#94A3B8',
    '-pointsize', '18',
    '-gravity', 'NorthWest',
    '-annotate', '+14+12', label,
    cell,
  ]);
  guileCells.push(cell);
}

// 2. Build Dylan static comparison tiles (Squat, Frame 0, Frame 1, Frame 2)
const dylanLabels = [
  'Dylan Jump Land (Squat)',
  'Dylan Jump Frame 0 (Ext)',
  'Dylan Jump Frame 1 (Half)',
  'Dylan Jump Frame 2 (Tuck)',
];
const dylanRawPngs = [];
const dylanCells = [];

for (let i = 0; i < 4; i++) {
  const raw = `output/cmp_jump_dylan_raw_${i}.png`;
  if (i === 0) {
    execFileSync('convert', ['public/assets/animations/dylan/jump-land.png', raw]);
  } else {
    execFileSync('convert', [
      'public/assets/animations/dylan/jump.png',
      '-crop', `384x432+${(i - 1) * 384}+0`,
      '+repage',
      raw,
    ]);
  }
  dylanRawPngs.push(raw);

  // Align ground plane: jump-land (400 tall, footPivotY=368) at +58 -> 368+58=426 (soles at 432=FLOOR_Y)
  // jump frames (432 tall, footPivotY=400) at +26 -> 400+26=426
  const gy = i === 0 ? 58 : 26;
  const cell = `output/cmp_jump_dylan_${i}.png`;
  execFileSync('convert', [
    '-size', `${TILE_W}x${TILE_H}`,
    'xc:#141821',
    '-fill', 'none',
    '-stroke', '#334155',
    '-draw', `line 0,${FLOOR_Y} ${TILE_W},${FLOOR_Y}`,
    '-draw', `line 192,40 192,${TILE_H - 12}`,
    raw,
    '-geometry', `+0+${gy}`,
    '-composite',
    '-font', FONT,
    '-stroke', 'none',
    '-fill', '#FBBF24',
    '-pointsize', '18',
    '-gravity', 'NorthWest',
    '-annotate', '+14+12', dylanLabels[i],
    cell,
  ]);
  dylanCells.push(cell);
}

// 4-column still comparison sheet (Guile top, Dylan bottom)
execFileSync('convert', [...guileCells, '+append', 'output/cmp_jump_row_guile.png']);
execFileSync('convert', [...dylanCells, '+append', 'output/cmp_jump_row_dylan.png']);
execFileSync('convert', [
  'output/cmp_jump_row_guile.png',
  'output/cmp_jump_row_dylan.png',
  '-append',
  'output/dylan-jump-comparison.png',
]);

// 3. Build animated side-by-side GIF on Dylan's measured jump arc
// Also extract Idle Pose 0 for both fighters to bookend the jump arc cleanly
execFileSync('convert', [
  'public/assets/aistudio/Guile_fd9ae286.png',
  '-crop', '54x88+1+16', '+repage',
  '-alpha', 'set', '-fuzz', '4%', '-transparent', '#4898E0', '-transparent', '#585040',
  '-trim', '+repage', '-filter', 'point', '-resize', '400%',
  'output/cmp_jump_guile_idle.png',
]);
const [gIdleW, gIdleH] = execFileSync('identify', ['-format', '%w %h', 'output/cmp_jump_guile_idle.png'])
  .toString().trim().split(' ').map(Number);

execFileSync('convert', [
  'public/assets/animations/dylan/idle.png',
  '-crop', '384x400+0+0', '+repage',
  'output/cmp_jump_dylan_idle.png',
]);

// Simulate Dylan's actual physics arc (vy=-13.4, gravity=0.68) and sample every 2 ticks (~half speed at 60Hz -> 6cs/frame)
let y = -1;
let vy = -13.4;
const samples = [];
samples.push({ y: 0, frame: 'idle', delay: 24 });
for (let t = 0; t < 45; t++) {
  if (y < 0) {
    const ratio = Math.abs(vy) / 13.4;
    const f = ratio >= 0.65 ? 0 : ratio >= 0.3 ? 1 : 2;
    if (t % 2 === 0) samples.push({ y, frame: f, delay: 7 });
    vy += 0.68;
    y += vy;
    if (y >= 0) {
      y = 0;
      break;
    }
  }
}
samples.push({ y: 0, frame: 'land', delay: 16 });
samples.push({ y: 0, frame: 'idle', delay: 24 });

const GIF_W = 420;
const GIF_H = 560;
const GIF_FLOOR = 524;

const gifFrames = [];
for (let k = 0; k < samples.length; k++) {
  const s = samples[k];
  // Scale world vertical displacement into preview pixels (~1.35x matches 2x sprite scale nicely inside 560px)
  const liftPx = Math.round(s.y * 1.35);

  // Guile left tile
  const gTile = `output/cmp_jump_gif_g_${k}.png`;
  let gImg, gx, gy, gPoseName;
  if (s.frame === 'idle') {
    gImg = 'output/cmp_jump_guile_idle.png';
    gx = Math.round((GIF_W - gIdleW) / 2);
    gy = GIF_FLOOR - gIdleH;
    gPoseName = 'Idle';
  } else if (s.frame === 'land') {
    const g = guileRawPngs[0];
    gImg = g.path;
    gx = Math.round((GIF_W - g.w) / 2);
    gy = GIF_FLOOR - g.h;
    gPoseName = 'Jump Land (Squat)';
  } else {
    const g = guileRawPngs[s.frame + 1];
    gImg = g.path;
    gx = Math.round((GIF_W - g.w) / 2);
    gy = GIF_FLOOR - 380 + g.dy + liftPx;
    gPoseName = `Jump Frame ${s.frame}`;
  }
  execFileSync('convert', [
    '-size', `${GIF_W}x${GIF_H}`,
    'xc:#141821',
    '-fill', 'none',
    '-stroke', '#334155',
    '-draw', `line 0,${GIF_FLOOR} ${GIF_W},${GIF_FLOOR}`,
    '-draw', `line 210,48 210,${GIF_H - 10}`,
    gImg,
    '-geometry', `+${gx}+${gy}`,
    '-composite',
    '-font', FONT,
    '-stroke', 'none',
    '-fill', '#94A3B8',
    '-pointsize', '18',
    '-gravity', 'NorthWest',
    '-annotate', '+16+14', `Guile — ${gPoseName}`,
    gTile,
  ]);

  // Dylan right tile
  const dTile = `output/cmp_jump_gif_d_${k}.png`;
  let dImg, dy, dPoseName;
  const dx = Math.round((GIF_W - 384) / 2);
  if (s.frame === 'idle') {
    dImg = 'output/cmp_jump_dylan_idle.png';
    dy = GIF_FLOOR - 374;
    dPoseName = 'Idle';
  } else if (s.frame === 'land') {
    dImg = dylanRawPngs[0];
    dy = GIF_FLOOR - 374;
    dPoseName = 'jumpLand (Squat)';
  } else {
    dImg = dylanRawPngs[s.frame + 1];
    // footPivotY=400 at 2x; grounded toe sits at GIF_FLOOR - 396 + liftPx
    dy = GIF_FLOOR - 406 + liftPx;
    dPoseName = `neutralJump [${s.frame}]`;
  }
  execFileSync('convert', [
    '-size', `${GIF_W}x${GIF_H}`,
    'xc:#141821',
    '-fill', 'none',
    '-stroke', '#334155',
    '-draw', `line 0,${GIF_FLOOR} ${GIF_W},${GIF_FLOOR}`,
    '-draw', `line 210,48 210,${GIF_H - 10}`,
    dImg,
    '-geometry', `+${dx}+${dy}`,
    '-composite',
    '-font', FONT,
    '-stroke', 'none',
    '-fill', '#FBBF24',
    '-pointsize', '18',
    '-gravity', 'NorthWest',
    '-annotate', '+16+14', `Rude Dylan — ${dPoseName}`,
    dTile,
  ]);

  const pair = `output/cmp_jump_gif_pair_${k}.png`;
  execFileSync('convert', [gTile, dTile, '+append', pair]);
  gifFrames.push({ path: pair, delay: s.delay });
}

const gifArgs = ['-loop', '0'];
for (const gf of gifFrames) {
  gifArgs.push('-delay', String(gf.delay), gf.path);
}
gifArgs.push('output/dylan-jump.gif');
execFileSync('convert', gifArgs);

console.log(`Generated output/dylan-jump-comparison.png and output/dylan-jump.gif (${gifFrames.length} frames)`);
