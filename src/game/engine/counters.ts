import type { CounterKind, FighterRuntime, MoveData } from '../types';

export const COUNTERS = {
  counter: { label: 'Counter Hit', damagePercent: 10, hitstun: 2 },
  punish: { label: 'Punish Counter', damagePercent: 20, hitstun: 4 },
} as const;

/** Called on clean contact, before the defender's interrupted move is cleared. */
export function counterKind(defender: FighterRuntime, strike: MoveData): CounterKind | undefined {
  if (strike.isCommandGrab || strike.damage <= 0 || defender.health <= 0) return;
  const { state, stateFrame, currentMove: move } = defender;
  // A special can finish in LAND with explicit recovery. Ordinary jumps have zero stun.
  if (state === 'LAND' && stateFrame < defender.stunFrames) return 'punish';
  if (state !== 'ATTACK' || !move) return;
  // A shot that breaks a scripted throw after the catch isn't a whiff punish.
  if (move.isCommandGrab && defender.moveHasHit) return;

  if (stateFrame < move.startup) return 'counter';
  // Use the same half-open active window as melee collision. The attack state
  // ends on recovery or cancellation, including moves with extended airtime.
  if (stateFrame >= move.startup + move.active) return 'punish';
}
