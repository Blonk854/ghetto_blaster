import type { FighterRuntime, MoveData } from './types';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y } from './engine/constants';

export const dylanThrowHolds = {
  hipThrow: [4, 4, 4, 4, 6, 5, 4, 4, 5],
  shoulderThrow: [3, 4, 4, 3, 3, 6, 5, 5],
  airBodyToss: [4, 3, 3, 3, 3, 5],
} as const;

type Throw = keyof typeof dylanThrowHolds;
export const AIR_TOSS_RELEASE = 16;

export function dylanThrow(button: 'a1M' | 'a1H', airborne: boolean): MoveData {
  const anim = airborne ? 'airBodyToss' : button === 'a1M' ? 'shoulderThrow' : 'hipThrow';
  const startup = 2, active = airborne ? 4 : 2;
  const duration = dylanThrowHolds[anim].reduce<number>((sum, n) => sum + n, 0);
  return {
    id: airborne ? 'airA1' : button,
    anim, name: airborne ? 'Air Toss' : anim === 'hipThrow' ? 'Suplex' : 'Body Toss',
    startup, active, recovery: duration - startup - active,
    damage: airborne ? 120 : anim === 'hipThrow' ? 125 : 115,
    hitstop: 8, hitstun: 26, chipDamage: 0, blockstun: 0,
    knockdown: true, knockbackX: airborne ? 9 : -8, knockbackY: -6,
    hitLevel: 'mid', cancelable: false, isCommandGrab: true, isAirGrab: airborne,
    hitbox: airborne ? { x: -12, y: -145, w: 80, h: 140 } : { x: 0, y: -135, w: 60, h: 120 },
  };
}

// Approved contact points in world units relative to Dylan. Heights measure
// the lift of the opponent's feet. Angles rotate the caught sprite at the hips.
type Point = readonly [tick: number, forward: number, lift: number, degrees: number];
const paths: Record<Throw, readonly Point[]> = {
  hipThrow: [
    [5, 61, 2, -7], [7, 59, 9, -7], [8, 31, 72, -17], [11, 10, 82, -35],
    [12, -30, 96, -64], [14, -53, 106, -88], [15, -71, 97, -105],
    [16, -112, 59, -127], [17, -149, 28, -157], [18, -185, 7, -173],
  ],
  shoulderThrow: [
    [5, 80, 1, 0], [7, 66, 13, -16], [10, 44, 60, -33], [12, -30, 117, -74],
    [14, -74, 107, -107], [16, -110, 83, -135], [17, -151, 29, -159], [18, -182, 7, -175],
  ],
  airBodyToss: [
    [5, 61, 2, 0], [8, 78, 12, 2], [11, 95, 3, 7], [13, 94, 4, 12],
    [15, 84, 4, 22], [AIR_TOSS_RELEASE, 106, -14, 36],
  ],
};

export function startDylanThrow(attacker: FighterRuntime, target: FighterRuntime, anim: Throw) {
  const path = paths[anim];
  target.bodyToss = {
    dx: target.x - attacker.x, dy: target.y - attacker.y, dylanRotation: 0,
    releaseTick: path[path.length - 1][0] - attacker.stateFrame,
  };
}

export function carryDylanThrow(attacker: FighterRuntime, target: FighterRuntime, anim: Throw) {
  const toss = target.bodyToss!;
  const tick = attacker.stateFrame;
  let prev: Point = [tick - target.stateFrame, toss.dx * attacker.facing, -toss.dy, 0];
  for (const point of paths[anim]) {
    if (point[0] <= prev[0]) continue;
    if (point[0] < tick) {
      prev = point;
      continue;
    }
    const t = (tick - prev[0]) / (point[0] - prev[0]);
    const dx = (prev[1] + t * (point[1] - prev[1])) * attacker.facing;
    const lift = prev[2] + t * (point[2] - prev[2]);
    toss.dylanRotation = (prev[3] + t * (point[3] - prev[3])) * attacker.facing;
    // Shift the pair together so Dylan can throw out of either corner.
    const destination = attacker.x + dx;
    target.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, destination));
    if (target.x !== destination) attacker.x = target.x - dx;
    target.y = Math.min(GROUND_Y - 1, attacker.y - lift);
    const release = target.stateFrame === toss.releaseTick;
    target.vy = release ? (anim === 'airBodyToss' ? 12 : 8) : 0;
    if (release) target.facing = target.vx < 0 ? 1 : -1;
    return;
  }
}
