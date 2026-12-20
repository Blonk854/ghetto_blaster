import type { MatchState } from '../../types';

export interface Spectator {
  offset: number;
  period: number;
  pace: number;
  idle: number[];
  watch: number[];
  notice: number[];
  cheer: number[];
}

interface Reaction {
  cue: number;
  start: number;
  frames: number[];
  pace: number;
}

function newCrowd(match: MatchState, fans: Spectator[]) {
  return {
    round: match.roundNumber,
    tick: -1,
    health: match.fighters[0].health + match.fighters[1].health,
    finishing: false,
    actions: new Array<Reaction | undefined>(fans.length),
  };
}

function ambientGesture(fan: Spectator, t: number) {
  const elapsed = (t + fan.period - fan.offset) % fan.period;
  const pause = Math.floor(fan.period / 2);
  const frames = elapsed < pause ? fan.idle : fan.watch;
  const age = elapsed < pause ? elapsed : elapsed - pause;
  return { frames, age, remaining: frames.length * fan.pace - age };
}

// Keep the reactions local to a match. Rendering a paused frame twice must
// neither advance the audience nor turn one hit into two reactions.
type CrowdCache = WeakMap<MatchState, ReturnType<typeof newCrowd>>;

function updateCrowd(crowds: CrowdCache, fans: Spectator[], match: MatchState, t: number) {
  let crowd = crowds.get(match);
  if (!crowd || crowd.round !== match.roundNumber || t < crowd.tick) {
    crowd = newCrowd(match, fans);
    crowds.set(match, crowd);
  }
  if (crowd.tick === t) return crowd.actions;

  const [left, right] = match.fighters;
  const health = left.health + right.health;
  const damage = crowd.health - health;
  const finish = match.phase === 'ROUND_END' || match.phase === 'MATCH_OVER';
  const finale = finish && !crowd.finishing;
  crowd.tick = t;
  crowd.health = health;
  crowd.finishing = finish;
  if (!finale && damage <= 0) return crowd.actions;

  const bigHit = damage >= 80 || left.comboCount > 1 || right.comboCount > 1;
  for (const [row, fan] of fans.entries()) {
    const action = crowd.actions[row];
    if (action) {
      const end = action.start + action.pace * action.frames.length;
      if (t < end || (!finale && t < end + 18)) continue;
    }
    // Rotate attention by impact time. Quick strings can draw in more fans
    // without restarting anyone who's already in the middle of reacting.
    const interest = (Math.floor(t / 7) + row * 5) % 13;
    if (!finale && interest >= (bigHit ? 8 : 4)) continue;
    const cheer = finale || (bigHit && interest < 5);
    const delay = 7 + (row * 5 + t) % (finale ? 26 : 14);
    const gesture = ambientGesture(fan, t);
    // A distracted onlooker may miss a jab. Let a glance or laugh finish
    // before switching back to the ring, even on the winning blow.
    if (!finale && !bigHit && gesture.remaining > 24) continue;
    crowd.actions[row] = {
      cue: t,
      start: t + Math.max(delay, gesture.remaining),
      frames: cheer ? fan.cheer : fan.notice,
      pace: 3 + (row + t) % 2,
    };
  }
  return crowd.actions;
}

export function createCrowdAnimator<T extends Spectator>(fans: T[]) {
  const crowds: CrowdCache = new WeakMap();
  return (t: number, match: MatchState | undefined, draw: (fan: T, row: number, frame: number) => void) => {
    const actions = match && updateCrowd(crowds, fans, match, t);
    for (const [row, fan] of fans.entries()) {
      const action = actions?.[row];
      const gesture = ambientGesture(fan, t);
      const neutral = fan.watch[0];
      let frame = gesture.frames[Math.floor(gesture.age / fan.pace)] ?? neutral;
      if (action) {
        const step = Math.floor((t - action.start) / action.pace);
        // Let an existing gesture end during the reaction delay. Skip gestures
        // that would begin while waiting or join halfway through a cheer.
        const gestureStart = t - gesture.age;
        const end = action.start + action.frames.length * action.pace;
        if (gestureStart >= action.cue && gestureStart < end) frame = neutral;
        frame = action.frames[step] ?? frame;
      }
      draw(fan, row, frame);
    }
  };
}
