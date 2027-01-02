import { CrowdTracker, type CrowdCue } from '../../crowd';
import type { MatchState } from '../../types';

interface Reaction {
  cue: CrowdCue;
  position: number;
  start: number;
}

interface Audience {
  tracker: CrowdTracker;
  reaction?: Reaction;
  previous?: Reaction;
  reducedMotion: boolean;
}

const audiences = new WeakMap<MatchState, Audience>();
const strength: Record<CrowdCue, number> = {
  glance: 0, gasp: 0.34, cheer: 0.65, roar: 0.86, finish: 1, draw: 0,
};

// Read the match once for every painted layer, including the rink DJ and
// the fans at the rail. Audio has its own independent CrowdTracker.
export function arenaReaction(match: MatchState, t: number, reducedMotion?: boolean) {
  let audience = audiences.get(match);
  if (!audience || audience.tracker.round !== match.roundNumber || t < audience.tracker.tick) {
    audience = { tracker: new CrowdTracker(), reducedMotion: false };
    audiences.set(match, audience);
  }
  if (reducedMotion !== undefined) audience.reducedMotion = reducedMotion;
  const elapsed = t - audience.tracker.tick;
  const event = audience.tracker.observe(match, t);
  if (event) {
    const previous = audience.reaction;
    // Let the crowd complete a wave during a flurry. A stronger reaction,
    // a distinct ground impact or a round result can take over immediately.
    const landing = event.cue === 'roar' && match.groundImpacts.some(fx => fx.age < elapsed);
    if (!previous || landing || event.cue === 'draw' || event.cue === 'finish' ||
        strength[event.cue] > strength[previous.cue] || t - previous.start >= 36) {
      audience.previous = previous;
      audience.reaction = { ...event, start: t };
    }
  }
  return audience;
}

export interface StageBurst {
  age: number;
  position: number;
  power: number;
  light: number;
}

export interface StagePulse {
  light: number;
  bursts: StageBurst[];
}

function burst(reaction: Reaction, t: number): StageBurst | undefined {
  const age = t - reaction.start;
  const duration = reaction.cue === 'finish' ? 94 : 66;
  const power = strength[reaction.cue];
  if (!power || age >= duration) return;
  const light = power * Math.sin(Math.PI * Math.sqrt(age / duration)) ** 2;
  return { age, power, position: reaction.position, light };
}

export function stagePulse(match: MatchState | undefined, t: number): StagePulse | undefined {
  if (!match) return;
  const { reaction, previous, reducedMotion } = arenaReaction(match, t);
  if (!reaction || reducedMotion || reaction.cue === 'draw') return;
  // Keep particles already in flight through a second slam or a KO.
  // Overlapping lights share one peak so a combo can't wash out the stage.
  const current = burst(reaction, t);
  const tail = previous && burst(previous, t);
  if (!current && !tail) return;
  const bursts: StageBurst[] = [];
  if (tail) bursts.push(tail);
  if (current) bursts.push(current);
  return { bursts, light: Math.max(current?.light ?? 0, tail?.light ?? 0) };
}
