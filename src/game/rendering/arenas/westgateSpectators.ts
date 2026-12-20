import type { MatchState } from '../../types';

// The first five drawings of each row are conversational. The next ten go
// from watching the match to a full cheer. Repeated frames hold a beat.
const fans = [
  { // The man in the varsity jacket gestures, then waits for a reply.
    x: 497, y: 685, offset: 16, period: 329, pace: 6,
    idle: [0, 1, 2, 3, 4, 4, 4, 3, 2, 2, 3, 3, 2, 1],
    watch: [0, 1, 2, 2, 1],
    notice: [6, 7, 8, 9, 9, 8, 7, 6],
    cheer: [6, 7, 8, 9, 10, 11, 12, 13, 14, 14, 14, 13, 12, 11, 10, 8, 7, 6],
  },
  { // Laugh, unfold arms, applaud.
    x: 568, y: 682, offset: 55, period: 329, pace: 5,
    idle: [1, 1, 2, 3, 4, 4, 3, 2, 3, 3, 2, 1, 1, 0],
    watch: [0, 1, 1, 1, 2, 2, 1, 1],
    notice: [5, 6, 7, 8, 8, 7, 6, 5],
    cheer: [6, 7, 8, 9, 10, 11, 12, 11, 10, 11, 12, 13, 14, 13, 12, 11, 10, 9, 8, 7, 6],
  },
  { // Peek over the sunglasses.
    x: 624, y: 684, offset: 122, period: 397, pace: 6,
    idle: [1, 2, 3, 4, 4, 4, 4, 3, 3, 2, 1],
    watch: [5, 6, 6, 6, 6, 5],
    notice: [5, 6, 6, 7, 8, 8, 7, 6, 5],
    cheer: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 14, 13, 12, 11, 9, 8, 7, 6, 5],
  },
  { // Look over at the others, then mimic the fighters' guard.
    x: 846, y: 677, offset: 68, period: 247, pace: 5,
    idle: [4, 3, 2, 1, 0, 0, 0, 1, 2, 3, 4],
    watch: [5, 6, 7, 8, 8, 7, 6, 5],
    notice: [6, 7, 8, 9, 10, 9, 8, 7, 6],
    cheer: [6, 7, 8, 9, 10, 11, 12, 13, 14, 14, 13, 12, 13, 12, 11, 10, 9, 8, 7, 6],
  },
  { // Tuck back windblown hair. A clap can lead into both hands going up.
    x: 919, y: 676, offset: 174, period: 383, pace: 5,
    idle: [1, 2, 3, 4, 4, 4, 3, 3, 2, 1],
    watch: [0, 6, 7, 8, 9, 8, 7, 8, 9, 8, 7, 6],
    notice: [6, 7, 8, 9, 10, 11, 8, 9, 8, 7, 6],
    cheer: [6, 7, 8, 9, 10, 11, 12, 13, 14, 14, 14, 14, 13, 12, 11, 10, 9, 8, 7, 6],
  },
  { // Look up from the crate, sit upright, point out the action.
    x: 999, y: 678, offset: 6, period: 277, pace: 7,
    idle: [1, 1, 2, 2, 2, 1, 0, 3, 4],
    watch: [0, 3, 3, 4, 1, 1, 0],
    notice: [6, 7, 8, 8, 7, 7, 6],
    cheer: [6, 7, 8, 9, 10, 11, 12, 13, 14, 14, 14, 13, 12, 11, 10, 8, 7, 6],
  },
];

interface Reaction {
  cue: number;
  start: number;
  frames: number[];
  pace: number;
}

function newCrowd(match: MatchState) {
  return {
    round: match.roundNumber,
    tick: -1,
    health: match.fighters[0].health + match.fighters[1].health,
    finishing: false,
    actions: new Array<Reaction | undefined>(fans.length),
  };
}

type Fan = typeof fans[number];

function ambientGesture(fan: Fan, t: number) {
  const elapsed = (t + fan.period - fan.offset) % fan.period;
  const pause = Math.floor(fan.period / 2);
  const frames = elapsed < pause ? fan.idle : fan.watch;
  const age = elapsed < pause ? elapsed : elapsed - pause;
  return { frames, age, remaining: frames.length * fan.pace - age };
}

// Keep the reactions local to a match. Rendering a paused frame twice must
// neither advance the audience nor turn one hit into two reactions.
const crowds = new WeakMap<MatchState, ReturnType<typeof newCrowd>>();

function updateCrowd(match: MatchState, t: number) {
  let crowd = crowds.get(match);
  if (!crowd || crowd.round !== match.roundNumber || t < crowd.tick) {
    crowd = newCrowd(match);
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

export function drawSpectators(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, t: number, match?: MatchState) {
  const actions = match && updateCrowd(match, t);
  ctx.fillStyle = 'rgba(19, 13, 30, 0.48)';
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
    ctx.beginPath();
    ctx.ellipse(fan.x, fan.y - 1, 26, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // HD cells share a shoe pivot at (96, 258) and draw at the original scale.
    ctx.drawImage(sheet, frame * 192, row * 264, 192, 264, fan.x - 64, fan.y - 172, 128, 176);
  }
}
