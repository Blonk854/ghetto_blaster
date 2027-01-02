import type { CrowdCue } from '../../crowd';
import { arenaReaction } from './arenaReaction';
import type { MatchState } from '../../types';

export interface Spectator {
  x?: number;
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
  peak: number;
  start: number;
  frames: number[];
  pace: number;
}

// Participation and full cheers out of 13. A catch gets a quick look
// around the ring, the landing gets a much bigger response.
const response: Record<CrowdCue, [number, number]> = {
  glance: [4, 0], gasp: [9, 5], cheer: [11, 9], roar: [13, 13],
  draw: [13, 0], finish: [13, 13],
};

interface Crowd {
  round: number;
  tick: number;
  actions: (Reaction | undefined)[];
}

// Small ink strokes behind the raised hands, in the spectator sheet's
// coordinate system so the accents share its parallax and camera zoom.
export function drawCheer(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, accent: number) {
  if (accent <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(x < 836 ? -scale : scale, scale);
  ctx.globalAlpha = accent;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#351B25';
  ctx.rotate(-1.35);
  for (let i = 0; i < 3; i++) {
    ctx.rotate(0.39);
    const start = 27 + 7 * accent;
    const end = start + (i === 1 ? 37 : 23) * accent;
    ctx.fillStyle = i === 1 ? '#FFF5B8' : '#FFB732';
    ctx.beginPath();
    ctx.moveTo(start, 0);
    ctx.lineTo(end, -5);
    ctx.lineTo(end - 2, 5);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  ctx.restore();
}

function ambientGesture(fan: Spectator, t: number) {
  const elapsed = (t + fan.period - fan.offset) % fan.period;
  const pause = Math.floor(fan.period / 2);
  const frames = elapsed < pause ? fan.idle : fan.watch;
  const age = elapsed < pause ? elapsed : elapsed - pause;
  return { frames, age, remaining: frames.length * fan.pace - age };
}

// Painted rows rise to their highest numbered pose, then settle. Replay
// the last part of the rise in both directions for a second fist pump or
// clap, even on rows whose original peak is one long held drawing.
function sustainCheer(frames: number[], repeats: number) {
  const top = frames.indexOf(Math.max(...frames));
  const rise = frames.slice(Math.max(0, top - 2), top);
  const pulse = [frames[top], frames[top], ...rise.slice().reverse(), ...rise];
  const extended = frames.slice(0, top);
  for (let i = 0; i < repeats; i++) extended.push(...pulse);
  return extended.concat(frames.slice(top));
}

// Keep the reactions local to a match. Rendering a paused frame twice must
// neither advance the audience nor turn one hit into two reactions.
type CrowdCache = WeakMap<MatchState, Crowd>;

function updateCrowd(
  crowds: CrowdCache, fans: Spectator[], match: MatchState, t: number,
  impact: ReturnType<typeof arenaReaction>['reaction'],
) {
  let crowd = crowds.get(match);
  if (!crowd || crowd.round !== match.roundNumber || t < crowd.tick) {
    crowd = { round: match.roundNumber, tick: -1, actions: [] };
    crowds.set(match, crowd);
  }
  if (crowd.tick === t) return crowd;
  crowd.tick = t;
  if (!impact || impact.start !== t) return crowd;

  const { cue, position } = impact;
  const [participation, cheers] = response[cue];
  const surge = cue === 'roar' || cue === 'finish' || cue === 'draw';
  for (const [row, fan] of fans.entries()) {
    // All seven painted backdrops use a 1672px coordinate system.
    const distance = Math.abs((fan.x ?? 836) / 1672 - position);
    const nearby = fan.x !== undefined && distance < 0.18;
    const interest = (Math.floor(t / 7) + row * 5) % 13;
    if (!nearby && interest >= participation) continue;
    const action = crowd.actions[row];
    const end = action ? action.start + action.pace * action.frames.length : 0;
    if (!surge && action && t < end + (cue === 'cheer' ? 0 : 14)) continue;

    const gesture = ambientGesture(fan, t);
    if (cue === 'glance' && gesture.remaining > 24) continue;
    const delay = 4 + Math.round(distance * 17) + (row * 3 + t) % 7;
    const cheering = interest < cheers || (nearby && cue === 'cheer');
    let frames = cheering ? fan.cheer : fan.notice;
    if (cue === 'finish' || cue === 'roar') {
      frames = sustainCheer(frames, cue === 'finish' ? 2 + row % 2 : 1);
    }
    const pace = nearby && surge ? 3 : 3 + (row + t) % 2;
    let start = t + Math.max(delay, surge ? 0 : gesture.remaining);

    // Keep an ongoing gesture through the delay. At a crescendo, join
    // the new sequence at a matching pose instead of lowering raised arms.
    if (action && action.start <= t && end > t) {
      const lead: number[] = [];
      for (let tick = t; tick < Math.min(start, end); tick += pace) {
        const step = Math.floor((tick - action.start) / action.pace);
        lead.push(action.frames[step]);
      }
      start = t;
      const join = frames.indexOf(lead[lead.length - 1]);
      frames = [...lead, ...frames.slice(Math.max(0, join))];
    }
    // Accent a handful of raised hands, timed to the actual peak drawing.
    const accent = cheering && (nearby || (row + t) % 3 === 0);
    const peak = accent ? start + pace * frames.indexOf(Math.max(...frames)) : -Infinity;
    crowd.actions[row] = { cue: t, start, frames, pace, peak };
  }
  return crowd;
}

export function createCrowdAnimator<T extends Spectator>(fans: T[]) {
  const crowds: CrowdCache = new WeakMap();
  return (t: number, match: MatchState | undefined, draw: (fan: T, row: number, frame: number, accent: number) => void) => {
    const audience = match && arenaReaction(match, t);
    const actions = match && updateCrowd(crowds, fans, match, t, audience?.reaction).actions;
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
      const age = action && !audience?.reducedMotion ? t - action.peak : Infinity;
      draw(fan, row, frame, age >= 0 && age < 18 ? Math.sin(Math.PI * age / 18) : 0);
    }
  };
}
