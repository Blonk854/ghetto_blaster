import { soundEngine } from '../../audio/soundEngine';
import type { MatchState } from '../../types';

// Sample once per simulation tick. A paused match keeps its exact lighting,
// and a silent preview gets a steady 120 BPM clock.
const clocks = new WeakMap<MatchState, { tick: number; beat: number }>();

export function arenaBeat(t: number, match?: MatchState) {
  if (!match) return t / 30;
  const last = clocks.get(match);
  if (last?.tick === t) return last.beat;
  const beat = soundEngine.getBattleBeat() ?? (last && last.tick < t ? last.beat + (t - last.tick) / 30 : t / 30);
  clocks.set(match, { tick: t, beat });
  return beat;
}
