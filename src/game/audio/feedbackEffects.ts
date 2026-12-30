import { MIX } from './outputMix';
import type { FeedbackCue } from '../matchFeedback';

// Each combo accent leaves the initial strike transient clear. The warning
// is a single clip so stopping it also silences the second beat.
export const FEEDBACK_SLICES = {
  combo2: [0, 0.16],
  combo3: [0.16, 0.18],
  combo5: [0.34, 0.24],
  combo8: [0.58, 0.32],
  criticalHealth: [0.90, 0.60],
} satisfies Record<FeedbackCue, [number, number]>;

export class FeedbackEffects {
  private buffer?: AudioBuffer;
  private active = new Map<AudioBufferSourceNode, GainNode>();

  constructor(private ctx: AudioContext, private output: AudioNode) {
    void this.load();
  }

  private async load() {
    try {
      const response = await fetch('/assets/audio/feedback/feedback.wav');
      if (response.ok) this.buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
    } catch {
      // Use the short synth fallback without replaying missed milestones.
    }
  }

  play(cue: FeedbackCue, slot?: 0 | 1): boolean {
    if (!this.buffer) return false;
    const [offset, duration] = FEEDBACK_SLICES[cue];
    const source = this.ctx.createBufferSource();
    const level = this.ctx.createGain();
    level.gain.value = cue === 'criticalHealth' ? MIX.critical : MIX.combo;
    const stereo = this.ctx.createStereoPanner();
    // Follow the HUD even after a cross-up. Both critical bars share one centered warning.
    stereo.pan.value = slot === undefined ? 0 : slot === 0 ? -0.36 : 0.36;
    source.buffer = this.buffer;
    source.connect(level).connect(stereo).connect(this.output);
    this.active.set(source, level);
    source.onended = () => this.active.delete(source);
    source.start(this.ctx.currentTime, offset, duration);
    return true;
  }

  stop() {
    const now = this.ctx.currentTime;
    for (const [source, level] of this.active) {
      level.gain.setTargetAtTime(0, now, 0.006);
      source.stop(now + 0.03);
    }
    this.active.clear();
  }
}
