import { STAGE_WIDTH } from '../engine/constants';
import type { AudioCue, CharacterId, FighterRuntime } from '../types';

// Four mono slices per fighter: two different foot contacts, takeoff, landing.
// Lorena's wall contact and push-off occupy the final two slots.
export const MOVEMENT_SLICE = 0.4;
const firstSlice: Record<CharacterId, number> = { soy: 0, damian: 4, dylan: 8, lorena: 12 };

export class MovementEffects {
  private buffer?: AudioBuffer;
  private nextFoot = [0, 1];

  constructor(private ctx: AudioContext, private output: AudioNode) {
    void this.load();
  }

  private async load() {
    try {
      const response = await fetch('/assets/audio/movement/movement.wav');
      if (response.ok) this.buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
    } catch {
      // The existing synth cues still work offline or while the bank loads.
    }
  }

  play(cue: AudioCue, f: Pick<FighterRuntime, 'slot' | 'charId' | 'x' | 'state'>, pitch: number): boolean {
    if (!this.buffer) return false;
    let index = firstSlice[f.charId];
    switch (cue) {
      case 'step':
        index += this.nextFoot[f.slot];
        this.nextFoot[f.slot] ^= 1;
        break;
      case 'jump': index += 2; break;
      case 'land': index += 3; break;
      case 'wallJump': index = 16; break;
      case 'wallPush': index = 17; break;
      default: return false;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = this.buffer;
    // Keep the pitch variation subtle enough to preserve the character's weight.
    const retreat = cue === 'step' && f.state === 'WALK_BACK';
    source.playbackRate.value = (retreat ? 0.94 : 1) * (1 + (pitch - 1) * 0.45);
    const stereo = this.ctx.createStereoPanner();
    stereo.pan.value = (f.x / STAGE_WIDTH - 0.5) * 1.25;
    source.connect(stereo).connect(this.output);
    source.start(this.ctx.currentTime, index * MOVEMENT_SLICE, MOVEMENT_SLICE);
    return true;
  }
}
