import type { FighterRuntime, MoveData } from './types';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y } from './engine/constants';

// Reach once, then repeat the eight-tick windup and ten-tick bite three times.
export const BITE = {
  range: 85, pull: 10, first: 18, period: 18, release: 64, defenderFree: 70, end: 76,
} as const;

export const biteGrab: MoveData = {
  id: 'a1H', name: 'Bite Grab', anim: 'biteGrab',
  startup: 3, active: 3, recovery: 20, // A miss. A catch uses the full hold.
  damage: 120, chipDamage: 0, hitstop: 5, hitstun: 6, blockstun: 0,
  knockbackX: 0, knockbackY: 0, knockdown: false,
  hitLevel: 'mid', isCommandGrab: true, cancelable: false,
  hitbox: { x: 8, y: -124, w: 48, h: 92 },
};

export function canBiteGrab(f: FighterRuntime, target: FighterRuntime): boolean {
  const distance = (target.x - f.x) * f.facing;
  return distance > 0 && distance < BITE.range && target.y === GROUND_Y &&
    !target.bodyToss && target.invulnFrames === 0 &&
    target.state !== 'HITSTUN' && target.state !== 'BLOCK_STAND' && target.state !== 'BLOCK_CROUCH' &&
    target.state !== 'LAND' && target.state !== 'KNOCKDOWN' && target.state !== 'WAKEUP' &&
    target.state !== 'JUMP' && target.state !== 'WALL_JUMP';
}

export function biteSheetTick(tick: number): number {
  return tick < BITE.pull ? tick : BITE.pull + (tick - BITE.pull) % BITE.period;
}

export function carryBiteGrab(thrower: FighterRuntime, target: FighterRuntime, catchDx: number): void {
  const tick = thrower.stateFrame;
  const pose = biteSheetTick(tick);
  // Close the gap as the jaw snaps shut, then separate over the last four ticks.
  const open = target.charId === 'dylan' ? 100 : target.charId === 'damian' ? 92 : 84;
  const reach = Math.abs(catchDx);
  const separation = tick >= BITE.release - 4 ? [94, 102, 108, 112][tick - (BITE.release - 4)]
    : pose < BITE.pull ? reach + (open - reach) * Math.max(0, tick - 5) / 5
    : pose < BITE.first ? open : open - 10;
  const dx = thrower.facing * separation;
  const margin = Math.min(18, Math.max(0, tick - 5) * 3);
  target.x = Math.max(ARENA_LEFT + margin, Math.min(ARENA_RIGHT - margin, thrower.x + dx));
  thrower.x = target.x - dx;
  target.facing = thrower.facing === 1 ? -1 : 1;
  target.vx = target.vy = 0;
}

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
