import type { FighterRuntime, GroundImpact, MatchState } from '../types';
import { cueMovement, triggerCombatShake } from './combatHelpers';
import { GROUND_Y } from './constants';

export const IMPACT_FRAMES = 32;

// Gravity landings, painted falls and the first half of a double suplex
// all have an explicit contact tick. A regular jump landing has none.
export function groundContact(state: MatchState, f: FighterRuntime, kind: GroundImpact['kind']): void {
  if (f.recovery && kind === 'bodyFall') {
    f.recovery.impact = f.stateFrame;
    f.recovery.airHitsLeft = 0;
  }
  triggerCombatShake(state, kind === 'slam' ? 'groundSlam' : 'bodyFall', f.facing);
  cueMovement(state, f, kind);
  // A second slam starts a new mark instead of dragging the first one along.
  state.groundImpacts = state.groundImpacts.filter(fx => fx.slot !== f.slot);
  state.groundImpacts.push({
    slot: f.slot, kind, knockout: f.health <= 0, age: 0, x: f.x, skidX: f.x,
  });
}

export function ageGroundEffects(state: MatchState): void {
  for (let i = state.groundImpacts.length - 1; i >= 0; i--) {
    if (++state.groundImpacts[i].age >= IMPACT_FRAMES) state.groundImpacts.splice(i, 1);
  }
}

// Sample after both fighters have moved. A seated slam can reposition the
// pair after contact, and a fighter pinned to a wall can still have velocity.
export function recordGroundMotion(state: MatchState): void {
  for (const f of state.fighters) {
    const path = state.throwPaths[f.slot];
    if (f.pendingFall === 'slam' && f.state === 'KNOCKDOWN' && f.y < GROUND_Y - 1) {
      path.push({ x: f.x, y: f.y });
      if (path.length > 9) path.shift();
    } else {
      path.length = 0;
    }
  }
  for (const fx of state.groundImpacts) {
    const f = state.fighters[fx.slot];
    if (fx.age === 0) {
      fx.x = fx.skidX = f.x;
    } else if (f.state === 'KNOCKDOWN' && f.y === GROUND_Y && !f.bodyToss && !f.pendingFall) {
      fx.skidX = f.x;
    }
  }
}
