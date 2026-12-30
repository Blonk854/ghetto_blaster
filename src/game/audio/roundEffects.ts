import { MIX } from './outputMix';
import type { AudioCue, CharacterId, MatchState } from '../types';

// Start and duration in seconds in the stereo bank. Leave space for the
// next banner at tick 58 and the results screen after 78 winner ticks.
export const ROUND_EFFECTS = {
  roundBanner: [0, 0.9],
  secondRoundBanner: [0.9, 0.9],
  finalRoundBanner: [1.8, 0.9],
  fightBanner: [2.7, 0.6],
  ko: [3.3, 1.3],
  doubleKo: [4.6, 1.3],
  matchKo: [5.9, 1.65],
  victory: [7.55, 1.2],
  timeOver: [8.75, 1.04],
  draw: [9.79, 0.96],
  throwFinish: [10.75, 0.28],
  perfectVictory: [11.03, 1.2],
} as const;

export type RoundEffect = keyof typeof ROUND_EFFECTS;

type Slice = readonly [offset: number, duration: number];

// These triggers belong to the results animation, not the match winner banner.
export const VICTORY_POSES: Record<CharacterId, Partial<Record<AudioCue, Slice>>> = {
  soy: { swingHeavy: [12.23, 0.68] },
  damian: { swingLight: [12.91, 0.36], hitHeavy: [13.27, 0.5] },
  dylan: { swingHeavy: [13.77, 0.44], swingLight: [14.21, 0.54] },
  lorena: { wallJump: [14.75, 0.41], special: [15.16, 0.71] },
};

type RoundContext = Pick<MatchState,
  'phase' | 'roundNumber' | 'isMatchWinningFinish' | 'lastRoundOutcome' | 'winnerSlot' | 'fighters' | 'audioEvents'>;

export function roundCue(cue: AudioCue, match: RoundContext): AudioCue {
  if (cue === 'roundBanner') {
    if (match.phase === 'ROUND_END') return 'timeOver';
    if (match.roundNumber === 2) return 'secondRoundBanner';
    if (match.roundNumber >= 3) return 'finalRoundBanner';
  }
  if (cue === 'ko' && match.lastRoundOutcome?.kind === 'DOUBLE_KO') return 'doubleKo';
  if (cue === 'ko' && match.isMatchWinningFinish && match.lastRoundOutcome?.kind === 'KO') {
    // A finishing throw can leave just 18 ticks before the winner banner.
    return match.audioEvents.includes('announcerThrowKo') ? 'throwFinish' : 'matchKo';
  }
  if (cue === 'victory') {
    const slot = match.winnerSlot;
    if (slot === 'DRAW') return 'draw';
    if (match.lastRoundOutcome?.kind === 'KO' && slot === match.lastRoundOutcome.winner) {
      const winner = match.fighters[slot];
      if (winner.health === winner.maxHealth) return 'perfectVictory';
    }
  }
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
    return this.playSlice(ROUND_EFFECTS[cue], MIX.roundEffects);
  }

  playPose(id: CharacterId, cue: AudioCue): boolean {
    const slice = VICTORY_POSES[id][cue];
    return slice ? this.playSlice(slice) : false;
  }

  private playSlice([start, duration]: Slice, trim = 1): boolean {
    // A cached version may predate the victory pose recordings.
    if (!this.buffer || start + duration > this.buffer.duration + 0.001) return false;
    this.stop();
    const source = this.ctx.createBufferSource();
    const level = this.ctx.createGain();
    level.gain.value = trim;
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
