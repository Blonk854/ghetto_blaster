import type { Difficulty } from '../types';

// Offsets and lengths in seconds. Short detents leave space between shuffle ticks.
export const CABINET = {
  cursor: [0, 0.08], stage: [0.08, 0.13], roll: [0.21, 0.06], volume: [0.27, 0.09],
  difficulty: [0.36, 0.14], confirm: [0.5, 0.29], back: [0.79, 0.2],
  open: [0.99, 0.22], close: [1.21, 0.18], randomPick: [1.39, 0.27],
  pause: [1.66, 0.32], resume: [1.98, 0.24], restart: [2.22, 0.32],
  unmute: [2.54, 0.2], replay: [2.74, 0.26], skip: [3, 0.12],
  soy: [3.12, 0.16], damian: [3.28, 0.16], dylan: [3.44, 0.16], lorena: [3.6, 0.16],
  switch: [3.76, 0.2], matchup: [3.96, 0.29], lock: [4.25, 0.31],
  stageLock: [4.56, 0.31], streak: [4.87, 0.36],
  title: [5.23, 0.34], logo: [5.57, 0.46],
} as const;
export type MenuAction = 'open' | 'close' | 'pause' | 'resume' | 'restart' | 'unmute' | 'randomPick' | 'replay' | 'skip';
export type MenuMove = 'cursor' | 'stage' | 'roll' | 'volume' | Difficulty;
export const DIFFICULTY_RATE: Record<Difficulty, number> = { easy: 0.83, medium: 1, hard: 1.22 };

export class CabinetEffects {
  private buffer?: AudioBuffer;

  constructor(private ctx: AudioContext) {
    void this.load();
  }

  private async load() {
    try {
      const response = await fetch('/assets/audio/menu/cabinet.wav');
      if (!response.ok) return;
      const decoded = await this.ctx.decodeAudioData(await response.arrayBuffer());
      // The legacy one-second recording uses a different layout.
      const [start, length] = CABINET.logo;
      if (decoded.duration + 0.001 >= start + length) this.buffer = decoded;
    } catch {
      // The caller can play a synth immediately. Never replay an old input.
    }
  }

  play(output: AudioNode, cue: keyof typeof CABINET, rate = 1, delay = 0): boolean {
    if (!this.buffer) return false;
    const [offset, duration] = CABINET[cue];
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffer;
    source.playbackRate.value = rate;
    source.connect(output);
    source.start(this.ctx.currentTime + delay, offset, duration);
    return true;
  }
}
