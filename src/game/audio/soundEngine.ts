import { AudioCue, CharacterId, type FighterRuntime, type MatchState, type StrikeSource } from '../types';
import type { ArenaId } from '../venues';
import { ProjectileAudio, screenPan, spatialInput, type AudioCamera } from './spatialAudio';
import { createOutputMix, MIX } from './outputMix';
import { COMBAT_MIX } from './combatMix';
import { StageAmbience } from './stageAmbience';
import { SpecialEffects } from './specialEffects';
import { MovementEffects } from './movementEffects';
import { StrikeEffects } from './strikeEffects';
import { ThrowEffects } from './throwEffects';
import { FeedbackEffects } from './feedbackEffects';
import { RoundEffects, roundCue } from './roundEffects';
import { VoiceBank, type RecordedCall } from './voiceBank';
import { CabinetEffects, DIFFICULTY_RATE, type MenuAction, type MenuMove } from './cabinetEffects';
import { ScreenEffects } from './screenEffects';
import { AnnouncerSynth } from './announcerSynth';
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
type SelectSide = 'P1' | 'CPU';
type CueSource = { fighter?: FighterRuntime; strike?: StrikeSource; pan?: number };
type SynthTarget = 'sfx' | { sfxPan: number } | AudioNode;

const FIGHTER_PITCH: Record<CharacterId, number> = { soy: 440, damian: 294, dylan: 659, lorena: 554 };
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
  bodyFall: 0.07,
  getUp: 0.1,
  footPlant: 0.1,
  block: 0.11,
  armor: 0.09,
  projectileClash: 0.08,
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
  private callGain: GainNode | null = null;
  private impactBus: WaveShaperNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private cabinet?: CabinetEffects;
  private nextVolumeAt = 0;
  private nextCursorAt = 0;
  private dylanSounds: Partial<Record<DylanSample, AudioBuffer>> = {};
  private nextDylanScreamAt = 0;
  private lastPitchOffsets: Partial<Record<AudioCue, number>> = {};
  private announcer = new AnnouncerSynth();
  private voices?: VoiceBank;
  private screens?: ScreenEffects;
  private ambience?: StageAmbience;
  private flights?: ProjectileAudio;
  private specials?: SpecialEffects;
  private movement?: MovementEffects;
  private strikes?: StrikeEffects;
  private throws?: ThrowEffects;
  private feedback?: FeedbackEffects;
  private rounds?: RoundEffects;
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
    if (targetSfx <= 0.005) this.flights?.stop();
    const targetMusic = this.muted ? 0 : this.musicVolume * MIX.music;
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

      const mix = createOutputMix(this.ctx);
      this.sfxGain = mix.sfx;
      this.musicGain = mix.music;
      this.callGain = mix.calls;
      this.sfxGain.gain.value = this.muted ? 0 : this.sfxVolume;
      this.musicGain.gain.value = this.muted ? 0 : this.musicVolume * MIX.music;

      // Round off peaks where several contacts stack. Keep voices and music out of this bus.
      this.impactBus = this.ctx.createWaveShaper();
      this.impactBus.curve = Float32Array.from({ length: 1025 }, (_, i) =>
        0.78 * Math.tanh(1.7 * (i / 512 - 1)));
      this.impactBus.connect(this.sfxGain);

      // Shared white-noise buffer for punches, kicks, and snare
      const sampleRate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sampleRate * 0.5, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
      this.flights = new ProjectileAudio(this.ctx, buf, this.sfxGain);
      this.cabinet = new CabinetEffects(this.ctx);
      this.voices = new VoiceBank(this.ctx, this.sfxGain, this.callGain);
      this.screens = new ScreenEffects(this.ctx, this.sfxGain);
      this.specials = new SpecialEffects(this.ctx, this.sfxGain);
      this.movement = new MovementEffects(this.ctx, this.sfxGain);
      this.strikes = new StrikeEffects(this.ctx, this.impactBus);
      this.throws = new ThrowEffects(this.ctx, this.impactBus);
      this.feedback = new FeedbackEffects(this.ctx, this.sfxGain);
      this.rounds = new RoundEffects(this.ctx, this.sfxGain);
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
    target: SynthTarget,
    delay = 0
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    const impact = target !== 'sfx' && !('sfxPan' in target);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + (impact ? duration * 0.32 : duration));
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + (impact ? 0.002 : 0.01));
    if (impact) g.gain.exponentialRampToValueAtTime(gainPeak * 0.32, now + duration * 0.34);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(impact ? target : spatialInput(this.ctx, this.sfxGain, target === 'sfx' ? undefined : target.sfxPan));
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(
    duration: number,
    filterFreq: number,
    filterType: BiquadFilterType,
    gainPeak: number,
    target: SynthTarget,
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
    const impact = target !== 'sfx' && !('sfxPan' in target);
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
    const output = impact ? target : spatialInput(this.ctx, this.sfxGain, target === 'sfx' ? undefined : target.sfxPan);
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

  private mixImpact(cue: 'hitLight' | 'hitHeavy' | 'block' | 'grab' | 'bite' | 'slam', p: number, pan?: number): void {
    if (!this.ctx || !this.impactBus) return;
    const output = spatialInput(this.ctx, this.impactBus, pan);
    // Keep the existing tone and filtered noise layers. Roll off the buzzy upper harmonics
    // of the tone and let the short, brighter noise carry the initial contact.
    const body = this.ctx.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = (cue === 'block' ? 1700 : cue === 'bite' ? 760 : cue === 'slam' ? 180 : 340) * p;
    body.connect(output);
    // A quieter second edge separates the glove catch, jaw closure and floor rebound.
    const echo = cue === 'grab' ? 0.045 : cue === 'bite' ? 0.023 : cue === 'slam' ? 0.064 : 0;
    const attack = echo ? this.ctx.createGain() : output;
    if (echo) {
      attack.connect(output);
      const delay = this.ctx.createDelay(0.1);
      delay.delayTime.value = echo / p;
      const wet = this.ctx.createGain();
      wet.gain.value = cue === 'slam' ? 0.28 : 0.56;
      attack.connect(delay).connect(wet).connect(output);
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

  private menuOutput(cursor = false, side?: SelectSide): AudioNode | undefined {
    if (!this.ensureContext() || !this.ctx || !this.sfxGain || this.muted || !this.sfxVolume) return;
    if (cursor) {
      // Leave space for shuffle steps while limiting held navigation keys.
      if (this.ctx.currentTime < this.nextCursorAt) return;
      this.nextCursorAt = this.ctx.currentTime + 0.05;
    }
    if (!side) return this.sfxGain;
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = side === 'P1' ? -0.38 : 0.38;
    pan.connect(this.sfxGain);
    return pan;
  }

  public playMenuMove(move: MenuMove = 'cursor'): void {
    const out = this.menuOutput(move !== 'volume');
    if (!out || !this.ctx) return;
    // Slider drags can fire every pointer frame. Don't suppress the next menu action.
    if (move === 'volume') {
      if (this.ctx.currentTime < this.nextVolumeAt) return;
      this.nextVolumeAt = this.ctx.currentTime + 0.09;
    }
    const difficulty = move === 'easy' || move === 'medium' || move === 'hard';
    const rate = difficulty ? DIFFICULTY_RATE[move] : move === 'volume' ? 0.8 + 0.4 * this.sfxVolume : 1;
    if (this.cabinet?.play(out, difficulty ? 'difficulty' : move, rate)) return;
    this.playTone(760 * rate, 1040 * rate, 0.064, 'sine', 0.13, out);
    this.playTone(340, 190, 0.04, 'triangle', 0.10, out);
  }

  public playMenuAction(action: MenuAction): void {
    const out = this.menuOutput();
    if (!out || this.cabinet?.play(out, action)) return;
    const down = action === 'pause' || action === 'close';
    this.playTone(down ? 690 : 310, down ? 310 : 690, 0.15, 'triangle', 0.19, out);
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
    if (!this.sfxVolume || !this.sfxGain) return;
    if (!this.cabinet?.play(this.sfxGain, final ? 'logo' : 'title')) {
      this.playNoise(0.25, final ? 3200 : 850, 'bandpass', 0.36, 'sfx');
      this.playTone(final ? 210 : 125, 33, 0.36, 'sine', 0.45, 'sfx');
    }
    if (final) this.announceTitle();
  }

  // The first user gesture may come well after the visual logo hit.
  private announceTitle() {
    const ctx = this.ctx;
    if (!ctx || this.titleAnnounced || this.muted || !this.sfxVolume) return;
    this.titleAnnounced = true;
    void this.titleCall?.then(buffer => {
      if (!buffer || this.muted || !this.callGain || this.music.getMode() !== 'title') return;
      const voice = ctx.createBufferSource();
      voice.buffer = buffer;
      voice.connect(this.callGain);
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
    const out = this.menuOutput();
    if (!out) return;
    if (this.cabinet?.play(out, 'confirm')) return;
    this.playTone(480, 523, 0.10, 'triangle', 0.21, out);
    this.playTone(784, 784, 0.21, 'triangle', 0.22, out, 0.055);
    this.playTone(1568, 1568, 0.14, 'sine', 0.075, out, 0.056);
  }

  public playFighterMove(id: CharacterId, side: SelectSide, rolling = false): void {
    const out = this.menuOutput(true, side);
    if (!out) return;
    const pitch = FIGHTER_PITCH[id];
    if (this.cabinet?.play(out, rolling ? 'roll' : id, rolling ? 0.8 + pitch / 1800 : 1)) return;
    this.playTone(pitch * 0.8, pitch, rolling ? 0.075 : 0.14, 'triangle', rolling ? 0.13 : 0.21, out);
    if (!rolling) {
      this.playTone(pitch * 2, pitch * 2, 0.088, 'sine', 0.075, out, 0.008);
      this.playNoise(0.105, 1800, 'bandpass', 0.12, out);
    }
  }

  public playSideSwitch(next: SelectSide): void {
    const out = this.menuOutput(false, next);
    if (!out || !this.sfxGain) return;
    const right = next === 'CPU';
    this.playNoise(0.16, 2200, 'bandpass', 0.24, this.sfxGain, 0, 1, right ? -0.8 : 0.8);
    if (this.cabinet?.play(out, 'switch', right ? 1.08 : 0.92)) return;
    this.playTone(right ? 290 : 580, right ? 580 : 290, 0.18, 'triangle', 0.24, out, 0.028);
  }

  public playMatchupConfirm(): void {
    const out = this.menuOutput();
    if (!out) return;
    if (this.cabinet?.play(out, 'matchup')) {
      this.cabinet.play(out, 'lock', 1, 58 / 120);
      return;
    }
    this.playTone(330, 440, 0.16, 'triangle', 0.24, out);
    this.playTone(660, 660, 0.26, 'triangle', 0.26, out, 0.075);
    // Both fighters plant their feet at tick 58 of the 120 Hz select preview.
    const plant = 58 / 120;
    this.playNoise(0.18, 2200, 'bandpass', 0.19, out, plant - 0.09);
    this.playTone(156, 42, 0.30, 'sine', 0.38, out, plant);
    this.playTone(1320, 1300, 0.23, 'triangle', 0.12, out, plant + 0.015);
  }

  public playVersusArrival(side: -1 | 0 | 1): void {
    const out = this.menuOutput();
    if (!out) return;
    this.screens?.play('sweep', 0.45, { rate: side > 0 ? 1.14 : 1, pan: side * 0.92, endPan: side * 0.12 });
    this.playNoise(0.19, 1700, 'bandpass', 0.2, out, 0, 1, side);
    this.playTone(side > 0 ? 138 : 112, 52, 0.16, 'sine', 0.26, out, 0.12);
  }

  public playVersusImpact(): void {
    const out = this.menuOutput();
    if (!out) return;
    this.screens?.play('clash', 0.5);
    this.playNoise(0.16, 3700, 'bandpass', 0.24, out);
    this.playTone(165, 37, 0.36, 'sine', 0.38, out);
    this.playTone(1530, 1470, 0.3, 'triangle', 0.10, out, 0.014);
    this.playAnnouncer('versus');
  }

  public playVictoryPose(cue: AudioCue, id: CharacterId): void {
    const out = this.menuOutput();
    if (!out || this.rounds?.playPose(id, cue)) return;
    if (cue === 'hitHeavy') {
      this.cabinet?.play(out, 'lock', 1.25);
      this.playTone(119, 39, 0.33, 'sine', 0.4, out);
    } else {
      this.screens?.play('sweep', 0.26, { rate: cue === 'swingLight' ? 1.65 : 1.2 });
      this.playCue(cue);
    }
  }

  public playResultStamp(index: number, winner?: 0 | 1): void {
    const out = this.menuOutput();
    if (!out) return;
    // The score lands first. Round stamps follow just 105 ms apart.
    const pan = winner === undefined ? 0 : winner === 0 ? -0.36 : 0.36;
    this.screens?.play('stamp', index ? 0.19 : 0.31, { rate: index ? 1 + index * 0.08 : 0.8, pan });
    this.playTone(index ? 208 : 145, 58, index ? 0.075 : 0.15, 'sine', index ? 0.11 : 0.23, out);
    this.playTone(660 + index * 110, 540, 0.064, 'triangle', 0.09, out);
  }

  public playResultStreak(): void {
    const out = this.menuOutput();
    if (!out) return;
    if (this.cabinet?.play(out, 'streak')) return;
    this.playTone(1046, 1568, 0.16, 'triangle', 0.15, out);
    this.playTone(2093, 2093, 0.26, 'sine', 0.095, out, 0.06);
  }

  public playResultCall(call: ResultCall): void {
    this.stopAnnouncer();
    const out = this.menuOutput();
    if (!out || !this.ctx) return;
    const ctx = this.ctx;
    const token = this.resultToken;
    const loss = call === 'you-lose';
    const draw = call === 'draw';
    this.screens?.play('banner', 0.5, { rate: loss ? 0.8 : draw ? 1 : 1.22 });
    this.screens?.play('crowd', loss ? 0.09 : draw ? 0.07 : 0.21, { rate: loss ? 0.88 : 1 });
    this.playTone(loss ? 126 : 190, 41, 0.34, 'sine', 0.36, out);
    this.playNoise(0.18, 2700, 'bandpass', 0.21, 'sfx');
    if (!this.resultCalls.has(call)) {
      this.resultCalls.set(call, fetch(`/assets/results/${call}.wav`)
        .then(response => response.arrayBuffer())
        .then(bytes => ctx.decodeAudioData(bytes))
        .catch(() => undefined));
    }
    void this.resultCalls.get(call)?.then(buffer => {
      if (!buffer || this.resultToken !== token || !this.callGain || this.muted) return;
      const voice = ctx.createBufferSource();
      voice.buffer = buffer;
      voice.connect(this.callGain);
      voice.start(ctx.currentTime + 0.06);
      this.resultVoice = voice;
    });
  }

  public playVersusExit(): void {
    const out = this.menuOutput();
    if (!out) return;
    this.screens?.play('exit', 0.57, { rate: 1.3 });
    this.playNoise(0.28, 1350, 'lowpass', 0.28, out);
    this.playTone(210, 42, 0.22, 'triangle', 0.31, out, 0.1);
  }

  public playStageConfirm(): void {
    const out = this.menuOutput();
    if (!out) return;
    if (this.cabinet?.play(out, 'stageLock')) return;
    this.playTone(160, 52, 0.2, 'sine', 0.27, out);
    this.playTone(392, 523, 0.12, 'triangle', 0.2, out);
    this.playTone(784, 1046, 0.24, 'triangle', 0.24, out, 0.075);
  }

  public playMenuBack(): void {
    const out = this.menuOutput();
    if (!out) return;
    if (this.cabinet?.play(out, 'back')) return;
    this.playTone(523, 392, 0.09, 'triangle', 0.16, out);
    this.playTone(330, 196, 0.14, 'sine', 0.21, out, 0.048);
  }

  public playAnnouncer(clip: RecordedCall): void {
    if (!this.ensureContext() || !this.ctx || !this.callGain) return;
    if (this.muted || this.sfxVolume <= 0.005) return;
    this.announcer.stop();
    if (!this.voices?.announce(clip) && clip !== 'draw') {
      this.announcer.play(this.ctx, this.noiseBuffer, this.callGain, clip === 'throwKo' ? 'ko' : clip);
    }
  }

  public stopAnnouncer(): void {
    this.feedback?.stop();
    this.rounds?.stop();
    this.screens?.stopCrowd();
    this.voices?.stop();
    this.resultToken++;
    this.resultVoice?.stop();
    this.resultVoice = undefined;
    this.announcer.stop();
  }

  public playMatchCues(state: MatchState, camera?: AudioCamera): void {
    if (state.phase !== 'FIGHTING') this.feedback?.stop();
    if (this.muted || this.sfxVolume <= 0.005) return;
    this.flights?.update(state, camera);
    this.movement?.update(state, camera);
    state.audioEvents.forEach((cue, index) => {
      const slot = state.movementSources[index];
      const fighter = slot === undefined ? undefined : state.fighters[slot];
      const strike = state.strikeSources[index];
      const contact = strike && strike !== 'projectile' && 'collision' in strike ? strike.x : undefined;
      const x = state.audioPositions[index] ?? contact ?? fighter?.x;
      const pan = x === undefined ? undefined : screenPan(x, camera);
      this.playCue(roundCue(cue, state), undefined, { fighter, strike, pan });
    });
    if (state.phase !== 'FIGHTING') return;
    for (const voice of state.fighterVoices) {
      this.voices?.play(voice, screenPan(state.fighters[voice.slot].x, camera) * 0.72);
    }
  }

  public playCue(cue: AudioCue, pitchOverride?: number, { fighter, strike, pan }: CueSource = {}): void {
    if (!this.ensureContext() || this.muted) return;
    const mix = COMBAT_MIX[cue];
    if (mix && this.sfxVolume > 0.005) {
      this.music.duck(mix.music, mix.hold);
      this.ambience?.duck(mix.stage, mix.hold);
    }
    // Disc Golf also carries Dylan's legacy callout when his voice bank is unavailable.
    if (this.specials?.play(cue, pan) && cue !== 'discGolf') return;
    const p = pitchOverride ?? this.nextPitchFactor(cue);
    if (strike && this.strikes?.play(cue, strike, p, pan)) return;
    if (fighter && this.throws?.play(cue, fighter, p, pan)) return;
    if (fighter && this.movement?.play(cue, fighter, p, pan)) return;
    const position = pan === undefined ? 'sfx' : { sfxPan: pan };

    switch (cue) {
      case 'combo2':
      case 'combo3':
      case 'combo5':
      case 'combo8': {
        if (this.feedback?.play(cue, fighter?.slot)) break;
        const frequency = { combo2: 740, combo3: 960, combo5: 1220, combo8: 1520 }[cue];
        this.playTone(frequency, frequency * 1.4, 0.09, 'triangle', 0.11 * MIX.combo, 'sfx');
        break;
      }
      case 'criticalHealth':
        if (!this.feedback?.play(cue, fighter?.slot)) {
          this.playTone(148, 65, 0.18, 'sine', 0.22 * MIX.critical, 'sfx');
        }
        break;
      case 'footPlant':
      case 'step':
        this.playNoise(0.045, 720 * p, 'bandpass', 0.085, position, 0, p);
        this.playTone(115 * p, 62 * p, 0.04, 'sine', 0.075, position);
        break;
      case 'jump':
        this.playTone(170 * p, 390 * p, 0.085, 'triangle', 0.14, position);
        this.playNoise(0.06, 1300 * p, 'bandpass', 0.09, position, 0, p);
        break;
      case 'land':
        this.playTone(125 * p, 48 * p, 0.085, 'sine', 0.18, position);
        this.playNoise(0.065, 650 * p, 'lowpass', 0.14, position, 0, p);
        break;
      case 'getUp':
      case 'throwReach':
      case 'throwLift':
      case 'throwTurn':
      case 'airRelease':
      case 'swingLight':
        this.playNoise(0.075, 1600 * p, 'bandpass', 0.22, position, 0, p);
        break;
      case 'swingHeavy':
        this.playNoise(0.13, 900 * p, 'bandpass', 0.34, position, 0, p);
        this.playTone(210 * p, 95 * p, 0.12, 'triangle', 0.18, position);
        break;
      case 'bodyFall':
        this.mixImpact('slam', p, pan);
        break;
      case 'armor':
        this.mixImpact('block', p * 0.65, pan);
        this.playTone(148, 71, 0.14, 'sine', 0.3, position);
        break;
      case 'perfectBlock':
        // Accent the original guard sample at the same point of contact.
        this.playTone(2150, 1640, 0.12, 'sine', 0.105, position);
        this.playTone(930, 1250, 0.18, 'triangle', 0.095, position);
        break;
      case 'throwBreak':
        this.playNoise(0.09, 2900, 'bandpass', 0.3, position);
        this.playTone(530, 115, 0.12, 'triangle', 0.24, position);
        this.playNoise(0.15, 1150, 'bandpass', 0.22, position, 0.045);
        break;
      case 'projectileClash':
        this.mixImpact('hitHeavy', p, pan);
        this.playNoise(0.26, 4400 * p, 'bandpass', 0.38, position, 0.018);
        break;
      case 'hitLight':
      case 'hitHeavy':
      case 'block':
      case 'grab':
      case 'bite':
      case 'slam':
        this.mixImpact(cue, p, pan);
        break;
      case 'discGolf':
      case 'dylanHit':
      case 'discThrow': {
        // Keep the original Dylan calls as a fallback while his bank loads.
        if (cue !== 'discThrow' && this.voices?.hasFighter('dylan')) break;
        const buffer = this.dylanSounds[cue];
        if (!buffer || !this.ctx || !this.sfxGain) {
          if (cue !== 'dylanHit') this.playCue(cue === 'discGolf' ? 'special' : 'projectile', undefined, { pan });
          break;
        }
        // Keep the random reaction out of combat simulation. The hit sound always plays.
        const scream = cue === 'dylanHit';
        if (scream && (this.ctx.currentTime < this.nextDylanScreamAt || Math.random() >= DYLAN_SCREAM_CHANCE)) break;
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(spatialInput(this.ctx, this.sfxGain, pan));
        if (scream) {
          this.nextDylanScreamAt = this.ctx.currentTime + DYLAN_SCREAM_COOLDOWN_SECONDS;
          source.playbackRate.value = 0.95 + Math.random() * 0.1;
          source.start(this.ctx.currentTime + 0.035);
        } else {
          source.start(this.ctx.currentTime);
        }
        break;
      }
      case 'hurricaneTurn':
      case 'hurricaneReturn':
      case 'rapidKick':
      case 'rapidReturn':
      case 'birdTurn':
      case 'birdReturn':
      case 'armSweep':
      case 'armReturn':
      case 'suplexPickup':
      case 'scoop':
      case 'backArch':
      case 'atomicLift':
        this.playNoise(0.08, 1650, 'bandpass', 0.17, position);
        break;
      case 'uppercutRise':
      case 'flashArc':
      case 'bargeRush':
      case 'hurricaneFinish':
      case 'rapidFinish':
      case 'birdFinish':
      case 'clotheslineFinish':
      case 'driverTurn':
      case 'driverDrop':
      case 'docksideDrop':
      case 'atomicDive':
      case 'dive':
        this.playNoise(0.13, 960, 'bandpass', 0.23, position);
        this.playTone(240, 82, 0.12, 'triangle', 0.15, position);
        break;
      case 'waveCharge':
      case 'kiCharge':
      case 'barge':
      case 'hurricaneStart':
      case 'uppercut':
      case 'flashKick':
      case 'rapidStart':
      case 'birdStart':
      case 'lariat':
      case 'clothesline':
      case 'reach':
      case 'special':
        this.playTone(280 * p, 760 * p, 0.18, 'sawtooth', 0.24, position);
        this.playNoise(0.14, 1800 * p, 'bandpass', 0.2, position, 0, p);
        break;
      case 'waveRelease':
      case 'kiRelease':
      case 'projectile':
        this.playTone(620, 220, 0.16, 'triangle', 0.26, position);
        break;
      case 'wallJump':
        this.playTone(320 * p, 690 * p, 0.1, 'triangle', 0.24, position);
        break;
      case 'doubleKo':
      case 'throwFinish':
      case 'matchKo':
      case 'ko':
        if (this.rounds?.play(cue)) break;
        this.playNoise(0.45, 700, 'lowpass', 0.6, 'sfx');
        this.playTone(140, 34, 0.48, 'sawtooth', 0.5, 'sfx');
        this.playTone(110, 30, 0.52, 'square', 0.35, 'sfx', 0.05);
        break;
      case 'draw':
      case 'timeOver':
      case 'secondRoundBanner':
      case 'finalRoundBanner':
      case 'roundBanner':
        if (this.rounds?.play(cue)) break;
        this.playTone(392, 392, 0.11, 'square', 0.22, 'sfx', 0);
        this.playTone(523.25, 523.25, 0.16, 'square', 0.24, 'sfx', 0.12);
        break;
      case 'fightBanner':
        if (this.rounds?.play(cue)) break;
        this.playTone(523.25, 523.25, 0.08, 'sawtooth', 0.24, 'sfx', 0);
        this.playTone(659.25, 659.25, 0.08, 'sawtooth', 0.24, 'sfx', 0.08);
        this.playTone(783.99, 783.99, 0.2, 'sawtooth', 0.28, 'sfx', 0.16);
        break;
      case 'perfectVictory':
      case 'victory': {
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (nowMs - this.lastVictoryTransitionAt < 1800) {
          break;
        }
        if (this.rounds?.play(cue)) break;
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
      case 'announcerThrowKo':
        this.playAnnouncer('throwKo');
        break;
      case 'announcerDraw':
        this.playAnnouncer('draw');
        break;
      case 'announcerWinner':
        this.playAnnouncer('winner');
        break;
    }
  }

  public startStageAmbience(arena: ArenaId): void {
    this.stopStageAmbience();
    if (!this.ensureContext() || !this.ctx || !this.sfxGain) return;
    this.movement?.setArena(arena);
    this.ambience = new StageAmbience(this.ctx, this.sfxGain, arena);
  }

  public updateStageAmbience(state: MatchState): void {
    this.ambience?.update(state, this.getBattleBeat());
  }

  public stopStageAmbience(): void {
    this.flights?.stop();
    this.ambience?.stop();
    this.movement?.setArena();
    this.ambience = undefined;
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
    this.flights?.stop();
    this.feedback?.stop();
    this.ambience?.setPaused(true);
    this.music.pauseBattleMusic();
  }

  public resumeBattleMusic(stageId: CharacterId = 'soy'): StageTrack | null {
    this.ambience?.setPaused(false);
    return this.startBattleMusic(stageId, { resume: true });
  }

  public stopBattleMusic(): void {
    this.music.stopBattleMusic();
  }

  public transitionToVictoryMusic(stageId: CharacterId, winner: VictoryOutcome): void {
    // Let the ovation trail under the winner call until MatchView unmounts.
    this.flights?.stop();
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
    this.feedback?.stop();
    this.rounds?.stop();
    this.stopStageAmbience();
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
