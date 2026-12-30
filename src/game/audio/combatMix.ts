import type { AudioCue } from '../types';

// Relative gains and hold times in seconds. Leave jabs, blocks and movement
// alone so a string of quick contacts doesn't continually pump the soundtrack.
const intro = { music: 0.62, stage: 0.68, hold: 0.79 };
const heavy = { music: 0.76, stage: 0.61, hold: 0.105 };
const slam = { music: 0.62, stage: 0.44, hold: 0.17 };
export const COMBAT_MIX: Partial<Record<AudioCue, typeof heavy>> = {
  hitHeavy: heavy,
  armor: heavy,
  bodyFall: heavy,
  projectileClash: slam,
  slam,
  roundBanner: intro,
  secondRoundBanner: intro,
  finalRoundBanner: { music: 0.53, stage: 0.64, hold: 0.86 },
  fightBanner: { music: 0.56, stage: 0.65, hold: 0.39 },
  timeOver: { music: 0.59, stage: 0.62, hold: 1.05 },
  doubleKo: { music: 0.45, stage: 0.32, hold: 1.15 },
  ko: { music: 0.45, stage: 0.32, hold: 1.15 },
  throwFinish: { music: 0.45, stage: 0.42, hold: 0.28 },
  matchKo: { music: 0.45, stage: 0.32, hold: 1.25 },
};

// Schedule the recovery on the audio clock so it follows context suspension.
// Only the deepest dip owns the hold, even for simultaneous impacts.
export class DuckingBus {
  readonly input: GainNode;
  private until = 0;
  private depth = 1;

  constructor(private ctx: AudioContext, output: AudioNode) {
    this.input = ctx.createGain();
    this.input.connect(output);
  }

  duck(factor: number, hold: number) {
    const now = this.ctx.currentTime;
    if (now < this.until && factor > this.depth) return;
    this.depth = factor;
    this.until = Math.max(this.until, now + hold);
    const gain = this.input.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(factor, now, 0.009);
    gain.setTargetAtTime(1, this.until, 0.095);
  }

  reset() {
    if (!this.until) return;
    this.until = 0;
    const now = this.ctx.currentTime;
    this.input.gain.cancelScheduledValues(now);
    this.input.gain.setTargetAtTime(1, now, 0.025);
  }
}
