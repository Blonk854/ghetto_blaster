// Time ranges in the stereo recording. Each slice has a short silent tail.
export const SCREEN_EFFECTS = {
  sweep: [0, 0.3],
  clash: [0.3, 0.8],
  banner: [1.1, 0.55],
  stamp: [1.65, 0.1],
  exit: [1.75, 0.45],
  crowd: [2.2, 1.8],
} as const;

export class ScreenEffects {
  private buffer?: AudioBuffer;
  private crowd?: { source: AudioBufferSourceNode; gain: GainNode };

  constructor(private ctx: AudioContext, private output: AudioNode) {
    void this.load();
  }

  private async load() {
    try {
      const response = await fetch('/assets/audio/menu/showdown.wav');
      if (response.ok) this.buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
    } catch {
      // The synth layers still play on time if the recording is unavailable.
    }
  }

  play(
    cue: keyof typeof SCREEN_EFFECTS,
    level: number,
    { rate = 1, pan = 0, endPan = pan }: { rate?: number; pan?: number; endPan?: number } = {}
  ) {
    if (!this.buffer) return;
    const [offset, duration] = SCREEN_EFFECTS[cue];
    const now = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffer;
    source.playbackRate.value = rate;
    const gain = this.ctx.createGain();
    gain.gain.value = level;
    source.connect(gain);
    if (pan || endPan) {
      const stereo = this.ctx.createStereoPanner();
      stereo.pan.setValueAtTime(pan, now);
      stereo.pan.linearRampToValueAtTime(endPan, now + duration / rate);
      gain.connect(stereo).connect(this.output);
    } else {
      gain.connect(this.output);
    }
    source.start(now, offset, duration);
    if (cue === 'crowd') this.crowd = { source, gain };
  }

  stopCrowd() {
    if (!this.crowd) return;
    const now = this.ctx.currentTime;
    const { source, gain } = this.crowd;
    gain.gain.setTargetAtTime(0, now, 0.012);
    source.stop(now + 0.06);
    this.crowd = undefined;
  }
}
