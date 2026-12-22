import type { FighterRuntime, MoveData } from './types';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y } from './engine/constants';

// Attack ticks exclude hitstop. Only the live throw repeats cells 5–8.
export const PILEDRIVER = {
  scoop: 15, lift: 21, turn: 12, impact: 45, release: 51, end: 59,
} as const;

export const spinningPiledriver: MoveData = {
  id: 'special3',
  name: 'Spinning Piledriver',
  anim: 'special3',
  startup: 11,
  active: 4,
  recovery: 32, // Miss only. A catch commits to the full throw.
  damage: 210,
  chipDamage: 0,
  hitstun: 32,
  blockstun: 0,
  hitstop: 12,
  knockbackX: 12,
  knockbackY: 0,
  knockdown: true,
  hitLevel: 'mid',
  cancelable: false,
  isSpecial: true,
  isCommandGrab: true,
  hitbox: { x: 8, y: -124, w: 48, h: 92 },
};

export function isPiledriver(f: FighterRuntime): boolean {
  return f.charId === 'damian' && f.state === 'ATTACK' && f.currentMove?.id === 'special3';
}

export function piledriverSheetTick(tick: number): number {
  return tick >= PILEDRIVER.lift + PILEDRIVER.turn ? tick - PILEDRIVER.turn : tick;
}

// Use the current simulation tick even when collision runs before animation advancement.
export function piledriverHeight(tick: number): number {
  const { lift, impact, release, end } = PILEDRIVER;
  if (tick >= lift && tick < impact) {
    const start = lift - 5;
    return Math.round(89 * 4 * (tick - start) * (impact - tick) / (impact - start) ** 2);
  }
  if (tick >= release && tick < end) {
    return Math.round(15 * Math.sin(Math.PI * (tick - release) / (end - release)));
  }
  return 0;
}

const scoopHeights = [0, 4, 12, 22, 38, 58];
const gripOffsets = [80, 0, -80, 0];

export function carryPiledriver(thrower: FighterRuntime, target: FighterRuntime, catchDx: number): void {
  const { scoop, lift, impact, turn } = PILEDRIVER;
  const tick = thrower.stateFrame;
  const spinning = tick >= lift && tick < impact;
  const side = Math.floor((tick - lift) % turn / (turn / 4));
  const offset = tick < lift ? 84 : spinning ? gripOffsets[side] : 88;
  const dx = tick < scoop ? catchDx : thrower.facing * offset;
  // Make space for the entire orbit once, so the pivot stays still near either wall.
  if (tick >= scoop) {
    const margin = Math.min(118, (tick - scoop + 1) * 20);
    thrower.x = Math.max(ARENA_LEFT + margin, Math.min(ARENA_RIGHT - margin, thrower.x));
  }
  target.x = thrower.x + dx;
  if (target.x < ARENA_LEFT || target.x > ARENA_RIGHT) {
    target.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, target.x));
    thrower.x = target.x - dx;
  }
  target.y = spinning
    ? thrower.y - Math.min(72, (impact - tick) * 18)
    : GROUND_Y - (scoopHeights[tick - scoop] ?? 0);
  target.facing = thrower.facing === 1 ? -1 : 1;
}
