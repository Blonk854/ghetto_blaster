import { spatialInput } from './spatialAudio';

// Recording order in moves.wav. Each mono slice includes its own release
// and a short silent tail so consecutive moves can overlap cleanly.
export const SPECIAL_SLICE = 0.6;
export const SPECIAL_EFFECTS = [
  'waveCharge', 'waveRelease', 'hurricaneStart', 'hurricaneTurn', 'uppercut',
  'discGolf', 'discThrow', 'flashKick',
  'kiCharge', 'kiRelease', 'rapidStart', 'rapidKick', 'birdStart', 'birdTurn',
  'barge', 'lariat', 'clothesline', 'armSweep', 'reach', 'scoop',
  'driverTurn', 'dive', 'backArch', 'ringCrash',
  'hurricaneReturn', 'hurricaneFinish', 'uppercutRise', 'flashArc',
  'rapidReturn', 'rapidFinish', 'birdReturn', 'birdFinish',
  'bargeRush', 'armReturn', 'clotheslineFinish', 'docksideDrop',
  'driverDrop', 'atomicLift', 'atomicDive', 'suplexPickup',
] as const;
export type SpecialEffect = typeof SPECIAL_EFFECTS[number];

const rates = [1, 1.035, 0.978, 1.014];
const slices = new Map<string, number>(SPECIAL_EFFECTS.map((cue, index) => [cue, index]));

export class SpecialEffects {
  private buffer?: AudioBuffer;
  private nextTake = new Uint8Array(SPECIAL_EFFECTS.length);

  constructor(private ctx: AudioContext, private output: AudioNode) {
    void this.load();
  }

  private async load() {
    try {
      const response = await fetch('/assets/audio/specials/moves.wav');
      if (response.ok) this.buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
    } catch {
      // Keep the synth and original disc samples available during a failed load.
    }
  }

  play(cue: string, pan?: number): boolean {
    const index = slices.get(cue);
    if (index === undefined || !this.buffer) return false;
    // Older cached banks contain the original cues only. Fall back for missing slices.
    if ((index + 1) * SPECIAL_SLICE > this.buffer.duration + 0.001) return false;
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffer;
    // Detune repeated passes slightly, including simultaneous mirror attacks.
    source.playbackRate.value = rates[this.nextTake[index]++ % rates.length];
    source.connect(spatialInput(this.ctx, this.output, pan));
    source.start(this.ctx.currentTime, index * SPECIAL_SLICE, SPECIAL_SLICE);
    return true;
  }
}
