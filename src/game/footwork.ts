import type { FighterRuntime } from './types';

export function createStride() {
  return { x: 0, travel: 0, lastFrame: -2, nextShift: 0 };
}

export type Stride = ReturnType<typeof createStride>;

// Audio and the simulation observe the same shifts with independent clocks.
// Only accumulate real walking distance, never a push or a hitstop gap.
export function trackShift(foot: Stride, f: FighterRuntime, frame: number) {
  if (foot.lastFrame === frame) return;
  const contiguous = foot.lastFrame === frame - 1;
  const walking = f.state === 'WALK_FWD' || f.state === 'WALK_BACK';
  const dx = contiguous && walking && (f.x - foot.x) * f.vx > 0 ? f.x - foot.x : 0;
  const pivot = dx * foot.travel < 0;
  const stop = f.state === 'IDLE' && f.stateFrame === 0;
  let shift: 'pivot' | 'stop' | 'crouch' | 'rise' | undefined;
  if (contiguous && frame >= foot.nextShift) {
    if ((pivot || stop) && Math.abs(foot.travel) >= 14) {
      shift = pivot ? 'pivot' : 'stop';
      foot.nextShift = frame + 8;
    } else if (f.stateFrame === 0 && (f.state === 'CROUCH_DOWN' || f.state === 'CROUCH_UP')) {
      shift = f.state === 'CROUCH_DOWN' ? 'crouch' : 'rise';
      foot.nextShift = frame + 9;
    }
  }
  foot.travel = dx === 0 || pivot ? dx : foot.travel + dx;
  foot.x = f.x;
  foot.lastFrame = frame;
  return shift;
}
