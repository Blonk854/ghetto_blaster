// Trims are relative to the unmodified strike, movement and menu banks.
// Keep them separate from the player's two saved volume controls.
const db = (value: number) => 10 ** (value / 20);

export const MIX = {
  music: 0.42,
  announcer: db(-3.5),
  versusAccent: db(-1.5),
  fighterLine: db(-2),
  fighterReaction: db(-3),
  roundEffects: db(-2),
  crowdReaction: db(-2),
  combo: db(4),
  critical: db(2),
};

export function createOutputMix(ctx: AudioContext) {
  // WaveShaper clamps its input at +/-1. Allow the sum to reach +/-2 before
  // that clamp, restoring unity gain below the knee in the transfer curve.
  const sum = ctx.createGain();
  const headroom = 2;
  sum.gain.value = 1 / headroom;
  const guard = ctx.createWaveShaper();
  const knee = 0.68;
  const ceiling = 0.84;
  const range = ceiling - knee;
  guard.curve = Float32Array.from({ length: 2049 }, (_, i) => {
    const x = (i / 1024 - 1) * headroom;
    if (Math.abs(x) <= knee) return x;
    return Math.sign(x) * (knee + range * Math.tanh((Math.abs(x) - knee) / range));
  });
  sum.connect(guard).connect(ctx.destination);

  const sfx = ctx.createGain();
  const music = ctx.createGain();
  sfx.connect(sum);
  music.connect(sum);
  const calls = ctx.createGain();
  calls.gain.value = MIX.announcer;
  calls.connect(sfx);
  return { sfx, music, calls };
}
