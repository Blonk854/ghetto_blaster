import { createStride, trackShift } from '../footwork';
import type { FighterRuntime, FootContact, MatchState } from '../types';
import { cueMovement, spawnEffect } from './combatHelpers';
import { GROUND_Y } from './constants';

// Horizontal centers of planted soles, measured from the facing-right
// sprite pivot on the two walk contact drawings for each direction.
function plantedSole(f: FighterRuntime) {
  const back = f.state === 'WALK_BACK';
  switch (f.charId) {
    case 'soy': return back ? (f.animFrame === 1 ? -50 : 40) : (f.animFrame === 1 ? 40 : -62);
    case 'damian': return f.animFrame === 0 || f.animFrame === 3 ? -74 : 66;
    case 'dylan': return back ? (f.animFrame === 1 ? -44 : 15) : (f.animFrame === 1 ? 10 : -16);
    case 'lorena': return back ? (f.animFrame === 4 ? -44 : 17) : (f.animFrame === 4 ? 44 : -29);
  }
}

export function footContact(
  state: MatchState, f: FighterRuntime, kind: FootContact['kind'],
  x = f.x, y = GROUND_Y, color = '#CBD5E1', direction = Math.sign(f.vx),
) {
  const wall = kind === 'wallJump' || kind === 'wallPush';
  if (kind === 'step') x += f.facing * plantedSole(f);
  const fx = spawnEffect(state, wall ? 'wallDust' : 'dust', x, y, color, f.facing);
  fx.contact = { kind, slot: f.slot, direction };
  fx.maxFrames = wall ? (kind === 'wallPush' ? 17 : 10) : 24;
  if (kind !== 'pivot' && kind !== 'stop') cueMovement(state, f, kind);
}

export function finishFootwork(state: MatchState, startX1: number, startX2: number) {
  // Landing clears velocity before the pushboxes resolve. Use actual
  // displacement for the spray and anchor it at the final contact point.
  for (const fx of state.effects) {
    if (fx.frame || fx.contact?.kind !== 'land') continue;
    const f = state.fighters[fx.contact.slot];
    fx.x = f.x;
    fx.contact.direction = Math.sign(f.x - (f.slot === 0 ? startX1 : startX2));
  }
  if (state.hitstopFrames) return;
  for (const f of state.fighters) {
    const stride = f.stride ??= createStride();
    const travel = Math.sign(stride.travel);
    const shift = trackShift(stride, f, state.frameCount);
    if (shift === 'pivot' || shift === 'stop') {
      footContact(state, f, shift, f.x + travel * 38, GROUND_Y, '#CBD5E1', travel);
    }
  }
}
