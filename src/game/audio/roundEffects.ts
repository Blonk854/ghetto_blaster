import type { AudioCue, MatchState } from '../types';

// Start and duration in seconds in the stereo bank. Leave space for the
// next banner at tick 58 and the results screen after 78 winner ticks.
export const ROUND_EFFECTS = {
  roundBanner: [0, 0.9],
  finalRoundBanner: [0.9, 0.9],
  fightBanner: [1.8, 0.6],
  ko: [2.4, 1.3],
  matchKo: [3.7, 1.65],
  victory: [5.35, 1.2],
  timeOver: [6.55, 0.8],
  draw: [7.35, 0.85],
} as const;

export type RoundEffect = keyof typeof ROUND_EFFECTS;

type RoundContext = Pick<MatchState, 'phase' | 'roundNumber' | 'isMatchWinningFinish' | 'lastRoundOutcome' | 'winnerSlot'>;

export function roundCue(cue: AudioCue, match: RoundContext): AudioCue {
  if (cue === 'roundBanner') {
    if (match.phase === 'ROUND_END') return 'timeOver';
    if (match.roundNumber >= 3) return 'finalRoundBanner';
  }
  // Double knockouts don't get the single winner's slow-motion finish.
  if (cue === 'ko' && match.isMatchWinningFinish && match.lastRoundOutcome?.kind === 'KO') return 'matchKo';
  if (cue === 'victory' && match.winnerSlot === 'DRAW') return 'draw';
  return cue;
}

export class RoundEffects {
  private buffer?: AudioBuffer;
  private active?: { source: AudioBufferSourceNode; level: GainNode };

  constructor(private ctx: AudioContext, private output: AudioNode) {
    void this.load();
  }

  private async load() {
    try {
      const response = await fetch('/assets/audio/rounds/rounds.wav');
      if (response.ok) this.buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
    } catch {
      // Fall back to an immediate synth cue. Never replay a late banner.
    }
  }

  play(cue: RoundEffect): boolean {
    if (!this.buffer) return false;
    this.stop();
    const [start, duration] = ROUND_EFFECTS[cue];
    const source = this.ctx.createBufferSource();
    const level = this.ctx.createGain();
    source.buffer = this.buffer;
    source.connect(level).connect(this.output);
    source.onended = () => {
      if (this.active?.source === source) this.active = undefined;
    };
    this.active = { source, level };
    source.start(this.ctx.currentTime, start, duration);
    return true;
  }

  stop() {
    if (!this.active) return;
    const { source, level } = this.active;
    this.active = undefined;
    const now = this.ctx.currentTime;
    level.gain.setTargetAtTime(0, now, 0.01);
    source.stop(now + 0.05);
  }
}
