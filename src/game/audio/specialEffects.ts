// Recording order in moves.wav. Each mono slice includes its own release
// and a short silent tail so consecutive moves can overlap cleanly.
export const SPECIAL_SLICE = 0.6;
export const SPECIAL_EFFECTS = [
  'waveCharge', 'waveRelease', 'hurricaneStart', 'hurricaneTurn', 'uppercut',
  'discGolf', 'discThrow', 'flashKick',
  'kiCharge', 'kiRelease', 'rapidStart', 'rapidKick', 'birdStart', 'birdTurn',
  'barge', 'lariat', 'clothesline', 'armSweep', 'reach', 'scoop',
  'driverTurn', 'dive', 'backArch', 'ringCrash',
] as const;
export type SpecialEffect = typeof SPECIAL_EFFECTS[number];

const slices = new Map<string, number>(SPECIAL_EFFECTS.map((cue, index) => [cue, index]));

export class SpecialEffects {
  private buffer?: AudioBuffer;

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

  play(cue: string): boolean {
    const index = slices.get(cue);
    if (index === undefined || !this.buffer) return false;
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffer;
    source.connect(this.output);
    source.start(this.ctx.currentTime, index * SPECIAL_SLICE, SPECIAL_SLICE);
    return true;
  }
}
