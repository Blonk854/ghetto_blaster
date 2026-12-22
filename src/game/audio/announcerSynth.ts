export type AnnouncerClip =
  | 'versus'
  | 'round1'
  | 'round2'
  | 'finalRound'
  | 'fight'
  | 'ko'
  | 'winner';

interface FormantFrame {
  t: number; // seconds from clip start
  f0: number; // fundamental chest pitch (Hz)
  f1: number; // 1st formant (Hz)
  f2: number; // 2nd formant (Hz)
  f3: number; // 3rd formant (Hz)
  gain: number; // voiced amplitude 0..1
}

interface NoiseBurst {
  t: number; // seconds from clip start
  duration: number;
  freq: number;
  q: number;
  filterType: BiquadFilterType;
  gain: number;
  attack?: number;
}

interface ClipScript {
  duration: number;
  formants: FormantFrame[];
  noiseBursts: NoiseBurst[];
}

const CLIP_SCRIPTS: Record<AnnouncerClip, ClipScript> = {
  versus: {
    duration: 0.78,
    formants: [
      // Voiced V, sustained rhotic vowel, then a short unstressed second syllable.
      { t: 0, f0: 105, f1: 260, f2: 1100, f3: 2350, gain: 0.01 },
      { t: 0.06, f0: 124, f1: 330, f2: 1170, f3: 2100, gain: 0.48 },
      { t: 0.12, f0: 154, f1: 520, f2: 1310, f3: 1650, gain: 1.0 },
      { t: 0.26, f0: 137, f1: 460, f2: 1270, f3: 1530, gain: 0.88 },
      { t: 0.33, f0: 120, f1: 395, f2: 1250, f3: 1580, gain: 0.01 },
      { t: 0.43, f0: 128, f1: 380, f2: 1800, f3: 2620, gain: 0.01 },
      { t: 0.49, f0: 135, f1: 575, f2: 1490, f3: 2460, gain: 0.94 },
      { t: 0.59, f0: 98, f1: 450, f2: 1540, f3: 2510, gain: 0.56 },
      { t: 0.63, f0: 90, f1: 360, f2: 1700, f3: 2600, gain: 0.001 },
    ],
    noiseBursts: [
      { t: 0, duration: 0.12, freq: 1850, q: 1, filterType: 'bandpass', gain: 0.32 },
      { t: 0.31, duration: 0.17, freq: 5200, q: 1.3, filterType: 'highpass', gain: 0.4, attack: 0.036 },
      { t: 0.59, duration: 0.19, freq: 4900, q: 1.2, filterType: 'highpass', gain: 0.42, attack: 0.04 },
    ],
  },

  round1: {
    duration: 0.86,
    formants: [
      // "Round" (/r/ -> /a/ -> /ʊ/ -> /n/ -> /d/)
      { t: 0.0, f0: 118, f1: 310, f2: 1060, f3: 1620, gain: 0.01 },
      { t: 0.04, f0: 126, f1: 320, f2: 1090, f3: 1650, gain: 0.72 },
      { t: 0.09, f0: 136, f1: 740, f2: 1140, f3: 2450, gain: 0.96 },
      { t: 0.2, f0: 138, f1: 420, f2: 880, f3: 2290, gain: 0.88 },
      { t: 0.29, f0: 124, f1: 265, f2: 1420, f3: 2360, gain: 0.48 },
      { t: 0.37, f0: 116, f1: 240, f2: 1350, f3: 2300, gain: 0.08 },
      // Brief articulation gap before "One!"
      { t: 0.45, f0: 124, f1: 300, f2: 630, f3: 2200, gain: 0.02 },
      // "One!" (/w/ -> /ʌ/ -> /n/)
      { t: 0.5, f0: 138, f1: 310, f2: 650, f3: 2220, gain: 0.76 },
      { t: 0.57, f0: 152, f1: 650, f2: 1230, f3: 2460, gain: 1.0 },
      { t: 0.7, f0: 132, f1: 270, f2: 1410, f3: 2350, gain: 0.56 },
      { t: 0.85, f0: 108, f1: 250, f2: 1300, f3: 2250, gain: 0.001 },
    ],
    noiseBursts: [
      // Soft voiced /d/ release at the end of "Round"
      { t: 0.375, duration: 0.036, freq: 1250, q: 1.6, filterType: 'bandpass', gain: 0.28 },
    ],
  },

  round2: {
    duration: 0.84,
    formants: [
      // "Round"
      { t: 0.0, f0: 118, f1: 310, f2: 1060, f3: 1620, gain: 0.01 },
      { t: 0.04, f0: 126, f1: 320, f2: 1090, f3: 1650, gain: 0.72 },
      { t: 0.09, f0: 136, f1: 740, f2: 1140, f3: 2450, gain: 0.96 },
      { t: 0.2, f0: 138, f1: 420, f2: 880, f3: 2290, gain: 0.88 },
      { t: 0.29, f0: 124, f1: 265, f2: 1420, f3: 2360, gain: 0.48 },
      { t: 0.37, f0: 116, f1: 240, f2: 1350, f3: 2300, gain: 0.04 },
      // Stop gap for /t/ of "Two!"
      { t: 0.51, f0: 142, f1: 330, f2: 960, f3: 2280, gain: 0.02 },
      // "Two!" (/t/ -> /u/)
      { t: 0.55, f0: 154, f1: 315, f2: 870, f3: 2260, gain: 0.98 },
      { t: 0.7, f0: 144, f1: 305, f2: 770, f3: 2230, gain: 0.82 },
      { t: 0.83, f0: 112, f1: 295, f2: 730, f3: 2200, gain: 0.001 },
    ],
    noiseBursts: [
      { t: 0.375, duration: 0.034, freq: 1250, q: 1.6, filterType: 'bandpass', gain: 0.26 },
      // Crisp aspirated /t/ burst for "Two!"
      { t: 0.465, duration: 0.052, freq: 3500, q: 1.3, filterType: 'highpass', gain: 0.44 },
    ],
  },

  finalRound: {
    duration: 0.9,
    formants: [
      // "Final" (/f/ -> /aɪ/ -> /nəl/)
      { t: 0.0, f0: 130, f1: 720, f2: 1150, f3: 2440, gain: 0.01 },
      { t: 0.065, f0: 134, f1: 740, f2: 1150, f3: 2460, gain: 0.02 },
      { t: 0.095, f0: 144, f1: 730, f2: 1210, f3: 2480, gain: 0.94 },
      { t: 0.2, f0: 156, f1: 400, f2: 2040, f3: 2600, gain: 0.86 },
      { t: 0.27, f0: 140, f1: 270, f2: 1430, f3: 2400, gain: 0.48 },
      { t: 0.34, f0: 130, f1: 450, f2: 1020, f3: 2420, gain: 0.54 },
      { t: 0.4, f0: 122, f1: 360, f2: 1020, f3: 2100, gain: 0.14 },
      // "Round!"
      { t: 0.44, f0: 124, f1: 315, f2: 1070, f3: 1620, gain: 0.72 },
      { t: 0.51, f0: 142, f1: 750, f2: 1150, f3: 2460, gain: 1.0 },
      { t: 0.63, f0: 148, f1: 420, f2: 880, f3: 2290, gain: 0.9 },
      { t: 0.74, f0: 128, f1: 265, f2: 1410, f3: 2350, gain: 0.48 },
      { t: 0.84, f0: 114, f1: 245, f2: 1340, f3: 2280, gain: 0.08 },
      { t: 0.89, f0: 106, f1: 245, f2: 1300, f3: 2240, gain: 0.001 },
    ],
    noiseBursts: [
      // /f/ at start of "Final"
      { t: 0.0, duration: 0.082, freq: 2600, q: 0.9, filterType: 'bandpass', gain: 0.34, attack: 0.02 },
      { t: 0.005, duration: 0.075, freq: 4400, q: 0.7, filterType: 'highpass', gain: 0.22, attack: 0.02 },
      // Soft /d/ release at end of "Round"
      { t: 0.83, duration: 0.04, freq: 1280, q: 1.6, filterType: 'bandpass', gain: 0.3 },
    ],
  },

  fight: {
    duration: 0.52,
    formants: [
      // /f/ frication onset -> /aɪ/ shout
      { t: 0.0, f0: 138, f1: 760, f2: 1160, f3: 2480, gain: 0.01 },
      { t: 0.075, f0: 142, f1: 760, f2: 1170, f3: 2480, gain: 0.04 },
      { t: 0.11, f0: 162, f1: 750, f2: 1190, f3: 2500, gain: 1.0 },
      { t: 0.2, f0: 176, f1: 540, f2: 1780, f3: 2580, gain: 0.96 },
      { t: 0.28, f0: 160, f1: 380, f2: 2080, f3: 2650, gain: 0.76 },
      // Crucial silent stop closure before /t/
      { t: 0.33, f0: 138, f1: 340, f2: 2050, f3: 2600, gain: 0.002 },
      { t: 0.5, f0: 120, f1: 340, f2: 2050, f3: 2600, gain: 0.001 },
    ],
    noiseBursts: [
      // Crisp labiodental /f/
      { t: 0.0, duration: 0.105, freq: 2500, q: 0.85, filterType: 'bandpass', gain: 0.42, attack: 0.025 },
      { t: 0.01, duration: 0.095, freq: 4400, q: 0.7, filterType: 'highpass', gain: 0.26, attack: 0.02 },
      // Sharp alveolar /t/ release after the 55ms closure gap
      { t: 0.385, duration: 0.055, freq: 3800, q: 1.1, filterType: 'highpass', gain: 0.56 },
    ],
  },

  ko: {
    duration: 0.72,
    formants: [
      // "Kay" (/k/ -> /eɪ/)
      { t: 0.0, f0: 138, f1: 520, f2: 1850, f3: 2540, gain: 0.01 },
      { t: 0.045, f0: 142, f1: 520, f2: 1860, f3: 2550, gain: 0.03 },
      { t: 0.08, f0: 156, f1: 510, f2: 1920, f3: 2580, gain: 0.98 },
      { t: 0.19, f0: 168, f1: 370, f2: 2220, f3: 2740, gain: 0.88 },
      { t: 0.255, f0: 150, f1: 360, f2: 2180, f3: 2700, gain: 0.03 },
      // "Oh!" (/oʊ/)
      { t: 0.295, f0: 158, f1: 510, f2: 910, f3: 2360, gain: 0.04 },
      { t: 0.34, f0: 174, f1: 500, f2: 880, f3: 2350, gain: 1.0 },
      { t: 0.5, f0: 152, f1: 390, f2: 740, f3: 2260, gain: 0.85 },
      { t: 0.71, f0: 104, f1: 340, f2: 690, f3: 2200, gain: 0.001 },
    ],
    noiseBursts: [
      // Velar /k/ plosive + aspiration burst
      { t: 0.0, duration: 0.048, freq: 1750, q: 1.5, filterType: 'bandpass', gain: 0.55 },
      { t: 0.02, duration: 0.035, freq: 3200, q: 1.1, filterType: 'bandpass', gain: 0.28 },
    ],
  },

  winner: {
    duration: 0.68,
    formants: [
      // "Win" (/w/ -> /ɪ/ -> /n/)
      { t: 0.0, f0: 128, f1: 300, f2: 620, f3: 2180, gain: 0.01 },
      { t: 0.045, f0: 136, f1: 305, f2: 640, f3: 2200, gain: 0.74 },
      { t: 0.11, f0: 158, f1: 410, f2: 1960, f3: 2560, gain: 1.0 },
      { t: 0.22, f0: 164, f1: 405, f2: 1940, f3: 2550, gain: 0.88 },
      { t: 0.27, f0: 150, f1: 265, f2: 1420, f3: 2380, gain: 0.52 },
      // "-ner!" (/n/ -> /ɜr/)
      { t: 0.35, f0: 156, f1: 490, f2: 1350, f3: 1690, gain: 0.94 },
      { t: 0.5, f0: 138, f1: 470, f2: 1300, f3: 1650, gain: 0.82 },
      { t: 0.67, f0: 112, f1: 430, f2: 1240, f3: 1600, gain: 0.001 },
    ],
    noiseBursts: [
      // Subtle breathy sheen on the final "-er" sustain
      { t: 0.34, duration: 0.12, freq: 2100, q: 1.2, filterType: 'bandpass', gain: 0.08, attack: 0.02 },
    ],
  },
};

function createSoftClipCurve(amount = 2.2): Float32Array<ArrayBuffer> {
  const n = 256;
  const buf = new ArrayBuffer(n * Float32Array.BYTES_PER_ELEMENT);
  const curve = new Float32Array(buf);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
  }
  return curve;
}

export class AnnouncerSynth {
  private ctx: AudioContext | null = null;
  private busIn: GainNode | null = null;
  private glottalWave: PeriodicWave | null = null;
  private activeCancel: (() => void) | null = null;

  private ensureBus(ctx: AudioContext, noiseBuffer: AudioBuffer | null, destination: AudioNode): void {
    if (this.ctx === ctx && this.busIn) return;
    this.ctx = ctx;

    // Warm glottal pulse train waveform (18 harmonics with natural vocal roll-off)
    const harmonics = 19;
    const real = new Float32Array(harmonics);
    const imag = new Float32Array(harmonics);
    for (let h = 1; h < harmonics; h++) {
      imag[h] = 1 / Math.pow(h, 1.12);
    }
    this.glottalWave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });

    const busIn = ctx.createGain();
    busIn.gain.value = 1.0;

    // Clean chest low-end without rumble
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 95;

    // Classic arcade DAC / PA speaker presence
    const shaper = ctx.createWaveShaper();
    shaper.curve = createSoftClipCurve(1.85);
    shaper.oversample = '2x';

    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 1850;
    presence.Q.value = 1.1;
    presence.gain.value = 4.5;

    const masterOut = ctx.createGain();
    masterOut.gain.value = 0.85;

    // Stadium slapback echo for arcade announcer punch
    const delay = ctx.createDelay(0.25);
    delay.delayTime.value = 0.068;

    const echoTone = ctx.createBiquadFilter();
    echoTone.type = 'lowpass';
    echoTone.frequency.value = 2200;

    const echoFeedback = ctx.createGain();
    echoFeedback.gain.value = 0.16;

    const echoWet = ctx.createGain();
    echoWet.gain.value = 0.24;

    busIn.connect(hp);
    hp.connect(shaper);
    shaper.connect(presence);

    // Dry path
    presence.connect(masterOut);
    // Wet stadium echo path
    presence.connect(delay);
    delay.connect(echoTone);
    echoTone.connect(echoWet);
    echoWet.connect(masterOut);
    echoTone.connect(echoFeedback);
    echoFeedback.connect(delay);

    masterOut.connect(destination);
    this.busIn = busIn;
    void noiseBuffer;
  }

  public stop(): void {
    if (this.activeCancel) {
      this.activeCancel();
      this.activeCancel = null;
    }
  }

  public play(
    ctx: AudioContext,
    noiseBuffer: AudioBuffer | null,
    destination: AudioNode,
    clip: AnnouncerClip
  ): void {
    this.ensureBus(ctx, noiseBuffer, destination);
    if (!this.busIn || !this.glottalWave) return;

    // Stop any previous overlapping announcer phrase immediately
    this.stop();

    const script = CLIP_SCRIPTS[clip];
    const start = ctx.currentTime + 0.01;
    const end = start + script.duration;

    const phraseGain = ctx.createGain();
    phraseGain.gain.setValueAtTime(1.0, start);
    phraseGain.connect(this.busIn);

    // Voiced glottal source + subtle chest vibrato LFO
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(this.glottalWave);

    const vibOsc = ctx.createOscillator();
    vibOsc.type = 'sine';
    vibOsc.frequency.value = 5.4;
    const vibGain = ctx.createGain();
    vibGain.gain.value = 1.8;
    vibOsc.connect(vibGain);
    vibGain.connect(osc.frequency);

    const voicedEnv = ctx.createGain();
    voicedEnv.gain.setValueAtTime(0.0001, start);

    // 3 parallel vocal-tract formant resonators
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.Q.value = 5.5;
    const f1Gain = ctx.createGain();
    f1Gain.gain.value = 1.05;

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.Q.value = 8.0;
    const f2Gain = ctx.createGain();
    f2Gain.gain.value = 0.68;

    const f3 = ctx.createBiquadFilter();
    f3.type = 'bandpass';
    f3.Q.value = 10.0;
    const f3Gain = ctx.createGain();
    f3Gain.gain.value = 0.28;

    osc.connect(voicedEnv);
    voicedEnv.connect(f1);
    voicedEnv.connect(f2);
    voicedEnv.connect(f3);

    f1.connect(f1Gain);
    f2.connect(f2Gain);
    f3.connect(f3Gain);

    f1Gain.connect(phraseGain);
    f2Gain.connect(phraseGain);
    f3Gain.connect(phraseGain);

    // Schedule formant & pitch trajectory
    const first = script.formants[0];
    osc.frequency.setValueAtTime(first.f0, start);
    f1.frequency.setValueAtTime(first.f1, start);
    f2.frequency.setValueAtTime(first.f2, start);
    f3.frequency.setValueAtTime(first.f3, start);
    voicedEnv.gain.setValueAtTime(Math.max(0.0001, first.gain), start);

    for (let i = 1; i < script.formants.length; i++) {
      const kf = script.formants[i];
      const at = start + kf.t;
      osc.frequency.linearRampToValueAtTime(kf.f0, at);
      f1.frequency.linearRampToValueAtTime(kf.f1, at);
      f2.frequency.linearRampToValueAtTime(kf.f2, at);
      f3.frequency.linearRampToValueAtTime(kf.f3, at);
      voicedEnv.gain.linearRampToValueAtTime(Math.max(0.0001, kf.gain), at);
    }

    // Schedule unvoiced consonant noise bursts
    const noiseNodes: AudioBufferSourceNode[] = [];
    if (noiseBuffer) {
      for (const nb of script.noiseBursts) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const filt = ctx.createBiquadFilter();
        filt.type = nb.filterType;
        filt.frequency.value = nb.freq;
        filt.Q.value = nb.q;

        const g = ctx.createGain();
        const t0 = start + nb.t;
        const atk = nb.attack ?? 0.006;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(nb.gain, t0 + atk);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + nb.duration);

        src.connect(filt);
        filt.connect(g);
        g.connect(phraseGain);

        src.start(t0);
        src.stop(t0 + nb.duration + 0.02);
        noiseNodes.push(src);
      }
    }

    osc.start(start);
    vibOsc.start(start);
    osc.stop(end + 0.03);
    vibOsc.stop(end + 0.03);

    let stopped = false;
    this.activeCancel = () => {
      if (stopped) return;
      stopped = true;
      const now = ctx.currentTime;
      try {
        phraseGain.gain.cancelScheduledValues(now);
        phraseGain.gain.setValueAtTime(phraseGain.gain.value, now);
        phraseGain.gain.linearRampToValueAtTime(0.0001, now + 0.015);
        osc.stop(now + 0.025);
        vibOsc.stop(now + 0.025);
        for (const n of noiseNodes) {
          try {
            n.stop(now + 0.02);
          } catch {
            // already stopped
          }
        }
      } catch {
        // ignore if already stopped
      }
    };

    osc.onended = () => {
      stopped = true;
      try {
        phraseGain.disconnect();
      } catch {
        // ignore
      }
    };
  }
}
