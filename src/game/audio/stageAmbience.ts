import { CrowdTracker, type CrowdCue } from '../crowd';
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
} as const;

// Different passages of one stereo take. The stage bus drops to 45% at
// round end, leaving the announcer in front of the longer celebrations.
export const CROWD_MIX = {
  gasp:   { offset: 0,    duration: 0.62, gain: 0.24, rate: 0.91 },
  cheer:  { offset: 1.15, duration: 0.90, gain: 0.30, rate: 1.04 },
  roar:   { offset: 0.38, duration: 1.28, gain: 0.38, rate: 1 },
  draw:   { offset: 2.45, duration: 1.42, gain: 0.48, rate: 0.94 },
  finish: { offset: 0,    duration: 1.78, gain: 0.91, rate: 1 },
} satisfies Record<Exclude<CrowdCue, 'glance'>, { offset: number; duration: number; gain: number; rate: number }>;

// Contacts from drawCourtShot, measured in ticks after the timer reaches 51.
const rebounds = [0, 100, 164, 205, 231, 248, 258];

export class StageAmbience {
  private bus: GainNode;
  private effects?: AudioBuffer;
  private crowd?: AudioBuffer;
  private tracker = new CrowdTracker();
  private reaction?: { source: AudioBufferSourceNode; level: GainNode; gain: number; tick: number };
  private loop?: AudioBufferSourceNode;
  private stopped = false;
  private paused = false;
  private fighting = false;
  private lastClock?: number;
  private lastBeat?: number;

  constructor(private ctx: AudioContext, output: AudioNode, private arena: ArenaId) {
    this.bus = ctx.createGain();
    this.bus.gain.value = 0.45;
    this.bus.connect(output);
    void this.load('crowd').then(buffer => { this.crowd = buffer; });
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
      source.connect(level).connect(this.bus);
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
    const target = this.paused || this.stopped ? 0 : this.fighting ? 1 : 0.45;
    this.bus.gain.setTargetAtTime(target, this.ctx.currentTime, target ? 0.085 : 0.01);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) this.fadeCrowd();
    this.mix();
    // Let the fade finish before freezing the playhead.
    const now = this.ctx.currentTime;
    this.loop?.playbackRate.cancelScheduledValues(now);
    this.loop?.playbackRate.setValueAtTime(paused ? 0 : 1, now + (paused ? 0.06 : 0));
  }

  stop() {
    this.stopped = true;
    this.fadeCrowd();
    this.mix();
    this.loop?.stop(this.ctx.currentTime + 0.08);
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
    source.connect(level).connect(stereo).connect(this.bus);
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
    if (this.tracker.round !== state.roundNumber) this.fadeCrowd();
    const impact = this.tracker.observe(state);
    if (!this.crowd || !impact || impact.cue === 'glance') return;
    const mix = CROWD_MIX[impact.cue];
    const t = state.frameCount;
    // Rapid strings can build to a bigger cheer, never pile up copies.
    if (this.reaction && mix.gain <= this.reaction.gain && t - this.reaction.tick < 54) return;
    this.fadeCrowd();

    const source = this.ctx.createBufferSource();
    source.buffer = this.crowd;
    const rate = mix.rate + (t % 9 - 4) * 0.012;
    source.playbackRate.value = rate;
    const start = this.ctx.currentTime + 0.09;
    const end = start + mix.duration / rate;
    const level = this.ctx.createGain();
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(mix.gain, start + 0.12);
    level.gain.setValueAtTime(mix.gain, start + (end - start) * 0.6);
    level.gain.linearRampToValueAtTime(0, end);
    const stereo = this.ctx.createStereoPanner();
    stereo.pan.setValueAtTime((impact.position - 0.5) * 0.85, start);
    stereo.pan.linearRampToValueAtTime(0, end);
    source.connect(level).connect(stereo).connect(this.bus);
    this.reaction = { source, level, gain: mix.gain, tick: t };
    source.onended = () => {
      if (this.reaction?.source === source) this.reaction = undefined;
    };
    source.start(start, mix.offset, mix.duration);
  }

  // Run once per simulation tick. The ball uses the round timer (which
  // freezes on contact), dancers use the music, and machinery uses frameCount.
  update(state: MatchState, beat?: number) {
    const { frameCount: t, timerSeconds, timerSubFrame, phase } = state;
    if (this.paused || this.stopped) return;
    if (this.fighting !== (phase === 'FIGHTING')) {
      this.fighting = phase === 'FIGHTING';
      this.mix();
    }
    this.react(state);
    if (!this.fighting) return;

    switch (this.arena) {
      case 'soy': {
        const age = (51 - timerSeconds) * 60 + timerSubFrame;
        if (age === this.lastClock) break;
        this.lastClock = age;
        const i = rebounds.indexOf(age);
        if (i >= 0) this.play('bounce', 0.34 * 0.72 ** i, (476 - 3.45 * age) / 760, 1 + i * 0.025);
        break;
      }
      case 'damian':
        if (t % 708 === 227 || t % 708 === 563) this.play('hoist', 0.25, 0.59, t % 708 === 227 ? 1 : 0.86);
        if (t % 246 === 0) this.play('steam', 0.22, -0.36);
        break;
      case 'dylan': {
        if (t % 300 === 0) this.play('steam', 0.17, 0.65, 0.76, 0.48);
        // The neon chase accelerates between 52 and 35 seconds.
        const remaining = timerSeconds - timerSubFrame / 60;
        const surge = remaining <= 52 && remaining >= 35;
        if (t % (surge ? 336 : 594) === (surge ? 168 : 396)) this.play('cabinet', 0.16, -0.68);
        break;
      }
      case 'lorena': {
        const step = Math.floor(beat ?? t / 30);
        if (step !== this.lastBeat && step % 4 === 1) {
          this.play('heels', 0.17, 0.21, step % 8 === 1 ? 1 : 1.14);
        }
        this.lastBeat = step;
        break;
      }
      case 'lantern':
        if (t % 315 === 223) this.play('dishes', 0.17, -0.7);
        break;
      case 'roller':
        if ((t + 149) % 403 === 141) this.play('wheels', 0.26, -0.36, 0.94, 0.23);
        if ((t + 171) % 363 === 124) this.play('wheels', 0.22, -0.39, 1.09, 0.19);
        break;
      case 'detroit':
        if (t % 467 === 0) this.play('flicker', 0.2, 0.76);
        break;
    }
  }
}
