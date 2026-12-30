import { MIX } from './outputMix';
import { DuckingBus } from './combatMix';
import { CrowdTracker, type CrowdCue } from '../crowd';
import { isCritical } from '../matchFeedback';
import type { MatchState } from '../types';
import type { ArenaId } from '../venues';

// Offset and duration in seconds in the mono effects bank. Pan each sound
// independently of the continuous stereo recording.
export const STAGE_EFFECTS = {
  bounce: [0, 0.4],
  hoist: [0.4, 0.8],
  steam: [1.2, 1.6],
  cabinet: [2.8, 0.5],
  heels: [3.3, 0.4],
  dishes: [3.7, 0.8],
  wheels: [4.5, 1.6],
  flicker: [6.1, 0.4],
  net: [6.5, 0.45],
  metal: [6.95, 1.4],
  token: [8.35, 0.6],
  plaza: [8.95, 1.2],
  water: [10.15, 1.6],
  skate: [11.75, 1.6],
  fire: [13.35, 1.05],
} as const;

type Reaction = Exclude<CrowdCue, 'glance'> | 'ovation';

// Short reactions have two consecutive takes. The final seven seconds are
// a seamless background loop, separate from these foreground reactions.
export const CROWD_MIX = {
  gasp:    { offset: 0,    duration: 0.7, gain: 0.29, rate: 1,    takes: 2 },
  cheer:   { offset: 1.4,  duration: 1.1, gain: 0.32, rate: 1.02, takes: 2 },
  roar:    { offset: 3.6,  duration: 1.5, gain: 0.42, rate: 1,    takes: 2 },
  draw:    { offset: 6.6,  duration: 1.7, gain: 0.55, rate: 0.97, takes: 1 },
  finish:  { offset: 8.3,  duration: 2.5, gain: 0.88, rate: 1,    takes: 1 },
  ovation: { offset: 10.8, duration: 3.2, gain: 0.98, rate: 1,    takes: 1 },
} satisfies Record<Reaction, { offset: number; duration: number; gain: number; rate: number; takes: number }>;
export const MURMUR = { start: 14, end: 21 };

// The plaza and rink have denser audiences than the dock and winter street.
const audience: Record<ArenaId, number> = {
  soy: 0.94, damian: 0.81, dylan: 0.9, lorena: 1.06, lantern: 0.88, roller: 1, detroit: 0.76,
};

// Contacts from drawCourtShot, measured in ticks after the timer reaches 51.
const rebounds = [0, 100, 164, 205, 231, 248, 258];

export class StageAmbience {
  private bus: GainNode;
  private environment: DuckingBus;
  private effects?: AudioBuffer;
  private crowd?: AudioBuffer;
  private tracker = new CrowdTracker();
  private nextTake: Partial<Record<Reaction, number>> = {};
  private murmur?: AudioBufferSourceNode;
  private murmurLevel: GainNode;
  private tension = 0;
  private excitedUntil = -1;
  private reaction?: { source: AudioBufferSourceNode; level: GainNode; gain: number; tick: number };
  private loop?: AudioBufferSourceNode;
  private stopped = false;
  private paused = false;
  private phase?: MatchState['phase'];
  private lastClock?: number;
  private lastBeat?: number;

  constructor(private ctx: AudioContext, output: AudioNode, private arena: ArenaId) {
    this.bus = ctx.createGain();
    this.bus.gain.value = 0.45;
    this.bus.connect(output);
    // Crowd reactions bypass the dip in the venue loop and incidental sounds.
    this.environment = new DuckingBus(ctx, this.bus);
    this.murmurLevel = ctx.createGain();
    this.murmurLevel.gain.value = 0;
    this.murmurLevel.connect(this.environment.input);
    void this.load('crowd').then(buffer => {
      if (!buffer || this.stopped) return;
      this.crowd = buffer;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = MURMUR.start;
      source.loopEnd = MURMUR.end;
      source.playbackRate.value = this.paused ? 0 : 1;
      source.connect(this.murmurLevel);
      source.start(ctx.currentTime, MURMUR.start);
      this.murmur = source;
    });
    void this.load('effects').then(buffer => { this.effects = buffer; });
    void this.load(arena).then(buffer => {
      if (!buffer || this.stopped) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.playbackRate.value = this.paused ? 0 : 1;
      const level = ctx.createGain();
      level.gain.setValueAtTime(0, ctx.currentTime);
      level.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.3);
      source.connect(level).connect(this.environment.input);
      source.start(ctx.currentTime);
      this.loop = source;
    });
  }

  private async load(name: ArenaId | 'effects' | 'crowd') {
    try {
      const response = await fetch('/assets/audio/ambience/' + name + '.wav');
      if (response.ok && !this.stopped) return await this.ctx.decodeAudioData(await response.arrayBuffer());
    } catch {
      // A missing recording should leave the other stage sounds playable.
    }
  }

  private mix() {
    const target = this.paused || this.stopped ? 0
      : this.phase === 'FIGHTING' ? 1 : this.phase === 'MATCH_OVER' ? 0.22 : 0.45;
    this.bus.gain.setTargetAtTime(target, this.ctx.currentTime, target ? 0.085 : 0.01);
  }

  duck(factor: number, hold: number) {
    this.environment.duck(factor, hold);
  }

  setPaused(paused: boolean) {
    if (paused) this.environment.reset();
    this.paused = paused;
    if (paused) this.fadeCrowd();
    this.mix();
    // Let the fade finish before freezing the playhead.
    const now = this.ctx.currentTime;
    for (const source of [this.loop, this.murmur]) {
      source?.playbackRate.cancelScheduledValues(now);
      source?.playbackRate.setValueAtTime(paused ? 0 : 1, now + (paused ? 0.06 : 0));
    }
  }

  stop() {
    this.stopped = true;
    this.fadeCrowd();
    this.mix();
    this.loop?.stop(this.ctx.currentTime + 0.08);
    this.murmur?.stop(this.ctx.currentTime + 0.08);
  }

  private play(cue: keyof typeof STAGE_EFFECTS, volume: number, pan: number, rate = 1, endPan = pan) {
    if (!this.effects) return;
    const [offset, duration] = STAGE_EFFECTS[cue];
    const now = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.effects;
    source.playbackRate.value = rate;
    const level = this.ctx.createGain();
    level.gain.value = volume;
    const stereo = this.ctx.createStereoPanner();
    stereo.pan.setValueAtTime(pan, now);
    stereo.pan.linearRampToValueAtTime(endPan, now + duration / rate);
    source.connect(level).connect(stereo).connect(this.environment.input);
    source.start(now, offset, duration);
  }

  private fadeCrowd() {
    if (!this.reaction) return;
    const { source, level } = this.reaction;
    const now = this.ctx.currentTime;
    if (level.gain.cancelAndHoldAtTime) level.gain.cancelAndHoldAtTime(now);
    else level.gain.cancelScheduledValues(now);
    level.gain.setTargetAtTime(0, now, 0.025);
    source.stop(now + 0.13);
    this.reaction = undefined;
  }

  private react(state: MatchState) {
    if (this.tracker.round !== state.roundNumber || state.frameCount < this.tracker.tick) {
      this.fadeCrowd();
      this.excitedUntil = -1;
      this.lastClock = this.lastBeat = undefined;
    }
    const impact = this.tracker.observe(state);
    if (!this.crowd || !impact || impact.cue === 'glance') return;
    const cue = impact.cue === 'finish' && state.isMatchWinningFinish ? 'ovation' : impact.cue;
    const mix = CROWD_MIX[cue];
    if (cue === 'cheer' || cue === 'roar') this.excitedUntil = state.frameCount + 135;
    const t = state.frameCount;
    // Rapid strings can build to a bigger cheer, never pile up copies.
    if (this.reaction && mix.gain <= this.reaction.gain && t - this.reaction.tick < 54) return;
    this.fadeCrowd();

    const source = this.ctx.createBufferSource();
    source.buffer = this.crowd;
    const take = this.nextTake[cue] ?? 0;
    this.nextTake[cue] = (take + 1) % mix.takes;
    const rate = mix.rate + (t % 9 - 4) * 0.009;
    const gain = mix.gain * audience[this.arena] * MIX.crowdReaction;
    source.playbackRate.value = rate;
    const start = this.ctx.currentTime + 0.09;
    const end = start + mix.duration / rate;
    const level = this.ctx.createGain();
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(gain, start + 0.055);
    level.gain.setValueAtTime(gain, start + (end - start) * 0.78);
    level.gain.linearRampToValueAtTime(0, end);
    const stereo = this.ctx.createStereoPanner();
    stereo.pan.setValueAtTime((impact.position - 0.5) * 0.85, start);
    stereo.pan.linearRampToValueAtTime(0, end);
    source.connect(level).connect(stereo).connect(this.bus);
    this.reaction = { source, level, gain: mix.gain, tick: t };
    source.onended = () => {
      if (this.reaction?.source === source) this.reaction = undefined;
    };
    source.start(start, mix.offset + take * mix.duration, mix.duration);
  }

  private updateMurmur(state: MatchState) {
    // Rise behind close exchanges and stay up during the last ten seconds.
    // Change the target only on transitions, never retrigger the loop in hitstop.
    const pressure = Number(state.timerSeconds <= 10) + Number(isCritical(state.fighters[0]))
      + Number(isCritical(state.fighters[1])) + Number(state.frameCount < this.excitedUntil);
    const target = this.phase === 'FIGHTING' ? (0.055 + 0.046 * Math.min(3, pressure)) * audience[this.arena] : 0;
    if (target === this.tension) return;
    this.murmurLevel.gain.setTargetAtTime(target, this.ctx.currentTime, target > this.tension ? 0.24 : 0.48);
    this.tension = target;
  }

  // Run once per simulation tick. The ball uses the round timer (which
  // freezes on contact), dancers use the music, and machinery uses frameCount.
  update(state: MatchState, beat?: number) {
    const { frameCount: t, timerSeconds, timerSubFrame, phase } = state;
    if (this.paused || this.stopped) return;
    if (this.tracker.tick === t && this.tracker.round === state.roundNumber && this.phase === phase) return;
    if (this.phase !== phase) {
      this.phase = phase;
      this.mix();
    }
    this.react(state);
    this.updateMurmur(state);
    if (phase !== 'FIGHTING') return;

    switch (this.arena) {
      case 'soy': {
        const age = (51 - timerSeconds) * 60 + timerSubFrame;
        if (age === this.lastClock) break;
        this.lastClock = age;
        if (age === -17) this.play('net', 0.24, 0.71, 1.08, 0.63);
        const i = rebounds.indexOf(age);
        if (i >= 0) this.play('bounce', 0.34 * 0.72 ** i, (476 - 3.45 * age) / 760, 1 + i * 0.025);
        break;
      }
      case 'damian':
        if (t % 708 === 227 || t % 708 === 563) this.play('hoist', 0.25, 0.59, t % 708 === 227 ? 1 : 0.86);
        if (t % 708 === 260) this.play('metal', 0.17, 0.55, 0.92, 0.34);
        if (t % 246 === 0) this.play('steam', 0.22, -0.36);
        break;
      case 'dylan': {
        if (t % 300 === 0) this.play('steam', 0.17, 0.65, 0.76, 0.48);
        // The neon chase accelerates between 52 and 35 seconds.
        const remaining = timerSeconds - timerSubFrame / 60;
        const surge = remaining <= 52 && remaining >= 35;
        if (t % (surge ? 336 : 594) === (surge ? 145 : 373)) this.play('token', 0.19, -0.68);
        if (t % (surge ? 336 : 594) === (surge ? 168 : 396)) this.play('cabinet', 0.16, -0.68);
        break;
      }
      case 'lorena': {
        const step = Math.floor(beat ?? t / 30);
        if (step !== this.lastBeat && step % 4 === 1) {
          this.play('heels', 0.17, 0.21, step % 8 === 1 ? 1 : 1.14);
        }
        if (step !== this.lastBeat && step % 16 === 7) this.play('plaza', 0.16, -0.42, 1, -0.18);
        this.lastBeat = step;
        break;
      }
      case 'lantern':
        if (t % 557 === 146) this.play('water', 0.16, 0.48, 0.96, 0.2);
        if (t % 315 === 223) this.play('dishes', 0.17, -0.7);
        break;
      case 'roller':
        if ((t + 149) % 403 === 141) this.play('wheels', 0.26, -0.36, 0.94, 0.23);
        if ((t + 171) % 363 === 124) this.play('skate', 0.23, -0.39, 1.09, 0.26);
        break;
      case 'detroit':
        if (t % 389 === 58) this.play('fire', 0.21, -0.46, 0.93);
        if (t % 467 === 0) this.play('flicker', 0.2, 0.76);
        break;
    }
  }
}
