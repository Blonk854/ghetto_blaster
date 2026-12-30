import { screenPan, spatialInput, type AudioCamera } from './spatialAudio';
import type { AudioCue, CharacterId, FighterRuntime, MatchState } from '../types';
import type { ArenaId } from '../venues';

// Each fighter has four forward steps, two retreats, takeoff, landing, pivot and stop.
// Shared wall and clothing sounds follow, then a pair of floor contacts per stage.
export const MOVEMENT_SLICE = 0.4;
const firstSlice: Record<CharacterId, number> = { soy: 0, damian: 10, dylan: 20, lorena: 30 };
const floorSlice: Record<ArenaId, number> = {
  soy: 44, damian: 46, dylan: 48, lorena: 50, lantern: 52, roller: 54, detroit: 56,
};
const clothRate: Record<CharacterId, number> = { soy: 1, damian: 0.84, dylan: 1.08, lorena: 1.15 };
type Mover = Pick<FighterRuntime, 'slot' | 'charId' | 'x' | 'state'>;

function footwork(slot: number) {
  return { step: slot, floor: slot, x: 0, travel: 0, lastFrame: -2, nextShift: 0 };
}

export class MovementEffects {
  private buffer?: AudioBuffer;
  private feet = [footwork(0), footwork(1)];
  private arena?: ArenaId;

  constructor(private ctx: AudioContext, private output: AudioNode) {
    void this.load();
  }

  private async load() {
    try {
      const response = await fetch('/assets/audio/movement/movement.wav');
      if (!response.ok) return;
      const buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
      // A cached copy of the old, shorter bank would play the wrong contacts.
      const slices = Math.max(...Object.values(floorSlice)) + 2;
      if (buffer.duration + 0.001 >= slices * MOVEMENT_SLICE) this.buffer = buffer;
    } catch {
      // The existing synth cues still work offline or while the bank loads.
    }
  }

  setArena(arena?: ArenaId) {
    this.arena = arena;
    this.feet = [footwork(0), footwork(1)];
  }

  // Observe only actual walking travel. Holding a direction against the wall,
  // getting pushed, or coming out of hitstop must not trigger a braking sound.
  update(state: MatchState, camera?: AudioCamera) {
    if (!this.buffer || state.phase !== 'FIGHTING' || state.hitstopFrames) return;
    const frame = state.frameCount;
    for (const f of state.fighters) {
      const foot = this.feet[f.slot];
      if (foot.lastFrame === frame) continue;
      const contiguous = foot.lastFrame === frame - 1;
      const walking = f.state === 'WALK_FWD' || f.state === 'WALK_BACK';
      const dx = contiguous && walking && (f.x - foot.x) * f.vx > 0 ? f.x - foot.x : 0;
      const pivot = dx * foot.travel < 0;
      const stop = f.state === 'IDLE' && f.stateFrame === 0;
      if (contiguous && frame >= foot.nextShift) {
        if ((pivot || stop) && Math.abs(foot.travel) >= 14) {
          this.contact(f, firstSlice[f.charId] + (pivot ? 8 : 9), 1, screenPan(f.x, camera), 0.35);
          foot.nextShift = frame + 8;
        } else if (f.stateFrame === 0 && (f.state === 'CROUCH_DOWN' || f.state === 'CROUCH_UP')) {
          this.sample(f.state === 'CROUCH_DOWN' ? 42 : 43, clothRate[f.charId], screenPan(f.x, camera));
          foot.nextShift = frame + 9;
        }
      }
      foot.travel = dx === 0 || pivot ? dx : foot.travel + dx;
      foot.x = f.x;
      foot.lastFrame = frame;
    }
  }

  play(cue: AudioCue, f: Mover, pitch: number, pan = screenPan(f.x)): boolean {
    if (!this.buffer) return false;
    const base = firstSlice[f.charId];
    const rate = 1 + (pitch - 1) * 0.45;
    switch (cue) {
      case 'step': {
        const step = this.feet[f.slot].step++;
        const offset = f.state === 'WALK_BACK' ? 4 + step % 2 : step % 4;
        this.contact(f, base + offset, rate, pan, 0.62);
        break;
      }
      case 'jump': this.contact(f, base + 6, rate, pan, 0.55); break;
      case 'land': this.contact(f, base + 7, rate, pan, 1.1); break;
      case 'wallJump': this.sample(40, rate, pan); break;
      case 'wallPush': this.sample(41, rate, pan); break;
      default: return false;
    }
    return true;
  }

  private contact(f: Mover, index: number, rate: number, pan: number, floorGain: number) {
    const output = spatialInput(this.ctx, this.output, pan, false);
    this.sample(index, rate, output);
    if (!this.arena) return;
    const floor = floorSlice[this.arena] + this.feet[f.slot].floor++ % 2;
    this.sample(floor, rate, output, floorGain);
  }

  private sample(index: number, rate: number, target: number | AudioNode, gain = 1) {
    if (!this.buffer) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffer;
    source.playbackRate.value = rate;
    const output = typeof target === 'number' ? spatialInput(this.ctx, this.output, target, false) : target;
    if (gain === 1) source.connect(output);
    else {
      const level = this.ctx.createGain();
      level.gain.value = gain;
      source.connect(level).connect(output);
    }
    source.start(this.ctx.currentTime, index * MOVEMENT_SLICE, MOVEMENT_SLICE);
  }
}
