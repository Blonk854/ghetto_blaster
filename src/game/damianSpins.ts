import type { Box, MoveData } from './types';

export function isDamianSpin(id: string | undefined): boolean {
  return id === 'spinningLariat' || id === 'spinningClothesline';
}

// Logical hitboxes before VISUAL_HITBOX_SCALE. Each pair is ordered forward, rear.
// The forearm nearer the camera reaches farther. Leave the legs exposed.
const backSweep: readonly Box[] = [
  { x: 14, y: -171, w: 97, h: 50 },
  { x: -66, y: -160, w: 52, h: 39 },
];
const frontSweep: readonly Box[] = [
  { x: 14, y: -170, w: 80, h: 49 },
  { x: -116, y: -174, w: 102, h: 53 },
];

export function lariatArms(frame: number): readonly Box[] {
  if (frame === 2 || frame === 6) return backSweep;
  if (frame === 4) return frontSweep;
  return [];
}

export const spinningLariat: MoveData = {
  id: 'spinningLariat',
  anim: 'spinningLariat',
  name: 'Spinning Lariat',
  startup: 9,
  active: 15, // Only the three extended drawings can connect within this window.
  recovery: 3,
  damage: 120,
  chipDamage: 12,
  hitstun: 22,
  blockstun: 12,
  hitstop: 9,
  knockbackX: 10,
  knockbackY: -6.5,
  knockdown: true,
  hitLevel: 'high',
  cancelable: false,
  isSpecial: true,
  hitbox: backSweep[0],
};

// Each turn can score once. A late first contact still gets the finishing blow.
export const CLOTHESLINE_TURN = 27;
export const CLOTHESLINE_END = 39;
export const spinningClothesline: MoveData = {
  ...spinningLariat,
  id: 'spinningClothesline',
  anim: 'spinningClothesline',
  name: 'Spinning Clothesline',
  active: 27,
  recovery: 12, // A clean finisher skips the nine extra recovery ticks.
  maxHits: 2,
  damage: 80,
  chipDamage: 8,
  hitstop: 6,
  hitstun: 25,
  blockstun: 10,
  knockdown: false,
  knockbackX: 3,
  finalKnockdown: true,
  finalKnockbackX: 11,
  finalKnockbackY: -7,
  finalHitstop: 9,
};
