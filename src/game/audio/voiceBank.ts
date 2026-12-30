import { MIX } from './outputMix';
import { spatialInput } from './spatialAudio';
import type { CharacterId, FighterVoice } from '../types';
import type { AnnouncerClip } from './announcerSynth';

export type RecordedCall = AnnouncerClip | 'throwKo' | 'draw';
type Take = RecordedCall | 'throwWinner';
const calls: Take[] = ['versus', 'round1', 'round2', 'finalRound', 'fight', 'ko', 'throwKo', 'draw', 'winner', 'throwWinner'];
const cast: CharacterId[] = ['damian', 'soy', 'lorena', 'dylan'];

type Reaction = FighterVoice['call'];
// Mono banks are padded to one second per take. Hold limits repeats on one
// fighter. A higher priority can break through, e.g. the last hit of a flurry.
const takes = {
  effort:    { slices: [0, 1, 2], level: 0.61, delay: 0,     hold: 0.55, priority: 2 },
  power:     { slices: [2, 0, 1], level: 0.67, delay: 0,     hold: 0.60, priority: 2 },
  special:   { slices: [6],       level: 0.74, delay: 0,     hold: 0.90, priority: 3 },
  grab:      { slices: [7],       level: 0.74, delay: 0,     hold: 0.90, priority: 3 },
  hurt:      { slices: [3, 4],    level: 0.45, delay: 0.025, hold: 0.50, priority: 4 },
  hurtHeavy: { slices: [5, 10],   level: 0.58, delay: 0.035, hold: 0.68, priority: 5 },
  brace:     { slices: [8],       level: 0.35, delay: 0.025, hold: 0.58, priority: 1 },
  bodyFall:  { slices: [9],       level: 0.42, delay: 0.025, hold: 0.31, priority: 1 },
  slam:      { slices: [10, 9],   level: 0.60, delay: 0.035, hold: 0.44, priority: 5 },
  recover:   { slices: [11],      level: 0.32, delay: 0,     hold: 0.30, priority: 1 },
} satisfies Record<Reaction, { slices: number[]; level: number; delay: number; hold: number; priority: number }>;

function newSpeaker() {
  return {
    ready: 0, priority: 0, phraseReady: 0, lineUntil: 0, last: -1,
    counts: {} as Partial<Record<Reaction, number>>,
    active: undefined as { source: AudioBufferSourceNode; level: GainNode } | undefined,
  };
}

function fade(source: AudioBufferSourceNode, level: GainNode, now: number) {
  level.gain.setTargetAtTime(0, now, 0.005);
  source.stop(now + 0.03);
}

export class VoiceBank {
  private buffers = new Map<CharacterId | Take, AudioBuffer>();
  private announcements = new Map<AudioBufferSourceNode, GainNode>();
  private throwKoUntil = 0;
  private speakers = [newSpeaker(), newSpeaker()];
  private quietUntil = 0;

  constructor(private ctx: AudioContext, private output: AudioNode, private callOutput = output) {
    for (const id of calls) void this.load('announcer', id);
    for (const id of cast) void this.load('fighters', id);
  }

  private async load(folder: string, id: CharacterId | Take) {
    try {
      const response = await fetch(`/assets/audio/${folder}/${id}.wav`);
      if (!response.ok) return;
      const buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
      this.buffers.set(id, buffer);
    } catch {
      // Never queue a delayed call over a later move. Missing clips use existing audio.
    }
  }

  hasFighter(id: CharacterId) {
    return this.buffers.has(id);
  }

  stop() {
    const now = this.ctx.currentTime;
    for (const [source, level] of this.announcements) {
      fade(source, level, now);
    }
    this.announcements.clear();
    this.throwKoUntil = 0;
    for (const { active } of this.speakers) {
      if (active) fade(active.source, active.level, now);
    }
    this.speakers = [newSpeaker(), newSpeaker()];
    this.quietUntil = 0;
  }

  announce(clip: RecordedCall) {
    // Long throws can leave just 18 ticks between impact and MATCH_OVER.
    // Queue a shorter winner take on the audio clock, still cancellable on pause.
    const now = this.ctx.currentTime;
    const followKo = clip === 'winner' && now < this.throwKoUntil;
    const start = followKo ? this.throwKoUntil : now;
    if (!followKo) this.stop();
    const buffer = this.buffers.get(followKo ? 'throwWinner' : clip);
    if (!buffer) return followKo; // Keep the ongoing K.O. clear of the synth fallback.
    const voice = this.ctx.createBufferSource();
    voice.buffer = buffer;
    const level = this.ctx.createGain();
    if (clip === 'versus') level.gain.value = MIX.versusAccent;
    voice.connect(level).connect(this.callOutput);
    this.announcements.set(voice, level);
    voice.onended = () => this.announcements.delete(voice);
    voice.start(start);
    this.quietUntil = start + buffer.duration;
    if (clip === 'throwKo') this.throwKoUntil = this.quietUntil;
    return true;
  }

  play({ slot, charId, call }: FighterVoice, pan?: number) {
    const buffer = this.buffers.get(charId);
    const speaker = this.speakers[slot];
    const now = this.ctx.currentTime;
    if (!buffer || now < this.quietUntil) return;

    // Keep simultaneous signature moves intelligible, including mirror matches.
    const other = this.speakers[1 - slot];
    if ((call === 'special' || call === 'grab') && (now < speaker.phraseReady || now < other.lineUntil)) {
      call = 'effort';
    }
    const take = takes[call];
    if (now < speaker.ready && speaker.priority >= take.priority) return;
    const spoken = call === 'special' || call === 'grab';
    speaker.lineUntil = spoken ? now + take.hold : 0;
    if (spoken) speaker.phraseReady = now + 3;

    let count = speaker.counts[call] ?? 0;
    const { slices } = take;
    if (slices.length > 1 && slices[count % slices.length] === speaker.last) count++;
    const slice = slices[count % slices.length];
    speaker.counts[call] = count + 1;
    speaker.last = slice;

    if (speaker.active) fade(speaker.active.source, speaker.active.level, now);
    const source = this.ctx.createBufferSource();
    const level = this.ctx.createGain();
    // Leave room for the last word of a grab or point-blank special.
    const overlap = Math.max(0, other.lineUntil - now - take.delay);
    const trim = spoken ? MIX.fighterLine : MIX.fighterReaction;
    level.gain.value = trim * take.level * (1 - Math.min(0.36, overlap));
    source.buffer = buffer;
    // Small, reproducible differences in exertion, even on simultaneous hits.
    if (!spoken) source.playbackRate.value = 1 + ((count + slot * 2) % 5 - 2) * 0.016;
    source.connect(level).connect(spatialInput(this.ctx, this.output, pan));
    source.onended = () => {
      if (speaker.active?.source === source) speaker.active = undefined;
    };
    source.start(now + take.delay, slice, 1);
    speaker.active = { source, level };
    speaker.ready = now + take.hold;
    speaker.priority = take.priority;
  }
}
