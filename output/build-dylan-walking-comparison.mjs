import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

fs.mkdirSync('output', { recursive: true });

const FONT = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf';

// Re-extract transparent Guile walking poses cleanly
execFileSync('convert', [
  'public/assets/aistudio/Guile_fd9ae286.png',
  '-crop', '268x88+163+16',
  '+repage',
  '-alpha', 'set',
  '-fuzz', '4%',
  '-transparent', '#4898E0',
  '-transparent', '#585040',
  'output/guile_walking_alpha2.png',
]);

// Crop the 5 poses horizontally (no stray edge pixels)
const guileCrops = [
  { x: 0, w: 54 },
  { x: 54, w: 54 },
  { x: 108, w: 54 },
  { x: 162, w: 54 },
  { x: 216, w: 52 },
];

const TILE_W = 384;
const TILE_H = 428;
const FLOOR_Y = 402;

const guileCells = [];
for (let i = 0; i < 5; i++) {
  const { x, w } = guileCrops[i];
  const cell = `output/cmp_walk_guile_${i}.png`;
  execFileSync('convert', [
    '-size', `${TILE_W}x${TILE_H}`,
    'xc:#141821',
    '-fill', 'none',
    '-stroke', '#334155',
    '-draw', `line 0,${FLOOR_Y} ${TILE_W},${FLOOR_Y}`,
    '-draw', `line 192,40 192,${TILE_H - 12}`,
    '(',
    'output/guile_walking_alpha2.png',
    '-crop', `${w}x88+${x}+0`,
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
    '-annotate', '+14+12', `Guile Walk Pose ${i}`,
    cell,
  ]);
  guileCells.push(cell);
}

// Extract Dylan's 5 distinct poses (frames 0..4 of walking.png, since frames 5..7 repeat 3, 2, 1)
const dylanPoseCells = [];
for (let i = 0; i < 5; i++) {
  const cell = `output/cmp_walk_dylan_${i}.png`;
  execFileSync('convert', [
    '-size', `${TILE_W}x${TILE_H}`,
    'xc:#141821',
    '-fill', 'none',
    '-stroke', '#334155',
    '-draw', `line 0,${FLOOR_Y} ${TILE_W},${FLOOR_Y}`,
    '-draw', `line 192,40 192,${TILE_H - 12}`,
    '(',
    'public/assets/animations/dylan/walking.png',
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
    '-annotate', '+14+12', `Dylan Walk Pose ${i}`,
    cell,
  ]);
  dylanPoseCells.push(cell);
}

// 5-column still comparison (Guile 0..4 top, Dylan 0..4 bottom)
execFileSync('convert', [...guileCells, '+append', 'output/cmp_walk_row_guile.png']);
execFileSync('convert', [...dylanPoseCells, '+append', 'output/cmp_walk_row_dylan.png']);
execFileSync('convert', [
  'output/cmp_walk_row_guile.png',
  'output/cmp_walk_row_dylan.png',
  '-append',
  'output/dylan-walking-comparison.png',
]);

// 8-frame ping-pong comparison GIF [0, 1, 2, 3, 4, 3, 2, 1] matching runtime loop
const order = [0, 1, 2, 3, 4, 3, 2, 1];
const gifFrames = [];
for (let k = 0; k < order.length; k++) {
  const poseIdx = order[k];
  const pair = `output/cmp_walk_pair_${k}.png`;
  execFileSync('convert', [
    guileCells[poseIdx],
    dylanPoseCells[poseIdx],
    '+append',
    pair,
  ]);
  gifFrames.push(pair);
}

execFileSync('convert', [
  '-delay', '14',
  '-loop', '0',
  ...gifFrames,
  'output/dylan-walking.gif',
]);

console.log('Generated output/dylan-walking-comparison.png and output/dylan-walking.gif');
