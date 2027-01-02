import type { ComboTechnique, CounterKind, FighterRuntime, MatchState } from './types';

export const COMBO_FRAMES = 42;
export const COUNTER_FRAMES = 54;
const milestones = [2, 3, 5, 8] as const;
export type FeedbackCue = `combo${typeof milestones[number]}` | 'criticalHealth';

// The HUD holds the last milestone between sound accents.
export function comboMilestone(count: number) {
  for (let i = milestones.length - 1; i >= 0; i--) {
    if (count >= milestones[i]) return milestones[i];
  }
  return 0;
}

export function registerComboHit(f: FighterRuntime, damage: number, frame: number, counter?: CounterKind,
  combo?: { linked: boolean; scale: number; technique?: ComboTechnique }): void {
  const continuing = !counter && (combo?.linked ?? f.comboTimer > 0);
  const previous = continuing ? f.comboFeedback?.damage ?? 0 : 0;
  if (counter) f.counterFeedback = { kind: counter, hitFrame: frame };
  f.comboCount = continuing ? f.comboCount + 1 : 1;
  f.comboTimer = COMBO_FRAMES;
  f.comboFeedback = { damage: previous + damage, hitFrame: frame, scale: combo?.scale ?? 100, technique: combo?.technique };
}

// The second beat of the warning sample begins 0.22 seconds after the first.
// Use presentation frames so both pulses finish even during hitstop.
export function criticalPulse(f: FighterRuntime, frame: number): number {
  if (f.criticalPulseFrame === undefined) return 0;
  const age = frame - f.criticalPulseFrame;
  if (age < 0 || age >= 26) return 0;
  return age < 13 ? (1 - age / 13) ** 2 : 0.82 * (1 - (age - 13) / 13) ** 2;
}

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
    const milestone = comboMilestone(f.comboCount);
    if (milestone && milestone === f.comboCount) {
      state.movementSources[state.audioEvents.length] = f.slot;
      state.audioEvents.push(`combo${milestone}`);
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
  for (const f of state.fighters) {
    if (isCritical(f)) f.criticalPulseFrame = state.frameCount;
  }
  state.audioEvents.push('criticalHealth');
  state.healthWarning.last = now;
  state.healthWarning.next = now + REMINDER_TICKS;
}
