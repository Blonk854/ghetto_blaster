import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

fs.mkdirSync('output', { recursive: true });

const FONT = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf';

// Re-extract transparent Guile idle poses cleanly from raw sprite sheet
execFileSync('convert', [
  'output/guile_idle_raw.png',
  '-alpha', 'set',
  '-fuzz', '4%',
  '-transparent', '#4898E0',
  '-transparent', '#585040',
  'output/guile_idle_alpha.png',
]);

const guileCrops = [
  { x: 0, w: 54 },
  { x: 54, w: 53 },
  { x: 107, w: 53 },
];

// Give each tile a 36px top header so hair crowns never touch annotations
const TILE_W = 384;
const TILE_H = 428;
const FLOOR_Y = 402; // 26px from bottom (374 + 28 header offset)

const guileCells = [];
for (let i = 0; i < 3; i++) {
  const { x, w } = guileCrops[i];
  const cell = `output/cmp_guile_${i}.png`;
  execFileSync('convert', [
    '-size', `${TILE_W}x${TILE_H}`,
    'xc:#141821',
    '-fill', 'none',
    '-stroke', '#334155',
    '-draw', `line 0,${FLOOR_Y} ${TILE_W},${FLOOR_Y}`,
    '-draw', `line 192,40 192,${TILE_H - 12}`,
    '(',
    'output/guile_idle_alpha.png',
    '-crop', `${w}x90+${x}+0`,
    '+repage',
    '-trim', '+repage',
    '-filter', 'point',
    '-resize', '400%',
    ')',
    '-gravity', 'South',
    '-geometry', '+0+26',
    '-composite',
    '-font', FONT,
    '-stroke', 'none',
    '-fill', '#94A3B8',
    '-pointsize', '18',
    '-gravity', 'NorthWest',
    '-annotate', '+14+12', `Guile Idle Pose ${i}`,
    cell,
  ]);
  guileCells.push(cell);
}

const dylanCells = [];
for (let i = 0; i < 4; i++) {
  const cell = `output/cmp_dylan_${i}.png`;
  const srcLabel = i === 3 ? 'Frame 3 (Pose 1)' : `Frame ${i} (Pose ${i})`;
  execFileSync('convert', [
    '-size', `${TILE_W}x${TILE_H}`,
    'xc:#141821',
    '-fill', 'none',
    '-stroke', '#334155',
    '-draw', `line 0,${FLOOR_Y} ${TILE_W},${FLOOR_Y}`,
    '-draw', `line 192,40 192,${TILE_H - 12}`,
    '(',
    'public/assets/animations/dylan/idle.png',
    '-crop', `384x400+${i * 384}+0`,
    '+repage',
    ')',
    '-geometry', '+0+28',
    '-composite',
    '-font', FONT,
    '-stroke', 'none',
    '-fill', '#FBBF24',
    '-pointsize', '18',
    '-gravity', 'NorthWest',
    '-annotate', '+14+12', `Dylan ${srcLabel}`,
    cell,
  ]);
  dylanCells.push(cell);
}

execFileSync('convert', [...guileCells, guileCells[1], '+append', 'output/cmp_row_guile.png']);
execFileSync('convert', [...dylanCells, '+append', 'output/cmp_row_dylan.png']);

execFileSync('convert', [
  'output/cmp_row_guile.png',
  'output/cmp_row_dylan.png',
  '-append',
  'output/dylan-idle-comparison.png',
]);

// Build side-by-side animated GIF: [0, 1, 2, 1] at 20 centiseconds/frame (slowed for review readability)
const gifFrames = [];
const order = [0, 1, 2, 1];
for (let k = 0; k < order.length; k++) {
  const idx = order[k];
  const pair = `output/cmp_pair_${k}.png`;
  execFileSync('convert', [
    guileCells[idx],
    dylanCells[k],
    '+append',
    pair,
  ]);
  gifFrames.push(pair);
}

execFileSync('convert', [
  '-delay', '20',
  '-loop', '0',
  ...gifFrames,
  'output/dylan-idle.gif',
]);

console.log('Regenerated clean output/dylan-idle-comparison.png and output/dylan-idle.gif');
