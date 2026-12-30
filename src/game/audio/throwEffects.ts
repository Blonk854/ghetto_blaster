import { screenPan } from './spatialAudio';
import type { AudioCue, CharacterId, FighterRuntime } from '../types';

// Two alternating takes per cue. The floor recordings include the short
// rebound, so there is no second collision or crowd reaction to schedule.
export const THROW_SLICE = 0.4;
export const THROW_CUES = [
  'throwReach', 'grab', 'throwLift', 'throwTurn', 'airRelease',
  'slam', 'bodyFall', 'getUp', 'footPlant',
] as const;
export type ThrowCue = typeof THROW_CUES[number];
const pairs = new Map<string, number>(THROW_CUES.map((cue, i) => [cue, i]));
const rates: Record<CharacterId, number> = { soy: 1, damian: 0.85, dylan: 1.07, lorena: 1.16 };

export class ThrowEffects {
  private buffer?: AudioBuffer;
  private nextTake = new Uint8Array(THROW_CUES.length);

  constructor(private ctx: AudioContext, private output: AudioNode) {
    void this.load();
  }

  private async load() {
    try {
      const response = await fetch('/assets/audio/throws/throws.wav');
      if (response.ok) this.buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
    } catch {
      // The sound engine can still play synthesized catches and impacts.
    }
  }

  play(cue: AudioCue, fighter: Pick<FighterRuntime, 'charId' | 'x'>, pitch: number, pan = screenPan(fighter.x)): boolean {
    const pair = pairs.get(cue);
    if (pair === undefined || !this.buffer) return false;
    const index = pair * 2 + this.nextTake[pair];
    this.nextTake[pair] ^= 1;
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffer;
    source.playbackRate.value = rates[fighter.charId] * (1 + (pitch - 1) * 0.4);
    const stereo = this.ctx.createStereoPanner();
    stereo.pan.value = pan;
    source.connect(stereo).connect(this.output);
    source.start(this.ctx.currentTime, index * THROW_SLICE, THROW_SLICE);
    return true;
  }
}
