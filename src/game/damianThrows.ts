import type { CharacterId, FighterRuntime, MoveData } from './types';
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

// Shared by every close throw.
export function canCloseGrab(f: FighterRuntime, target: FighterRuntime): boolean {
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

// Clamp the face and lift, then push away with the reaching drawing. The opponent stays on their feet.
export const FACE_GRAB = { clamp: 8, shove: 20, release: 26, end: 30, defenderFree: 34 } as const;

export const faceGrab: MoveData = {
  id: 'a1M', name: 'Face Grab', anim: 'faceGrab',
  startup: 3, active: 3, recovery: 20, // A miss. A catch commits to the full hold.
  damage: 95, chipDamage: 0, hitstop: 5, hitstun: 6, blockstun: 0,
  knockbackX: 0, knockbackY: 0, knockdown: false,
  hitLevel: 'mid', isCommandGrab: true, cancelable: false,
  hitbox: { x: 8, y: -124, w: 48, h: 92 },
};

export function isFaceGrab(f: FighterRuntime): boolean {
  return f.charId === 'damian' && f.state === 'ATTACK' && f.currentMove?.anim === 'faceGrab';
}

export function faceGrabSheetTick(tick: number): number {
  return tick < FACE_GRAB.shove ? tick : 0;
}

/** Reaction drawings, and the spacing and lift that put each forehead under Damian's fingers. */
export const faceHold: Record<CharacterId, { frame: number; gap: number; lift: number; shoved: number }> = {
  soy: { frame: 0, gap: 69, lift: 14, shoved: 2 },
  damian: { frame: 2, gap: 85, lift: 39, shoved: 2 },
  lorena: { frame: 2, gap: 68, lift: 60, shoved: 0 },
  dylan: { frame: 2, gap: 85, lift: 64, shoved: 1 },
};

const SHOVE_DISTANCE = 170;
const shoveTravel = [0.3, 0.53, 0.7, 0.83, 0.92, 0.98];

/** The lift only moves the drawing. The opponent counts as grounded throughout. */
export function faceGrabLift(thrower: FighterRuntime, target: FighterRuntime): number {
  if (!isFaceGrab(thrower) || !target.bodyToss) return 0;
  const { clamp, shove } = FACE_GRAB;
  const tick = thrower.stateFrame;
  const raise = Math.max(0, Math.min(1, (tick - clamp + 3) / 5));
  const lower = tick < shove ? 1 : Math.max(0, 1 - ((tick - shove + 1) / 4) ** 2);
  return faceHold[target.charId].lift * raise * lower;
}

export function carryFaceGrab(thrower: FighterRuntime, target: FighterRuntime, catchDx: number): void {
  const { clamp, shove } = FACE_GRAB;
  const tick = thrower.stateFrame;
  const { gap } = faceHold[target.charId];
  const reach = Math.abs(catchDx);
  const pull = Math.max(0, Math.min(1, (tick - 5) / (clamp - 5)));
  const separation = tick < shove ? reach + (gap - reach) * pull
    : gap + (SHOVE_DISTANCE - gap) * shoveTravel[tick - shove];
  const dx = thrower.facing * separation;
  // Against a wall the shove sends Damian back instead.
  target.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, thrower.x + dx));
  thrower.x = target.x - dx;
  target.facing = thrower.facing === 1 ? -1 : 1;
  target.vx = target.vy = 0;
}

/** Throws that hold the opponent upright and leave them standing. */
export function isStandingThrow(f: FighterRuntime): boolean {
  return isFaceGrab(f) || (f.charId === 'damian' && f.state === 'ATTACK' && f.currentMove?.anim === 'biteGrab');
}

// Reach, scoop, lift overhead and fall back. Both backs hit the floor on the impact tick.
export const SUPLEX = { scoop: 6, lift: 12, arch: 17, fall: 21, impact: 26, end: 40 } as const;

export const suplex: MoveData = {
  id: 'a1H', name: 'Suplex', anim: 'suplex',
  startup: 3, active: 3, recovery: 20, // A miss. A catch commits to the full throw.
  damage: 130, chipDamage: 0, hitstop: 8, hitstun: 32, blockstun: 0,
  knockbackX: -6, knockbackY: 0, knockdown: true,
  hitLevel: 'mid', isCommandGrab: true, cancelable: false,
  hitbox: { x: 8, y: -124, w: 48, h: 92 },
};

export function isSuplex(f: FighterRuntime): boolean {
  return f.charId === 'damian' && f.state === 'ATTACK' && f.currentMove?.anim === 'suplex';
}

/** Belly-up drawing for each opponent, with the belt relative to its pivot and the tilt that levels it. */
export const bellyUp: Record<CharacterId, { frame: number; x: number; belt: number; tilt: number }> = {
  soy: { frame: 1, x: -15, belt: 107, tilt: 0 },
  damian: { frame: 2, x: 12, belt: 80, tilt: 0 },
  lorena: { frame: 1, x: -17, belt: 112, tilt: -42 },
  dylan: { frame: 0, x: 2, belt: 103, tilt: -55 },
};

// The opponent's belt follows the clasped hands: tick, distance in front, height and rotation.
type Grip = readonly (readonly [tick: number, x: number, height: number, degrees: number])[];
const suplexGrip: Grip = [
  [12, 14, 262, 26], [13, 7, 276, 20], [16, -6, 274, 0],
  [17, -94, 222, -14], [20, -102, 212, -32],
  [21, -123, 130, -42], [22, -126, 127, -46], [23, -131, 116, -50], [24, -137, 100, -53], [25, -146, 88, -56],
];

function gripAt(grip: Grip, tick: number): { x: number; height: number; degrees: number } {
  let i = 1;
  while (i < grip.length - 1 && grip[i][0] < tick) i++;
  const a = grip[i - 1], b = grip[i];
  const t = Math.max(0, Math.min(1, (tick - a[0]) / (b[0] - a[0])));
  return { x: a[1] + t * (b[1] - a[1]), height: a[2] + t * (b[2] - a[2]), degrees: a[3] + t * (b[3] - a[3]) };
}

export const suplexPose = (tick: number) => gripAt(suplexGrip, tick);

/** The painted fall hovers above the pivot. Drop the drawing until his back meets the floor. */
export function suplexDrop(f: FighterRuntime): number {
  const { fall, impact } = SUPLEX;
  if (!isSuplex(f) || !f.moveHasHit || f.stateFrame < fall || f.stateFrame > impact) return 0;
  return 3.3 * (f.stateFrame - fall) ** 2;
}

const suplexScoop = [0, 0, 2, 7, 16, 30];
const SUPLEX_ROOM = 200;

export function carrySuplex(thrower: FighterRuntime, target: FighterRuntime, catchDx: number): void {
  const { scoop, lift, impact } = SUPLEX;
  const tick = thrower.stateFrame;
  const face = thrower.facing;
  // Shuffle away from a wall behind Damian so the throw always lands on the far side.
  if (tick >= scoop && tick < lift + 5) {
    const room = Math.min(SUPLEX_ROOM, (tick - scoop + 1) * 20);
    thrower.x = Math.max(ARENA_LEFT + (face > 0 ? room : 0), Math.min(ARENA_RIGHT - (face < 0 ? room : 0), thrower.x));
  }
  const held = tick >= lift;
  const reach = Math.abs(catchDx);
  const pull = Math.max(0, Math.min(1, (tick - scoop + 1) / (lift - scoop)));
  const dx = face * (held ? suplexPose(tick).x : reach + (88 - reach) * pull);
  target.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, thrower.x + dx));
  thrower.x = target.x - dx;
  const height = held ? suplexPose(tick).height - bellyUp[target.charId].belt : suplexScoop[tick - scoop] ?? 0;
  target.y = GROUND_Y - Math.max(1, height);
  // He is upright facing Damian, then belly up with his head behind Damian through the landing.
  target.facing = held ? face : face === 1 ? -1 : 1;
  // On release he leaves the hands and lands on the next tick, clear of Damian's head.
  const release = tick === impact - 1;
  target.vx = release ? -32 * face : 0;
  target.vy = release ? 8 : 0;
}

// Catch by the collar, hoist straight up and slam down in front. The windup holds until the impact.
export const GROUNDER = { lift: 6, slam: 11, impact: 14, end: 26 } as const;

export const grounder: MoveData = {
  id: 'a2M', name: 'Grounder', anim: 'grounder',
  startup: 3, active: 3, recovery: 20, // A miss. A catch commits to the full throw.
  damage: 105, chipDamage: 0, hitstop: 7, hitstun: 24, blockstun: 0,
  knockbackX: 6, knockbackY: 0, knockdown: true,
  hitLevel: 'mid', isCommandGrab: true, cancelable: false,
  hitbox: { x: 8, y: -124, w: 48, h: 92 },
};

export function isGrounder(f: FighterRuntime): boolean {
  return f.charId === 'damian' && f.state === 'ATTACK' && f.currentMove?.anim === 'grounder';
}

export function grounderSheetTick(tick: number): number {
  return tick < GROUNDER.impact ? Math.min(tick, 7) : 8 + tick - GROUNDER.impact;
}

// Upright in both hands through the hoist, then tipped onto his back.
const hoist = [12, 36, 64, 86, 96];
const grounderGrip: Grip = [[11, 78, 196, 42], [12, 98, 158, 14], [13, 118, 108, -8]];
export const grounderPose = (tick: number) => gripAt(grounderGrip, tick);

export function carryGrounder(thrower: FighterRuntime, target: FighterRuntime, catchDx: number): void {
  const { lift, slam, impact } = GROUNDER;
  const tick = thrower.stateFrame;
  const face = thrower.facing;
  const tipped = tick >= slam;
  const reach = Math.abs(catchDx);
  const pull = Math.max(0, Math.min(1, (tick - lift + 1) / (slam - lift)));
  const dx = face * (tipped ? grounderPose(tick).x : reach + (72 - reach) * pull);
  // Step back from a wall in front so his head stays in view on the way down.
  const margin = Math.min(48, Math.max(0, tick - lift + 1) * 6);
  target.x = Math.max(ARENA_LEFT + margin, Math.min(ARENA_RIGHT - margin, thrower.x + dx));
  thrower.x = target.x - dx;
  const height = tipped ? grounderPose(tick).height - bellyUp[target.charId].belt : hoist[tick - lift] ?? 0;
  target.y = GROUND_Y - Math.max(1, height);
  target.facing = face === 1 ? -1 : 1;
  const release = tick === impact - 1;
  target.vx = release ? 10 * face : 0;
  target.vy = release ? 40 : 0;
}

// Kneel and hook the collar, drive into the chest, then drop the opponent beside the raised knee.
export const CHEST_GRAB = { press: 10, topple: 19, impact: 22, crouch: 26, end: 34 } as const;

export const chestGrab: MoveData = {
  id: 'a1M', name: 'Chest Grab', anim: 'chestGrab',
  startup: 3, active: 3, recovery: 20, // A miss. A catch commits to the full throw.
  damage: 110, chipDamage: 0, hitstop: 6, hitstun: 22, blockstun: 0,
  knockbackX: 6, knockbackY: 0, knockdown: true,
  hitLevel: 'mid', isCommandGrab: true, cancelable: false,
  hitbox: { x: 8, y: -124, w: 48, h: 92 },
};

export function isChestGrab(f: FighterRuntime): boolean {
  return f.charId === 'damian' && f.state === 'ATTACK' && f.currentMove?.anim === 'chestGrab';
}

export function chestGrabSheetTick(tick: number): number {
  return tick < CHEST_GRAB.press ? Math.min(tick, 7) : 8;
}

/** Recoil drawings, and the spacing and lift that put each collar and chest in Damian's hands. */
type ChestHold = { frame: number; gap: number; lift: number };
export const chestHold: Record<CharacterId, { grip: ChestHold; press: ChestHold }> = {
  soy: { grip: { frame: 1, gap: 24, lift: 0 }, press: { frame: 2, gap: 48, lift: 0 } },
  damian: { grip: { frame: 1, gap: 44, lift: 0 }, press: { frame: 2, gap: 80, lift: 0 } },
  lorena: { grip: { frame: 1, gap: 41, lift: 30 }, press: { frame: 0, gap: 68, lift: 20 } },
  dylan: { grip: { frame: 0, gap: 68, lift: 40 }, press: { frame: 1, gap: 83, lift: 35 } },
};

export const chestPhase = (tick: number) => tick < CHEST_GRAB.press ? 'grip' as const : 'press' as const;

const chestDrop: Grip = [[19, 82, 118, 46], [20, 88, 92, 20], [21, 92, 62, 0]];
export const chestPose = (tick: number) => gripAt(chestDrop, tick);

export function carryChestGrab(thrower: FighterRuntime, target: FighterRuntime, catchDx: number): void {
  const { press, topple, impact } = CHEST_GRAB;
  const tick = thrower.stateFrame;
  const face = thrower.facing;
  const hold = chestHold[target.charId];
  const reach = Math.abs(catchDx);
  const pull = Math.max(0, Math.min(1, (tick - 5) / 3));
  const push = tick < press ? 0 : tick === press ? 0.6 : 1;
  const grip = reach + (hold.grip.gap - reach) * pull;
  const dx = face * (tick >= topple ? chestPose(tick).x : grip + (hold.press.gap - grip) * push);
  // Step back from a wall in front so his head stays in view as he drops.
  const margin = Math.min(48, Math.max(0, tick - press + 1) * 6);
  target.x = Math.max(ARENA_LEFT + margin, Math.min(ARENA_RIGHT - margin, thrower.x + dx));
  thrower.x = target.x - dx;
  const lift = hold.grip.lift * pull + (hold.press.lift - hold.grip.lift) * push;
  target.y = GROUND_Y - Math.max(1, tick >= topple ? 1 : lift);
  target.facing = face === 1 ? -1 : 1;
  target.vx = 0;
  target.vy = tick === impact - 1 ? 8 : 0;
}

// Step in, lift overhead, then leap forward and dive on top. Every tick matches the painted holds.
export const ATOMIC_DROP = {
  scoop: 15, lift: 21, launch: 31, dive: 39, impact: 43, rebound: 49, end: 58,
} as const;

export const atomicDrop: MoveData = {
  id: 'atomicDrop', name: 'Atomic Drop', anim: 'atomicDrop',
  startup: 11, active: 4, recovery: 28, // A miss. A catch commits to the full throw.
  damage: 180, chipDamage: 0, hitstop: 10, hitstun: 32, blockstun: 0,
  knockbackX: 8, knockbackY: 0, knockdown: true,
  hitLevel: 'mid', isSpecial: true, isCommandGrab: true, cancelable: false,
  hitbox: { x: 8, y: -124, w: 48, h: 92 },
};

export function isAtomicDrop(f: FighterRuntime): boolean {
  return f.charId === 'damian' && f.state === 'ATTACK' && f.currentMove?.id === 'atomicDrop';
}

// Height of Damian's feet through the leap, the dive and the hop out of the hand plant.
const atomicLeap = [40, 76, 100, 114, 120, 118, 108, 92, 74, 50, 28, 8];
const atomicHop = [4, 8, 12, 15, 16, 14, 11, 7, 3];
export function atomicDropHeight(tick: number): number {
  return atomicLeap[tick - ATOMIC_DROP.launch] ?? atomicHop[tick - ATOMIC_DROP.rebound] ?? 0;
}

/** Forward travel on this tick: a step into the grab, the leap, then a bounce back. */
export function atomicDropTravel(tick: number, caught: boolean): number {
  const { launch, impact, rebound, end } = ATOMIC_DROP;
  if (!caught) return tick >= 5 && tick <= 10 ? 5 : 0;
  return tick >= launch && tick < impact ? 12 : tick >= rebound && tick < end ? -6 : 0;
}

// Belt relative to Damian's feet. Positive degrees raise the opponent's head.
const atomicGrip: Grip = [
  [21, 10, 266, 24], [22, 6, 277, 20], [25, 10, 276, 8], [26, 24, 258, 6], [30, 32, 253, -20],
  [31, 88, 164, -41], [34, 100, 138, -64],
  [35, 116, 134, -73], [38, 120, 122, -78],
  [39, 122, 72, -62], [40, 128, 54, -46], [41, 134, 42, -30], [42, 139, 36, -14],
];
export function atomicDropPose(tick: number): { x: number; height: number; degrees: number } {
  const pose = gripAt(atomicGrip, tick);
  return { ...pose, height: pose.height + atomicDropHeight(tick) };
}

const atomicScoop = [0, 0, 3, 10, 22, 40];

export function carryAtomicDrop(thrower: FighterRuntime, target: FighterRuntime, catchDx: number): void {
  const { scoop, lift, launch, impact } = ATOMIC_DROP;
  const tick = thrower.stateFrame;
  const face = thrower.facing;
  const held = tick >= lift;
  const reach = Math.abs(catchDx);
  const pull = Math.max(0, Math.min(1, (tick - scoop + 1) / (lift - scoop)));
  const dx = face * (held ? atomicDropPose(tick).x : reach + (88 - reach) * pull);
  // At a wall the leap stops short and keeps his head in view.
  const margin = Math.min(48, Math.max(0, tick - launch + 1) * 6);
  target.x = Math.max(ARENA_LEFT + margin, Math.min(ARENA_RIGHT - margin, thrower.x + dx));
  thrower.x = target.x - dx;
  const height = held ? atomicDropPose(tick).height - bellyUp[target.charId].belt : atomicScoop[tick - scoop] ?? 0;
  target.y = GROUND_Y - Math.max(1, height);
  target.facing = face === 1 ? -1 : 1;
  const release = tick === impact - 1;
  target.vx = release ? 12 * face : 0;
  target.vy = release ? 40 : 0;
}

// Step around the opponent, suplex, roll over them through a handstand and suplex again in the air.
// The reach holds seven ticks longer than the painted preview, so every later pose starts seven ticks later.
const RUSSIAN_DELAY = 7;
export const DOUBLE_SUPLEX = {
  turn: 16, lift: 25, arch: 30, slam: 34, pickup: 50, leap: 56, impact: 65, end: 82,
} as const;

export const doubleRussianSuplex: MoveData = {
  id: 'doubleRussianSuplex', name: 'Double Russian Suplex', anim: 'doubleRussianSuplex',
  startup: 13, active: 3, recovery: 36, // A miss. A catch commits to both throws.
  damage: 230, chipDamage: 0, hitstop: 12, hitstun: 32, blockstun: 0,
  knockbackX: 8, knockbackY: 0, knockdown: true,
  hitLevel: 'mid', isSpecial: true, isCommandGrab: true, cancelable: false,
  hitbox: { x: 8, y: -124, w: 48, h: 92 },
};

export function isDoubleSuplex(f: FighterRuntime): boolean {
  return f.charId === 'damian' && f.state === 'ATTACK' && f.currentMove?.id === 'doubleRussianSuplex';
}

export function doubleSuplexSheetTick(tick: number): number {
  return tick < 9 ? Math.min(tick, 4) : tick < DOUBLE_SUPLEX.turn ? Math.min(tick - 4, 8) : tick - RUSSIAN_DELAY;
}

type Path = readonly (readonly [tick: number, value: number])[];
function follow(path: Path, tick: number): number {
  if (tick <= path[0][0]) return path[0][1];
  for (let i = 1; i < path.length; i++) {
    const [at, value] = path[i];
    if (tick <= at) return path[i - 1][1] + (value - path[i - 1][1]) * (tick - path[i - 1][0]) / (at - path[i - 1][0]);
  }
  return path[path.length - 1][1];
}

// Damian's position after the catch, always forward of the last until the final handstand.
const russianSteps: Path = [
  [15, 0], [20, 109], [25, 125], [30, 148], [34, 160], [40, 193], [43, 241], [46, 293], [50, 349],
  [56, 344], [61, 329], [65, 293], [70, 268], [73, 255], [77, 249],
];
export function doubleSuplexTravel(tick: number): number {
  return follow(russianSteps, tick) - follow(russianSteps, tick - 1);
}

type RussianPose = {
  /** Upright and lifted, belly up in the hands, or down between the two throws. */
  kind: 'up' | 'tipped' | 'down';
  x: number; height: number; degrees: number; facing: 1 | -1;
};
// Belt relative to Damian. Negative x is behind the painted turn, where he scoops from.
const russianLift: Grip = [[24, -72, 0, 0], [25, -46, 0, 10], [27, -20, 0, 26], [29, 12, 0, 43]];
const russianLiftHeight: Path = [[21, 0], [23, 14], [24, 34], [25, 62], [27, 90], [29, 107]];
const firstArch: Grip = [[30, 88, 211, 29], [31, 106, 186, 11], [32, 114, 146, -7], [33, 118, 84, -22]];
const secondArch: Grip = [
  [56, 88, 262, 29], [57, 104, 264, 18], [60, 110, 238, -8],
  [61, 102, 160, -23], [62, 104, 128, -18], [63, 108, 96, -12], [64, 112, 64, -8],
];
const rollover: Path = [[34, 115], [40, 82], [43, 34], [46, -18], [50, -74]];
const pickup: Grip = [[50, -74, 40, 16], [51, -76, 72, 44], [52, -76, 98, 66]];
const secondRise: Path = [[52, 0], [53, 6], [54, 30], [55, 62]];

export function doubleSuplexPose(tick: number, face: 1 | -1): RussianPose {
  const { lift, arch, slam, pickup: grab, leap } = DOUBLE_SUPLEX;
  const away: 1 | -1 = face === 1 ? -1 : 1;
  if (tick < arch) {
    const pose = gripAt(russianLift, Math.max(24, tick));
    const x = tick < lift ? -74 : pose.x;
    return { kind: 'up', x, height: follow(russianLiftHeight, tick), degrees: tick < lift ? 0 : pose.degrees, facing: face };
  }
  if (tick < slam) return { kind: 'tipped', ...gripAt(firstArch, tick), facing: away };
  if (tick < grab) return { kind: 'down', x: follow(rollover, tick), height: 0, degrees: 0, facing: away };
  if (tick < 53) return { kind: 'tipped', ...gripAt(pickup, tick), facing: away };
  if (tick < leap) {
    return { kind: 'up', x: follow([[53, -74], [55, -52]], tick), height: follow(secondRise, tick), degrees: (tick - 53) * 10, facing: face };
  }
  return { kind: 'tipped', ...gripAt(secondArch, tick), facing: away };
}

/** Impact and flat drawings for the moment between the throws. */
export const downedFrames: Record<CharacterId, readonly [number, number]> = {
  soy: [2, 5], damian: [3, 3], lorena: [3, 6], dylan: [3, 6],
};

export function carryDoubleSuplex(thrower: FighterRuntime, target: FighterRuntime, catchDx: number): void {
  const { turn, impact } = DOUBLE_SUPLEX;
  const tick = thrower.stateFrame;
  const face = thrower.facing;
  const pose = doubleSuplexPose(tick, face);
  // Damian steps past while the opponent stays put, then takes hold from the far side.
  const passing = Math.max(0, Math.min(1, (tick - turn + 1) / 5));
  const reach = Math.abs(catchDx);
  const dx = face * (tick < 21 ? reach + (-74 - reach) * passing : pose.x);
  // Slide the pair back from either wall together, whichever of them is nearer to it.
  const margin = Math.min(48, Math.max(0, tick - turn) * 4);
  let x = thrower.x;
  x += Math.max(0, ARENA_LEFT + margin - Math.min(x, x + dx));
  x -= Math.max(0, Math.max(x, x + dx) - (ARENA_RIGHT - margin));
  thrower.x = x;
  target.x = x + dx;
  const belt = pose.kind === 'tipped' ? bellyUp[target.charId].belt : 0;
  target.y = GROUND_Y - Math.max(1, pose.height - belt);
  target.facing = tick < 21 && dx * face > 0 ? (face === 1 ? -1 : 1) : pose.facing;
  const release = tick === impact - 1;
  target.vx = release ? 12 * face : 0;
  target.vy = release ? 40 : 0;
}

// Keep the knockout banner, crowd and announcer on the same impact frame.
export function waitingForThrowImpact(winner: FighterRuntime, loser: FighterRuntime): boolean {
  if (isPiledriver(winner) && winner.stateFrame < PILEDRIVER.impact) return true;
  if (isGroundedThrow(winner) && winner.stateFrame < groundedThrow(winner).impact) return true;
  if (isFaceGrab(winner) && winner.stateFrame < FACE_GRAB.shove) return true;
  return !!loser.bodyToss && (isAirToss(winner) || loser.bodyToss.flight !== undefined);
}

/** Throws in which Damian stays low after the impact and gets up on his own clock. */
export function isGroundedThrow(f: FighterRuntime): boolean {
  return isSuplex(f) || isGrounder(f) || isChestGrab(f) || isAtomicDrop(f) || isDoubleSuplex(f);
}

/** Throws with a recovery worth finishing before a knockout celebration. */
export const playsOut = (f: FighterRuntime) => isGroundedThrow(f) || isFaceGrab(f);

export const groundedThrow = (f: FighterRuntime) => isSuplex(f) ? SUPLEX : isGrounder(f) ? GROUNDER
  : isAtomicDrop(f) ? ATOMIC_DROP : isDoubleSuplex(f) ? DOUBLE_SUPLEX : CHEST_GRAB;

export function carryGroundedThrow(thrower: FighterRuntime, target: FighterRuntime, catchDx: number): void {
  const carry = isSuplex(thrower) ? carrySuplex : isGrounder(thrower) ? carryGrounder
    : isAtomicDrop(thrower) ? carryAtomicDrop : isDoubleSuplex(thrower) ? carryDoubleSuplex : carryChestGrab;
  carry(thrower, target, catchDx);
}

/** Belly-up pose while Damian holds the opponent by the belt or slams him down. */
export function tippedPose(thrower: FighterRuntime): { height: number; degrees: number; facing: 1 | -1 } | null {
  const tick = thrower.stateFrame;
  if (isSuplex(thrower) && tick >= SUPLEX.lift) return { ...suplexPose(tick), facing: thrower.facing };
  if (isGrounder(thrower) && tick >= GROUNDER.slam) {
    return { ...grounderPose(tick), facing: thrower.facing === 1 ? -1 : 1 };
  }
  if (isDoubleSuplex(thrower) && tick >= DOUBLE_SUPLEX.arch) {
    const pose = doubleSuplexPose(tick, thrower.facing);
    return pose.kind === 'tipped' ? pose : null;
  }
  if (isAtomicDrop(thrower) && tick >= ATOMIC_DROP.lift) {
    return { ...atomicDropPose(tick), facing: thrower.facing === 1 ? -1 : 1 };
  }
  if (isChestGrab(thrower) && tick >= CHEST_GRAB.topple) {
    return { ...chestPose(tick), facing: thrower.facing === 1 ? -1 : 1 };
  }
  return null;
}

// Catch a jumper, lift to the shoulder and throw overhead. The opponent flies behind Damian.
export const AIR_TOSS = { lift: 8, release: 13, end: 20 } as const;

export const aerialShoulderToss: MoveData = {
  id: 'airA1', name: 'Aerial Shoulder Toss', anim: 'aerialShoulderToss',
  startup: 3, active: 4, recovery: 6, // A miss. A catch commits to the full toss.
  damage: 120, chipDamage: 0, hitstop: 8, hitstun: 32, blockstun: 0,
  knockbackX: -8, knockbackY: 0, knockdown: true,
  hitLevel: 'mid', isCommandGrab: true, isAirGrab: true, cancelable: false,
  hitbox: { x: -8, y: -150, w: 84, h: 150 },
};

export function isAirToss(f: FighterRuntime): boolean {
  return f.charId === 'damian' && f.state === 'ATTACK' && f.currentMove?.anim === 'aerialShoulderToss';
}

export function canAirCatch(f: FighterRuntime, target: FighterRuntime): boolean {
  const distance = (target.x - f.x) * f.facing;
  return f.y < GROUND_Y && target.y < GROUND_Y && distance > 0 && distance < BITE.range &&
    Math.abs(target.y - f.y) < 110 && !target.bodyToss && target.invulnFrames === 0 &&
    target.state !== 'HITSTUN' && target.state !== 'KNOCKDOWN';
}

export function airTossSheetTick(tick: number): number {
  const { lift, release } = AIR_TOSS;
  return tick < lift ? Math.min(tick, 4) : tick < release ? Math.min(5 + tick - lift, 9) : 10 + tick - release;
}

/** Belt height of the upright drawing, used while Damian holds the opponent in front. */
export const standingBelt: Record<CharacterId, number> = { soy: 107, damian: 120, lorena: 100, dylan: 93 };

// Belt relative to Damian. Positive degrees lean the opponent's head toward him.
const airGrip: Grip = [
  [7, 104, 136, 4], [8, 111, 168, 10], [9, 117, 190, 16], [11, 112, 198, 32], [12, 60, 236, 62], [13, -33, 261, 0],
];
export const airTossPose = (tick: number) => gripAt(airGrip, tick);

export function startAirToss(thrower: FighterRuntime, target: FighterRuntime, gravity: number): void {
  target.bodyToss = {
    dx: target.x - thrower.x, dy: target.y - thrower.y, releaseTick: AIR_TOSS.release - thrower.stateFrame,
  };
  target.vx = target.vy = 0;
  // Keep forward momentum only, so he never drifts back under the opponent he throws.
  if (thrower.vx * thrower.facing < 0) thrower.vx = 0;
  // A low catch gets just enough lift to finish the toss before landing.
  const ticks = AIR_TOSS.end - thrower.stateFrame;
  const height = GROUND_Y - thrower.y;
  thrower.vy = Math.min(thrower.vy, (height - 4 - gravity * ticks * (ticks + 1) / 2) / ticks);
}

export function carryAirToss(thrower: FighterRuntime, target: FighterRuntime, gravity: number): void {
  const toss = target.bodyToss!;
  const { release } = AIR_TOSS;
  const tick = thrower.stateFrame;
  const caught = tick - target.stateFrame;
  const face = thrower.facing;
  // Leave room between Damian and a wall behind him for the landing.
  const room = Math.min(80, Math.max(0, tick - 3) * 8);
  thrower.x = Math.max(ARENA_LEFT + (face > 0 ? room : 0), Math.min(ARENA_RIGHT - (face < 0 ? room : 0), thrower.x));
  const thrown = tick === release;
  const belt = (thrown ? bellyUp[target.charId].belt : standingBelt[target.charId]);
  const pose = airTossPose(tick);
  // Pull from the actual catch point into the hands.
  const pull = Math.min(1, (tick - caught) / Math.max(1, 7 - caught));
  const dx = toss.dx + (pose.x * face - toss.dx) * pull;
  target.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, thrower.x + dx));
  thrower.x = target.x - dx;
  target.y = Math.min(GROUND_Y - 1, thrower.y + toss.dy + (belt - pose.height - toss.dy) * pull);
  target.facing = thrown ? face : face === 1 ? -1 : 1;
  target.vx = thrown ? -8 * face : 0;
  target.vy = thrown ? 6 : 0;
  if (!thrown) return;
  // Time the turn in the air to the landing.
  let { y, vy } = target;
  let flight = 0;
  while (y < GROUND_Y) {
    vy += gravity;
    y += vy;
    flight++;
  }
  toss.flight = flight;
}

/** Head-down turn after the release, ending level for the landing. */
export function airTossTurn(target: FighterRuntime): number {
  const { flight, releaseTick } = target.bodyToss!;
  return -54 * Math.sin(Math.PI * Math.min(1, (target.stateFrame - releaseTick) / flight!));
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
