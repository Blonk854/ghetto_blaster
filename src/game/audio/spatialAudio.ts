import type { MatchCameraState } from '../engine/camera';
import { STAGE_WIDTH } from '../engine/constants';
import type { MatchState } from '../types';

export type AudioCamera = Pick<MatchCameraState, 'x' | 'zoom'>;

// Match the renderer's transform, keeping some signal in the far ear at the walls.
export function screenPan(x: number, camera?: AudioCamera): number {
  const offset = (x - (camera?.x ?? STAGE_WIDTH / 2)) * (camera?.zoom ?? 1);
  return Math.max(-0.74, Math.min(0.74, offset * 1.48 / STAGE_WIDTH));
}

export function spatialInput(ctx: AudioContext, output: AudioNode, pan?: number, compensate = true): AudioNode {
  if (pan === undefined || !ctx.createStereoPanner) return output;
  const stereo = ctx.createStereoPanner();
  stereo.pan.value = pan;
  stereo.connect(output);
  // A mono sample previously sent straight to stereo played at unity in both
  // channels. Restore that centre level for banks mixed before equal-power pan.
  if (!compensate) return stereo;
  const trim = ctx.createGain();
  trim.gain.value = Math.SQRT2;
  trim.connect(stereo);
  return trim;
}

interface Flight {
  source: AudioBufferSourceNode;
  level: GainNode;
  stereo: StereoPannerNode;
}

// The launch stays at the hand. A quiet rush follows the live projectile,
// including hitstop, early blocks and mid-air clashes.
export class ProjectileAudio {
  private active = new Map<number, Flight>();

  constructor(private ctx: AudioContext, private noise: AudioBuffer, private output: AudioNode) {}

  update(state: MatchState, camera?: AudioCamera) {
    if (state.phase !== 'FIGHTING') return this.stop();
    const now = this.ctx.currentTime;
    for (const [id, flight] of this.active) {
      if (!state.projectiles.some(p => p.id === id)) this.fade(id, flight);
    }
    for (const p of state.projectiles) {
      const pan = screenPan(p.x, camera);
      const flight = this.active.get(p.id);
      if (flight) {
        flight.stereo.pan.setTargetAtTime(pan, now, 0.012);
        continue;
      }
      const owner = state.fighters[p.ownerSlot].charId;
      const source = this.ctx.createBufferSource();
      source.buffer = this.noise;
      source.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = owner === 'dylan' ? 1950 : owner === 'lorena' ? 1120 : 620;
      filter.Q.value = owner === 'dylan' ? 5 : 2.5;
      const level = this.ctx.createGain();
      level.gain.value = 0;
      level.gain.setTargetAtTime(owner === 'soy' ? 0.47 : 0.38, now, 0.05);
      const stereo = this.ctx.createStereoPanner();
      stereo.pan.value = pan;
      source.connect(filter).connect(level).connect(stereo).connect(this.output);
      // Bound the loop even if a background demo stops receiving simulation ticks.
      source.start(now, p.ownerSlot * 0.17, p.framesLeft / 60 + 1);
      source.onended = () => {
        if (this.active.get(p.id)?.source === source) this.active.delete(p.id);
      };
      this.active.set(p.id, { source, level, stereo });
    }
  }

  private fade(id: number, { source, level }: Flight) {
    const now = this.ctx.currentTime;
    level.gain.setTargetAtTime(0, now, 0.006);
    source.stop(now + 0.04);
    this.active.delete(id);
  }

  stop() {
    for (const [id, flight] of this.active) this.fade(id, flight);
  }
}
