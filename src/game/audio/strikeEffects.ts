import type { AudioCue, CharacterId, MoveButton, MoveId, StrikeSource } from '../types';
import { screenPan, spatialInput } from './spatialAudio';

// Longer, positional recordings for energy bursts and armour resonance.
export const COLLISION_SLICE = 0.5;
export const COLLISIONS = [
  'waveHit', 'kiHit', 'discHit', 'energyClash', 'discClash',
  'armorLight', 'armorHeavy', 'armorProjectile',
] as const;
export type CollisionEffect = typeof COLLISIONS[number];

// Each pair contains two takes. Six shared swings precede six hits per
// attacker in button order, then light, medium, heavy and projectile guards.
export const STRIKE_SLICE = 0.32;
const firstHit: Record<CharacterId, number> = { soy: 6, damian: 12, dylan: 18, lorena: 24 };
const firstGuard = 30;
const buttons: Record<MoveButton, number> = { a1L: 0, a1M: 1, a1H: 2, a2L: 3, a2M: 4, a2H: 5 };
const normals: Partial<Record<MoveId, number>> = {
  ...buttons, crouchA1: buttons.a1L, crouchA2: buttons.a2H, airA1: buttons.a1M, airA2: buttons.a2M,
};
const swingPeakTicks = [3, 5, 8, 3, 6, 9];

export function strikeSound(cue: AudioCue, strike: StrikeSource) {
  if (strike === 'projectile') return cue === 'block' ? { pair: firstGuard + 3, rate: 1 } : undefined;
  if ('collision' in strike) return { pair: COLLISIONS.indexOf(strike.collision), rate: 1, x: strike.x };
  const { attacker, move } = strike;
  const button = normals[move.id];
  if (cue === 'block') {
    // Quick flurries should leave room for the next contact and the heavier finisher.
    const strength = button !== undefined ? button % 3 : move.hitstop <= 4 ? 0 : 2;
    return { pair: firstGuard + strength, rate: 1 };
  }
  if (button === undefined || move.isCommandGrab || move.isSpecial) return;
  if (cue === 'hitLight' || cue === 'hitHeavy') return { pair: firstHit[attacker] + button, rate: 1 };
  if (cue === 'swingLight' || cue === 'swingHeavy') {
    // Crest before the active frame. Bound the stretch on unusually fast or slow moves.
    const rate = swingPeakTicks[button] / Math.max(1, move.startup - 2);
    return { pair: button, rate: Math.max(0.76, Math.min(1.35, rate)) };
  }
}

export class StrikeEffects {
  private buffer?: AudioBuffer;
  private collisions?: AudioBuffer;
  private nextTake = new Uint8Array(firstGuard + 4);
  private nextCollision = new Uint8Array(COLLISIONS.length);

  constructor(private ctx: AudioContext, private output: AudioNode) {
    void this.load('strikes').then(buffer => { this.buffer = buffer; });
    void this.load('collisions').then(buffer => { this.collisions = buffer; });
  }

  private async load(name: 'strikes' | 'collisions') {
    try {
      const response = await fetch(`/assets/audio/strikes/${name}.wav`);
      if (response.ok) return await this.ctx.decodeAudioData(await response.arrayBuffer());
    } catch {
      // A late or unavailable bank leaves the original synth cues in place.
    }
  }

  play(cue: AudioCue, strike: StrikeSource, pitch: number, pan?: number): boolean {
    const sound = strikeSound(cue, strike);
    if (!sound) return false;
    const { pair, rate, x } = sound;
    const buffer = x === undefined ? this.buffer : this.collisions;
    if (!buffer) return false;
    const takes = x === undefined ? this.nextTake : this.nextCollision;
    const duration = x === undefined ? STRIKE_SLICE : COLLISION_SLICE;
    const index = pair * 2 + takes[pair];
    takes[pair] ^= 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate * (1 + (pitch - 1) * 0.4);
    const position = pan ?? (x === undefined ? undefined : screenPan(x));
    source.connect(spatialInput(this.ctx, this.output, position, x === undefined));
    source.start(this.ctx.currentTime, index * duration, duration);
    return true;
  }
}
