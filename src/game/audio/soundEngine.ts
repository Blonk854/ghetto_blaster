import { AudioCue, CharacterId, FighterVoice } from '../types';
import { VoiceBank } from './voiceBank';
import { AnnouncerClip, AnnouncerSynth } from './announcerSynth';
import {
  BackgroundMusicEngine,
  MusicMode,
  StageTrack,
  StartBattleOptions,
  VictoryOutcome,
} from './musicEngine';

const STORAGE_MUSIC_KEY = 'gb2_music_vol';
const STORAGE_SFX_KEY = 'gb2_sfx_vol';
const STORAGE_MUTED_KEY = 'gb2_audio_muted';

type DylanSample = 'discGolf' | 'discThrow' | 'dylanHit';
const DYLAN_SCREAM_CHANCE = 0.2;
const DYLAN_SCREAM_COOLDOWN_SECONDS = 3;

const PITCH_SPREADS: Partial<Record<AudioCue, number>> = {
  step: 0.14,
  jump: 0.1,
  land: 0.12,
  wallJump: 0.1,
  swingLight: 0.08,
  swingHeavy: 0.08,
  hitLight: 0.12,
  hitHeavy: 0.09,
  grab: 0.08,
  bite: 0.12,
  slam: 0.07,
  block: 0.11,
  special: 0.06,
};

function loadVol(key: string, fallback: number): number {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const val = parseFloat(raw);
      if (Number.isFinite(val)) return Math.max(0, Math.min(1, val));
    }
  } catch {
    // ignore storage failures
  }
  return fallback;
}

function loadMuted(key: string, fallback: boolean): boolean {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // ignore storage failures
  }
  return fallback;
}

export type ResultCall = 'you-win' | 'you-lose' | 'draw' | 'victory';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private impactBus: WaveShaperNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private dylanSounds: Partial<Record<DylanSample, AudioBuffer>> = {};
  private nextDylanScreamAt = 0;
  private lastPitchOffsets: Partial<Record<AudioCue, number>> = {};
  private announcer = new AnnouncerSynth();
  private voices?: VoiceBank;
  private music = new BackgroundMusicEngine();
  private titleCall?: Promise<AudioBuffer | undefined>;
  private titleVoice?: AudioBufferSourceNode;
  private resultCalls = new Map<ResultCall, Promise<AudioBuffer | undefined>>();
  private resultVoice?: AudioBufferSourceNode;
  private resultToken = 0;
  private titleAnnounced = false;

  private musicVolume = loadVol(STORAGE_MUSIC_KEY, 0.45);
  private sfxVolume = loadVol(STORAGE_SFX_KEY, 0.7);
  private muted = loadMuted(STORAGE_MUTED_KEY, false);
  private listeners = new Set<() => void>();
  private lastVictoryTransitionAt = -Infinity;

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private applyGainTargets(): void {
    this.music.setMuted(this.muted || this.musicVolume <= 0.005);
    if (!this.ctx) return;
    const targetSfx = this.muted ? 0 : this.sfxVolume;
    const targetMusic = this.muted ? 0 : this.musicVolume * 0.42;
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(targetSfx, this.ctx.currentTime, 0.015);
    }
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(targetMusic, this.ctx.currentTime, 0.015);
    }
  }

  private async loadDylanSound(ctx: AudioContext, cue: DylanSample, file: string) {
    try {
      const response = await fetch('/assets/audio/dylan/' + file);
      if (response.ok) this.dylanSounds[cue] = await ctx.decodeAudioData(await response.arrayBuffer());
    } catch {
      // Keep the synthesized cues available if a sample cannot be loaded.
    }
  }

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.muted ? 0 : this.sfxVolume;
      // Combined hit, K.O. and voice peaks can exceed full scale at maximum SFX volume.
      // Leave normal levels untouched and soften only the last 20% of the range.
      const peakGuard = this.ctx.createWaveShaper();
      peakGuard.curve = Float32Array.from({ length: 1025 }, (_, i) => {
        const x = i / 512 - 1;
        if (Math.abs(x) <= 0.8) return x;
        return Math.sign(x) * (0.8 + 0.14 * Math.tanh((Math.abs(x) - 0.8) / 0.14));
      });
      this.sfxGain.connect(peakGuard).connect(this.ctx.destination);

      // Round off peaks where several contacts stack. Keep voices and music out of this bus.
      this.impactBus = this.ctx.createWaveShaper();
      this.impactBus.curve = Float32Array.from({ length: 1025 }, (_, i) =>
        0.78 * Math.tanh(1.7 * (i / 512 - 1)));
      this.impactBus.connect(this.sfxGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.muted ? 0 : this.musicVolume * 0.42;
      this.musicGain.connect(this.ctx.destination);

      // Shared white-noise buffer for punches, kicks, and snare
      const sampleRate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sampleRate * 0.5, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
      this.voices = new VoiceBank(this.ctx, this.sfxGain);
      void this.loadDylanSound(this.ctx, 'discGolf', 'disc-golf.wav');
      void this.loadDylanSound(this.ctx, 'discThrow', 'disc-throw.wav');
      void this.loadDylanSound(this.ctx, 'dylanHit', 'shriek.wav');
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        this.music.syncClockOnUnlock();
      });
    } else {
      this.music.syncClockOnUnlock();
    }
    this.music.setMuted(this.muted || this.musicVolume <= 0.005);
    return true;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    if (this.muted === muted) return;
    this.muted = muted;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_MUTED_KEY, String(this.muted));
      }
    } catch {
      // ignore
    }
    if (this.muted) {
      this.stopAnnouncer();
      this.titleVoice?.stop();
    }
    this.applyGainTargets();
    this.notify();
  }

  public toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = Math.max(0, Math.min(1, v));
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_MUSIC_KEY, String(this.musicVolume));
      }
    } catch {
      // ignore
    }
    this.applyGainTargets();
    this.notify();
  }

  public setSfxVolume(v: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_SFX_KEY, String(this.sfxVolume));
      }
    } catch {
      // ignore
    }
    this.applyGainTargets();
    this.notify();
  }

  public nextPitchFactor(cue: AudioCue): number {
    const spread = PITCH_SPREADS[cue];
    if (!spread) return 1;

    const prev = this.lastPitchOffsets[cue];
    let offset = (Math.random() * 2 - 1) * spread;
    // Anti-repeat guard: nudge away if consecutive triggers fall too close
    if (prev !== undefined && Math.abs(offset - prev) < spread * 0.45) {
      const sign = prev >= 0 ? -1 : 1;
      offset = sign * (spread * 0.35 + Math.random() * spread * 0.65);
    }
    this.lastPitchOffsets[cue] = offset;
    return 1 + offset;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    target: 'sfx' | AudioNode,
    delay = 0
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    const impact = target !== 'sfx';
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + (impact ? duration * 0.32 : duration));
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + (impact ? 0.002 : 0.01));
    if (impact) g.gain.exponentialRampToValueAtTime(gainPeak * 0.32, now + duration * 0.34);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(impact ? target : this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(
    duration: number,
    filterFreq: number,
    filterType: BiquadFilterType,
    gainPeak: number,
    target: 'sfx' | AudioNode,
    delay = 0,
    playbackRate = 1,
    pan = 0
  ): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.setValueAtTime(Math.max(0.5, Math.min(2, playbackRate)), now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(80, Math.min(18000, filterFreq)), now);

    const g = this.ctx.createGain();
    const impact = target !== 'sfx';
    if (impact) {
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(gainPeak, now + 0.0007);
      g.gain.exponentialRampToValueAtTime(gainPeak * 0.27, now + duration * 0.32);
    } else {
      g.gain.setValueAtTime(gainPeak, now);
    }
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(g);
    const output = impact ? target : this.sfxGain;
    if (pan && this.ctx.createStereoPanner) {
      const stereo = this.ctx.createStereoPanner();
      stereo.pan.setValueAtTime(pan, now);
      stereo.pan.linearRampToValueAtTime(0, now + duration);
      g.connect(stereo);
      stereo.connect(output);
    } else {
      g.connect(output);
    }
    // Vary the texture without affecting combat simulation or the pitch override.
    src.start(now, impact ? Math.random() * 0.12 : 0);
    src.stop(now + duration + 0.02);
  }

  private mixImpact(cue: 'hitLight' | 'hitHeavy' | 'block' | 'grab' | 'bite' | 'slam', p: number): void {
    if (!this.ctx || !this.impactBus) return;
    // Keep the existing tone and filtered noise layers. Roll off the buzzy upper harmonics
    // of the tone and let the short, brighter noise carry the initial contact.
    const body = this.ctx.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = (cue === 'block' ? 1700 : cue === 'bite' ? 760 : cue === 'slam' ? 180 : 340) * p;
    body.connect(this.impactBus);
    // A quieter second edge separates the glove catch, jaw closure and floor rebound.
    const echo = cue === 'grab' ? 0.045 : cue === 'bite' ? 0.023 : cue === 'slam' ? 0.064 : 0;
    const attack = echo ? this.ctx.createGain() : this.impactBus;
    if (echo) {
      attack.connect(this.impactBus);
      const delay = this.ctx.createDelay(0.1);
      delay.delayTime.value = echo / p;
      const wet = this.ctx.createGain();
      wet.gain.value = cue === 'slam' ? 0.28 : 0.56;
      attack.connect(delay).connect(wet).connect(this.impactBus);
    }

    switch (cue) {
      case 'hitLight':
        this.playNoise(0.084, 3300 * p, 'lowpass', 0.69, attack, 0, p);
        this.playTone(240 * p, 94 * p, 0.10, 'square', 0.25, body);
        break;
      case 'hitHeavy':
        this.playNoise(0.135, 2050 * p, 'lowpass', 0.92, attack, 0, p);
        this.playTone(170 * p, 59 * p, 0.21, 'sawtooth', 0.49, body);
        break;
      case 'block':
        body.Q.value = 6;
        this.playTone(960 * p, 630 * p, 0.112, 'square', 0.115, body);
        this.playNoise(0.096, 2850 * p, 'bandpass', 0.69, attack, 0, p);
        break;
      case 'grab':
        this.playNoise(0.16, 1100 * p, 'bandpass', 0.74, attack, 0, p);
        this.playTone(170 * p, 83 * p, 0.105, 'sawtooth', 0.32, body);
        break;
      case 'bite':
        this.playNoise(0.05, 3800 * p, 'lowpass', 0.72, attack, 0, p);
        this.playTone(240 * p, 140 * p, 0.057, 'square', 0.17, body);
        break;
      case 'slam':
        this.playNoise(0.26, 890 * p, 'lowpass', 1.04, attack, 0, p);
        this.playTone(125 * p, 48 * p, 0.31, 'sine', 0.36, body);
        break;
    }
  }

  public playMenuMove(): void {
    if (!this.ensureContext() || this.muted) return;
    this.playTone(540, 680, 0.055, 'square', 0.16, 'sfx');
  }

  public startTitleMusic(announce = false): void {
    if (!this.ensureContext() || !this.ctx || !this.musicGain) return;
    const ctx = this.ctx;
    this.music.startTitleMusic(ctx, this.noiseBuffer, this.musicGain);
    this.titleCall ??= fetch('/assets/title/announcer.wav')
      .then(response => response.arrayBuffer())
      .then(bytes => ctx.decodeAudioData(bytes))
      .catch(() => undefined);
    if (announce) this.announceTitle();
  }

  public getTitleBeat() {
    return this.music.getTitleBeat();
  }

  public playTitleHit(final: boolean) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || this.muted || this.music.getMode() !== 'title') return;
    this.playNoise(0.25, final ? 3200 : 850, 'bandpass', 0.36, 'sfx');
    this.playTone(final ? 210 : 125, 33, 0.36, 'sine', 0.45, 'sfx');
    if (final) this.announceTitle();
  }

  // The first user gesture may come well after the visual logo hit.
  private announceTitle() {
    const ctx = this.ctx;
    if (!ctx || this.titleAnnounced || this.muted || !this.sfxVolume) return;
    this.titleAnnounced = true;
    void this.titleCall?.then(buffer => {
      if (!buffer || this.muted || !this.sfxGain || this.music.getMode() !== 'title') return;
      const voice = ctx.createBufferSource();
      voice.buffer = buffer;
      voice.connect(this.sfxGain);
      voice.start();
      this.titleVoice = voice;
    });
  }

  public stopTitleMusic() {
    this.titleVoice?.stop();
    this.titleVoice = undefined;
    this.titleAnnounced = false;
    if (this.music.getMode() === 'title') this.music.stopAll();
  }

  public playMenuConfirm(): void {
    if (!this.ensureContext() || this.muted) return;
    this.playTone(523.25, 523.25, 0.06, 'square', 0.2, 'sfx', 0);
    this.playTone(783.99, 783.99, 0.11, 'square', 0.22, 'sfx', 0.06);
  }

  public playFighterMove(): void {
    if (!this.ensureContext() || this.muted) return;
    this.playNoise(0.16, 1350, 'lowpass', 0.16, 'sfx');
    this.playTone(440, 660, 0.065, 'square', 0.14, 'sfx');
  }

  public playSideSwitch(): void {
    if (!this.ensureContext() || this.muted) return;
    this.playNoise(0.055, 3200, 'bandpass', 0.2, 'sfx');
    this.playTone(280, 125, 0.08, 'triangle', 0.3, 'sfx', 0.035);
  }

  public playMatchupConfirm(): void {
    if (!this.ensureContext() || this.muted) return;
    this.playTone(330, 494, 0.13, 'square', 0.14, 'sfx');
    this.playTone(494, 659, 0.22, 'triangle', 0.28, 'sfx', 0.08);
    this.playNoise(0.31, 850, 'lowpass', 0.38, 'sfx', 0.48);
    this.playTone(172, 36, 0.35, 'sine', 0.48, 'sfx', 0.48);
  }

  public playVersusArrival(side: -1 | 1): void {
    if (!this.ensureContext() || this.muted) return;
    this.playNoise(0.26, 1150, 'lowpass', 0.4, 'sfx', 0, 0.8, side);
    this.playTone(75, 155, 0.23, 'sine', 0.25, 'sfx');
  }

  private playMetalHit(): void {
    if (!this.ensureContext() || this.muted) return;
    this.playNoise(0.21, 3400, 'bandpass', 0.32, 'sfx');
    this.playTone(170, 34, 0.38, 'sine', 0.5, 'sfx');
    this.playTone(1030, 923, 0.24, 'triangle', 0.16, 'sfx');
    this.playTone(1510, 1490, 0.31, 'triangle', 0.09, 'sfx');
  }

  public playVersusImpact(): void {
    this.playMetalHit();
    this.playAnnouncer('versus');
  }

  public playResultStamp(index: number): void {
    if (!this.ensureContext() || this.muted) return;
    this.playNoise(0.095, 2250, 'bandpass', 0.22, 'sfx');
    this.playTone(158, 52, 0.12, 'sine', 0.31, 'sfx');
    this.playTone(660 + index * 110, 490, 0.085, 'triangle', 0.12, 'sfx');
  }

  public playResultCall(call: ResultCall): void {
    this.stopAnnouncer();
    if (!this.ensureContext() || !this.ctx || this.muted || !this.sfxVolume) return;
    const ctx = this.ctx;
    const token = this.resultToken;
    this.playMetalHit();
    // Short stereo crowd swell under the call, using the shared noise sample.
    for (const pan of [-0.8, 0.8]) {
      for (let i = 0; i < 5; i++) {
        const pitch = call === 'you-lose' ? 740 - 68 * i : 520 + 100 * i;
        this.playNoise(0.65, pitch + pan * 110, 'bandpass', 0.13, 'sfx', i * 0.075, 0.59, pan);
      }
    }
    if (!this.resultCalls.has(call)) {
      this.resultCalls.set(call, fetch(`/assets/results/${call}.wav`)
        .then(response => response.arrayBuffer())
        .then(bytes => ctx.decodeAudioData(bytes))
        .catch(() => undefined));
    }
    void this.resultCalls.get(call)?.then(buffer => {
      if (!buffer || this.resultToken !== token || !this.sfxGain || this.muted) return;
      const voice = ctx.createBufferSource();
      voice.buffer = buffer;
      voice.connect(this.sfxGain);
      voice.start(ctx.currentTime + 0.06);
      this.resultVoice = voice;
    });
  }

  public playVersusExit(): void {
    if (!this.ensureContext() || this.muted) return;
    this.playNoise(0.4, 900, 'lowpass', 0.5, 'sfx');
    this.playTone(220, 42, 0.32, 'triangle', 0.4, 'sfx');
  }

  public playStageConfirm(): void {
    if (!this.ensureContext() || this.muted) return;
    this.playNoise(0.11, 1600, 'bandpass', 0.15, 'sfx');
    this.playTone(150, 48, 0.2, 'sine', 0.32, 'sfx');
    this.playTone(392, 523.25, 0.09, 'square', 0.16, 'sfx');
    this.playTone(783.99, 783.99, 0.18, 'triangle', 0.28, 'sfx', 0.08);
  }

  public playMenuBack(): void {
    if (!this.ensureContext() || this.muted) return;
    this.playTone(440, 260, 0.09, 'triangle', 0.2, 'sfx');
  }

  public playAnnouncer(clip: AnnouncerClip): void {
    if (!this.ensureContext() || !this.ctx || !this.sfxGain) return;
    if (this.muted || this.sfxVolume <= 0.005) return;
    this.announcer.stop();
    if (!this.voices?.announce(clip)) {
      this.announcer.play(this.ctx, this.noiseBuffer, this.sfxGain, clip);
    }
  }

  public playFighterVoice(voice: FighterVoice): void {
    if (!this.muted && this.sfxVolume > 0.005) this.voices?.play(voice);
  }

  public stopAnnouncer(): void {
    this.voices?.stop();
    this.resultToken++;
    this.resultVoice?.stop();
    this.resultVoice = undefined;
    this.announcer.stop();
  }

  public playCue(cue: AudioCue, pitchOverride?: number): void {
    if (!this.ensureContext() || this.muted) return;
    const p = pitchOverride ?? this.nextPitchFactor(cue);

    switch (cue) {
      case 'step':
        this.playNoise(0.045, 720 * p, 'bandpass', 0.085, 'sfx', 0, p);
        this.playTone(115 * p, 62 * p, 0.04, 'sine', 0.075, 'sfx');
        break;
      case 'jump':
        this.playTone(170 * p, 390 * p, 0.085, 'triangle', 0.14, 'sfx');
        this.playNoise(0.06, 1300 * p, 'bandpass', 0.09, 'sfx', 0, p);
        break;
      case 'land':
        this.playTone(125 * p, 48 * p, 0.085, 'sine', 0.18, 'sfx');
        this.playNoise(0.065, 650 * p, 'lowpass', 0.14, 'sfx', 0, p);
        break;
      case 'swingLight':
        this.playNoise(0.075, 1600 * p, 'bandpass', 0.22, 'sfx', 0, p);
        break;
      case 'swingHeavy':
        this.playNoise(0.13, 900 * p, 'bandpass', 0.34, 'sfx', 0, p);
        this.playTone(210 * p, 95 * p, 0.12, 'triangle', 0.18, 'sfx');
        break;
      case 'hitLight':
      case 'hitHeavy':
      case 'block':
      case 'grab':
      case 'bite':
      case 'slam':
        this.mixImpact(cue, p);
        break;
      case 'discGolf':
      case 'dylanHit':
      case 'discThrow': {
        // Keep the original Dylan calls as a fallback while his bank loads.
        if (cue !== 'discThrow' && this.voices?.hasFighter('dylan')) break;
        const buffer = this.dylanSounds[cue];
        if (!buffer || !this.ctx || !this.sfxGain) {
          if (cue !== 'dylanHit') this.playCue(cue === 'discGolf' ? 'special' : 'projectile');
          break;
        }
        // Keep the random reaction out of combat simulation. The hit sound always plays.
        const scream = cue === 'dylanHit';
        if (scream && (this.ctx.currentTime < this.nextDylanScreamAt || Math.random() >= DYLAN_SCREAM_CHANCE)) break;
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.sfxGain);
        if (scream) {
          this.nextDylanScreamAt = this.ctx.currentTime + DYLAN_SCREAM_COOLDOWN_SECONDS;
          source.playbackRate.value = 0.95 + Math.random() * 0.1;
          source.start(this.ctx.currentTime + 0.035);
        } else {
          source.start(this.ctx.currentTime);
        }
        break;
      }
      case 'special':
        this.playTone(280 * p, 760 * p, 0.18, 'sawtooth', 0.24, 'sfx');
        this.playNoise(0.14, 1800 * p, 'bandpass', 0.2, 'sfx', 0, p);
        break;
      case 'projectile':
        this.playTone(620, 220, 0.16, 'triangle', 0.26, 'sfx');
        break;
      case 'wallJump':
        this.playTone(320 * p, 690 * p, 0.1, 'triangle', 0.24, 'sfx');
        break;
      case 'ko':
        this.music.duck(0.45, 0.72);
        this.playNoise(0.45, 700, 'lowpass', 0.6, 'sfx');
        this.playTone(140, 34, 0.48, 'sawtooth', 0.5, 'sfx');
        this.playTone(110, 30, 0.52, 'square', 0.35, 'sfx', 0.05);
        break;
      case 'roundBanner':
        this.playTone(392, 392, 0.11, 'square', 0.22, 'sfx', 0);
        this.playTone(523.25, 523.25, 0.16, 'square', 0.24, 'sfx', 0.12);
        break;
      case 'fightBanner':
        this.playTone(523.25, 523.25, 0.08, 'sawtooth', 0.24, 'sfx', 0);
        this.playTone(659.25, 659.25, 0.08, 'sawtooth', 0.24, 'sfx', 0.08);
        this.playTone(783.99, 783.99, 0.2, 'sawtooth', 0.28, 'sfx', 0.16);
        break;
      case 'victory': {
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (nowMs - this.lastVictoryTransitionAt < 1800) {
          break;
        }
        this.playTone(523.25, 523.25, 0.12, 'square', 0.24, 'sfx', 0);
        this.playTone(659.25, 659.25, 0.12, 'square', 0.24, 'sfx', 0.13);
        this.playTone(783.99, 783.99, 0.14, 'square', 0.26, 'sfx', 0.26);
        this.playTone(1046.5, 1046.5, 0.32, 'square', 0.28, 'sfx', 0.41);
        break;
      }
      case 'announcerRound1':
        this.playAnnouncer('round1');
        break;
      case 'announcerRound2':
        this.playAnnouncer('round2');
        break;
      case 'announcerRound3':
        this.playAnnouncer('finalRound');
        break;
      case 'announcerFight':
        this.playAnnouncer('fight');
        break;
      case 'announcerKo':
        this.playAnnouncer('ko');
        break;
      case 'announcerWinner':
        this.playAnnouncer('winner');
        break;
    }
  }

  public startBattleMusic(
    stageId: CharacterId = 'soy',
    options: StartBattleOptions = {}
  ): StageTrack | null {
    if (!this.ensureContext() || !this.ctx || !this.musicGain) return null;
    return this.music.startBattleMusic(
      this.ctx,
      this.noiseBuffer,
      this.musicGain,
      stageId,
      options
    );
  }

  public pauseBattleMusic(): void {
    this.music.pauseBattleMusic();
  }

  public resumeBattleMusic(stageId: CharacterId = 'soy'): StageTrack | null {
    return this.startBattleMusic(stageId, { resume: true });
  }

  public stopBattleMusic(): void {
    this.music.stopBattleMusic();
  }

  public transitionToVictoryMusic(stageId: CharacterId, winner: VictoryOutcome): void {
    if (!this.ensureContext() || !this.ctx || !this.musicGain) return;
    this.lastVictoryTransitionAt =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.music.transitionToVictoryMusic(
      this.ctx,
      this.noiseBuffer,
      this.musicGain,
      stageId,
      winner
    );
  }

  public stopVictoryMusic(): void {
    this.music.stopVictoryMusic();
  }

  public stopAllMusic(): void {
    this.music.stopAll();
  }

  public getMusicMode(): MusicMode {
    return this.music.getMode();
  }

  public getCurrentTrack(): StageTrack | null {
    return this.music.getCurrentTrack();
  }

  public getBattleBeat(): number | undefined {
    return this.music.getBattleBeat();
  }
}

export const soundEngine = new SoundEngine();
