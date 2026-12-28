import type { CharacterId, FighterVoice } from '../types';
import type { AnnouncerClip } from './announcerSynth';

const calls: AnnouncerClip[] = ['versus', 'round1', 'round2', 'finalRound', 'fight', 'ko', 'winner'];
const cast: CharacterId[] = ['damian', 'soy', 'lorena', 'dylan'];

// Each fighter WAV packs eight one-second takes, padded with silence.
const takes = { effort: [0, 1, 2], hurt: [3, 4, 5], special: [6], grab: [7] };

function newSpeaker() {
  return { ready: 0, phraseReady: 0, effort: 0, hurt: 0, source: undefined as AudioBufferSourceNode | undefined };
}

export class VoiceBank {
  private buffers = new Map<CharacterId | AnnouncerClip, AudioBuffer>();
  private announcer?: AudioBufferSourceNode;
  private speakers = [newSpeaker(), newSpeaker()];
  private quietUntil = 0;

  constructor(private ctx: AudioContext, private output: AudioNode) {
    for (const id of calls) void this.load('announcer', id);
    for (const id of cast) void this.load('fighters', id);
  }

  private async load(folder: string, id: CharacterId | AnnouncerClip) {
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
    this.announcer?.stop(now);
    this.announcer = undefined;
    for (const speaker of this.speakers) speaker.source?.stop(now);
    this.speakers = [newSpeaker(), newSpeaker()];
    this.quietUntil = 0;
  }

  announce(clip: AnnouncerClip) {
    this.stop();
    const buffer = this.buffers.get(clip);
    if (!buffer) return false;
    const voice = this.ctx.createBufferSource();
    voice.buffer = buffer;
    voice.connect(this.output);
    voice.start(this.ctx.currentTime);
    this.announcer = voice;
    this.quietUntil = this.ctx.currentTime + buffer.duration;
    return true;
  }

  play({ slot, charId, call }: FighterVoice) {
    const buffer = this.buffers.get(charId);
    const speaker = this.speakers[slot];
    const now = this.ctx.currentTime;
    if (!buffer || now < this.quietUntil || now < speaker.ready) return;

    // Mirror matches share samples, but each side has its own cadence.
    if (call === 'special' || call === 'grab') {
      if (now < speaker.phraseReady) call = 'effort';
      else speaker.phraseReady = now + 3;
    }
    const index = call === 'hurt' || call === 'effort' ? speaker[call]++ % takes[call].length : 0;
    const start = now + (call === 'hurt' ? 0.055 : 0);
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    gain.gain.value = call === 'hurt' ? 0.53 : call === 'effort' ? 0.64 : 0.84;
    source.buffer = buffer;
    source.connect(gain).connect(this.output);
    source.start(start, takes[call][index], 1);
    speaker.source = source;
    speaker.ready = start + (call === 'effort' ? 0.7 : call === 'hurt' ? 0.9 : 1);
  }
}
