import type { FighterRuntime, InputState, MatchState, MoveButton } from '../types';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, RISE } from './constants';
import { footContact } from './footwork';

// Read edges even during hitstop. stateFrame advances on the next live tick,
// so a paused input ages exactly like the same input on that tick.
export function sampleRecovery(f: FighterRuntime, input: InputState, buttons: MoveButton[]): boolean {
  const r = f.recovery;
  if (!r || f.state !== 'KNOCKDOWN' || r.choice || buttons.length !== 1) return false;
  const key = buttons[0];
  if (key !== 'a1L' && key !== 'a2L') return false;
  r.tap = { tick: f.stateFrame + 1, delay: key === 'a2L', horizontal: Number(input.right) - Number(input.left) };
  return true;
}

// Called after both gravity landings and falls drawn entirely on the ground.
// Commit the buffered tap on impact or the first valid tap afterward.
export function chooseRecovery(f: FighterRuntime, opp: FighterRuntime) {
  const r = f.recovery;
  if (!r || r.choice || r.impact === undefined || f.state !== 'KNOCKDOWN') return;
  if (f.stateFrame - r.impact > RISE.late) {
    f.recovery = undefined;
    return;
  }
  const tap = r.tap;
  if (!tap || tap.tick < r.impact - RISE.early) return;
  r.tap = undefined;
  if (tap.delay) {
    r.choice = 'delayedRise';
    f.stunFrames += RISE.delayFrames;
  } else if (tap.horizontal === Math.sign(f.x - opp.x) && tap.horizontal !== 0) {
    r.choice = 'backRise';
  } else {
    r.choice = 'quickRise';
    f.stunFrames -= RISE.quickFrames;
  }
}

export function startRise(state: MatchState, f: FighterRuntime, opp: FighterRuntime) {
  // A throw or jump-over can leave the opponent behind the fallen fighter.
  // Read wake-up motions relative to the new side from the first pose.
  f.facing = opp.x >= f.x ? 1 : -1;
  const r = f.recovery;
  if (!r?.choice) return;
  f.defenseFeedback = { kind: r.choice, hitFrame: state.frameCount };
  if (r.choice === 'backRise') {
    const away = -f.facing;
    const room = away < 0 ? f.x - ARENA_LEFT : ARENA_RIGHT - f.x;
    r.retreat = away * Math.min(RISE.backDistance, Math.max(0, room));
    if (r.retreat) footContact(state, f, 'stop', f.x, GROUND_Y, '#B6E8FF', away);
  }
}

export function stepRetreat(f: FighterRuntime) {
  const distance = f.recovery?.retreat;
  if (!distance || f.stateFrame > 10) return;
  // Smoothstep over the lift. Both feet are stationary for the final plant.
  const ease = (t: number) => t * t * (3 - 2 * t);
  f.x += distance * (ease(f.stateFrame / 10) - ease((f.stateFrame - 1) / 10));
}
