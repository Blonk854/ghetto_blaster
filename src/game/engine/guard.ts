import type { FighterRuntime, InputState, MoveData } from '../types';
import { GROUND_Y, WAKEUP_FRAMES } from './constants';
import { toRelativeNumpad } from './inputs';

export const PERFECT_BLOCK = { window: 3, stunReduction: 4, retry: 10 } as const;

// A splash can cross over after the defender steps. Input and collision must
// agree on the new side, including the first tick across the opponent.
export function splashFacing(f: FighterRuntime, attacker: FighterRuntime): 1 | -1 {
  if (f.y < GROUND_Y) return f.facing;
  if (f.x === attacker.x) return attacker.facing === 1 ? -1 : 1;
  return attacker.x > f.x ? 1 : -1;
}

function canGuard(f: FighterRuntime, facing: 1 | -1): boolean {
  if (f.y < GROUND_Y) return false;
  switch (f.state) {
    case 'IDLE': case 'WALK_BACK':
    case 'CROUCH': case 'CROUCH_DOWN': case 'CROUCH_UP':
    case 'BLOCK_STAND': case 'BLOCK_CROUCH':
      return true;
    case 'WALK_FWD':
      return facing !== f.facing;
    default:
      return false;
  }
}

export function isBlockingMove(f: FighterRuntime, level: MoveData['hitLevel'], input: InputState, facing = f.facing) {
  if (!canGuard(f, facing)) return false;
  const dir = toRelativeNumpad(input, facing);
  if (dir === 1) return level !== 'overhead';
  return (dir === 4 || dir === 7) && level !== 'low';
}

// Use physical key edges. Changing height or crossing sides while holding a
// direction must never renew the window. Only live simulation ticks age it.
export function sampleGuard(f: FighterRuntime, opp: FighterRuntime, input: InputState, tick: number) {
  const facing = f.state === 'WAKEUP' ? (opp.x >= f.x ? 1 : -1)
    : opp.currentMove?.anim === 'siberianSplash' ? splashFacing(f, opp) : f.facing;
  const back = facing === 1 ? -1 : 1;
  const key = facing === 1 ? 'left' : 'right';
  // A late guard tap during the rise can cover the first actionable frame.
  const waking = f.state === 'WAKEUP' && f.stateFrame > WAKEUP_FRAMES - PERFECT_BLOCK.window;
  const held = input[key] && input.left !== input.right && (waking || canGuard(f, facing));
  if (f.guardPress) {
    if (tick - f.guardPress.tick >= PERFECT_BLOCK.retry) f.guardPress = undefined;
    else {
      // A missed attempt cannot be refreshed by tapping repeatedly.
      if (!held || f.guardPress.back !== back) f.guardPress.back = 0;
      return;
    }
  }
  if (held && !f.prevInput[key]) f.guardPress = { tick, back };
}

/** Only called after the guard has passed direction, height and throw checks. */
export function consumePerfectBlock(f: FighterRuntime, tick: number): boolean {
  const press = f.guardPress;
  if (!press || press.back !== -f.facing || tick < press.tick || tick - press.tick >= PERFECT_BLOCK.window) return false;
  // A successful guard can be timed again on the next hit of a flurry.
  f.guardPress = undefined;
  return true;
}
