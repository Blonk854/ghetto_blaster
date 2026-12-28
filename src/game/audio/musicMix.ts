import type { DrumKitStyle } from './musicEngine';

// Two short, filtered reflections, in sixteenth notes. Keep the rhythm section
// dry so a strong downbeat stays distinct from the fight effects.
const rooms = {
  boombap:    { taps: [1.5, 3], wet: 0.16, cutoff: 2450 },
  industrial: { taps: [0.5, 1], wet: 0.18, cutoff: 1650 },
  synthwave:  { taps: [3, 4],   wet: 0.22, cutoff: 3200 },
  mariachi:   { taps: [0.5, 1.5], wet: 0.13, cutoff: 3700 },
  taiko:      { taps: [1, 2],   wet: 0.15, cutoff: 2400 },
} satisfies Record<DrumKitStyle, { taps: number[]; wet: number; cutoff: number }>;

export function createMusicMix(
  ctx: AudioContext, bus: AudioNode, kit: DrumKitStyle, stepDuration: number
) {
  const room = rooms[kit];
  const melody = ctx.createGain();
  melody.connect(bus);

  function pan(position: number, destination: AudioNode) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = position;
    panner.connect(destination);
    return panner;
  }

  const reflections = ctx.createBiquadFilter();
  reflections.type = 'lowpass';
  reflections.frequency.value = room.cutoff;
  melody.connect(reflections);
  room.taps.forEach((steps, i) => {
    const delay = ctx.createDelay(1);
    delay.delayTime.value = steps * stepDuration;
    const level = ctx.createGain();
    level.gain.value = room.wet * (i ? 0.68 : 1);
    reflections.connect(delay).connect(level).connect(pan(i ? 0.78 : -0.78, bus));
  });

  // Return to the track bus upstream of pause, transitions and K.O. ducking.
  return {
    lead: pan(-0.09, melody),
    harmony: pan(0.28, melody),
    arp: pan(0.38, melody),
    pad: pan(-0.32, melody),
    hat: pan(-0.23, bus),
  };
}
