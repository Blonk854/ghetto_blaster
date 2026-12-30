import type { FighterRuntime, MatchState } from './types';

export const COMBO_FRAMES = 42;
export type FeedbackCue = 'combo2' | 'combo3' | 'combo5' | 'combo8' | 'criticalHealth';
const milestones = new Map<number, FeedbackCue>([
  [2, 'combo2'], [3, 'combo3'], [5, 'combo5'], [8, 'combo8'],
]);
const REMINDER_TICKS = 210;
const PULSE_GAP = 45;

export function isCritical(f: Pick<FighterRuntime, 'health' | 'maxHealth'>) {
  return f.health > 0 && f.health < f.maxHealth * 0.2;
}

// Only run on active fighting ticks, after collision and round resolution.
// Hitstop freezes the counter, so it cannot retrigger a milestone or advance a warning.
export function cueMatchFeedback(state: MatchState): void {
  for (const f of state.fighters) {
    if (f.comboTimer !== COMBO_FRAMES) continue;
    const cue = milestones.get(f.comboCount);
    if (cue) {
      state.movementSources[state.audioEvents.length] = f.slot;
      state.audioEvents.push(cue);
    }
  }

  const left = isCritical(state.fighters[0]);
  const right = isCritical(state.fighters[1]);
  if (!left && !right) {
    state.healthWarning = undefined;
    return;
  }
  const side = left && right ? 'both' : left ? 0 : 1;
  const now = state.phaseFrame;
  if (state.healthWarning?.side !== side) {
    // Let the impact come through first. Closely spaced threshold crossings
    // must not overlap a pulse already playing for the other side.
    const last = state.healthWarning?.last;
    state.healthWarning = { side, last, next: Math.max(now + 6, (last ?? -Infinity) + PULSE_GAP) };
  }
  if (now < state.healthWarning.next || state.hitstopFrames > 0) return;
  if (side !== 'both') state.movementSources[state.audioEvents.length] = side;
  state.audioEvents.push('criticalHealth');
  state.healthWarning.last = now;
  state.healthWarning.next = now + REMINDER_TICKS;
}
