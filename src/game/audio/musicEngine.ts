import { CharacterId } from '../types';
import { createMusicMix } from './musicMix';

export type VictoryOutcome = 0 | 1 | 'DRAW';
export type MusicMode = 'idle' | 'title' | 'battle' | 'paused' | 'victory';
export type DrumKitStyle = 'boombap' | 'industrial' | 'synthwave' | 'taiko' | 'mariachi';

export interface ChordHit {
  step: number;
  notes: number[];
  durationSteps: number;
}

export interface StageTrack extends LoopTrack {
  stageId: CharacterId;
}

interface LoopTrack {
  id: string;
  title: string;
  bpm: number;
  steps: number;
  swing: number;
  drumKit: DrumKitStyle;
  bassTone: {
    wave: OscillatorType;
    cutoff: number;
    resonance: number;
    gain: number;
    decay: number;
  };
  leadTone: {
    wave: OscillatorType;
    detuneCents: number;
    cutoff: number;
    gain: number;
    decay: number;
    vibrato?: number;
  };
  arpTone: {
    wave: OscillatorType;
    cutoff: number;
    gain: number;
    decay: number;
  };
  padGain?: number;
  bass: number[];
  lead: number[];
  leadHarmony?: number[];
  arp: number[];
  chords?: ChordHit[];
  kickSteps: number[];
  snareSteps: number[];
  hatSteps: number[];
}

interface VictoryTrack {
  id: string;
  bpm: number;
  fanfare: Array<{ step: number; notes: number[]; durationSteps: number }>;
  bass: number[];
  lead: number[];
  arp: number[];
  kickSteps: number[];
  snareSteps: number[];
  hatSteps: number[];
}

const NOTE_OFFSETS: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

const midiCache = new Map<string, number>();

export function n(label: string): number {
  if (!label || label === '-' || label === '.') return 0;
  const cached = midiCache.get(label);
  if (cached !== undefined) return cached;

  const match = /^([A-G][#b]?)(-?\d)$/.exec(label);
  if (!match) return 0;
  const semitone = NOTE_OFFSETS[match[1]];
  const octave = Number(match[2]);
  if (semitone === undefined || !Number.isFinite(octave)) return 0;
  const midi = (octave + 1) * 12 + semitone;
  midiCache.set(label, midi);
  return midi;
}

export function seq(tokens: string[]): number[] {
  return tokens.map((t) => n(t));
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// ============================================================================
// Stage Soundtrack Pools (3 distinct tracks per stage = 12 stage tracks)
// ============================================================================

export const STAGE_TRACKS: Record<CharacterId, StageTrack[]> = {
  // --------------------------------------------------------------------------
  // SOY — Corner Bodega Court (Eastside Blacktop · Dusk): Boom-bap & Funk-Hop
  // --------------------------------------------------------------------------
  soy: [
    {
      id: 'soy_eastside_bounce',
      title: 'Eastside Bounce',
      stageId: 'soy',
      bpm: 108,
      steps: 64,
      swing: 0.14,
      drumKit: 'boombap',
      bassTone: { wave: 'sawtooth', cutoff: 580, resonance: 3.2, gain: 0.34, decay: 0.19 },
      leadTone: { wave: 'square', detuneCents: 6, cutoff: 2600, gain: 0.15, decay: 0.18, vibrato: 4.5 },
      arpTone: { wave: 'triangle', cutoff: 2200, gain: 0.1, decay: 0.11 },
      padGain: 0.06,
      bass: seq([
        'F2', '-', 'F2', '-', 'Ab2', '-', 'C3', '-', 'Bb2', '-', 'Ab2', '-', 'G2', '-', 'Eb2', '-',
        'F2', '-', 'F2', 'G2', 'Ab2', '-', 'C3', '-', 'Eb3', '-', 'C3', '-', 'Bb2', 'Ab2', 'G2', '-',
      ]),
      lead: seq([
        'F4', '-', 'Ab4', 'C5', '-', 'Bb4', 'Ab4', '-', 'G4', '-', 'Eb4', 'F4', '-', '-', '-', '-',
        'C5', '-', 'Eb5', 'F5', '-', 'Eb5', 'C5', '-', 'Bb4', 'Ab4', 'G4', '-', 'F4', '-', '-', '-',
        'F4', 'G4', 'Ab4', '-', 'C5', '-', 'Eb5', '-', 'Db5', '-', 'C5', 'Bb4', 'Ab4', '-', 'G4', '-',
        'Ab4', '-', 'Bb4', 'C5', '-', 'Eb5', 'C5', '-', 'Bb4', '-', 'Ab4', 'G4', 'F4', '-', '-', '-',
      ]),
      arp: seq([
        'F3', 'Ab3', 'C4', 'Eb4', 'F3', 'Ab3', 'C4', 'Eb4',
        'Eb3', 'G3', 'Bb3', 'Eb4', 'Eb3', 'G3', 'Bb3', 'G3',
      ]),
      chords: [
        { step: 0, notes: seq(['F3', 'Ab3', 'C4', 'Eb4']), durationSteps: 4 },
        { step: 12, notes: seq(['Eb3', 'G3', 'Bb3', 'D4']), durationSteps: 3 },
        { step: 32, notes: seq(['Db3', 'F3', 'Ab3', 'C4']), durationSteps: 4 },
        { step: 48, notes: seq(['C3', 'E3', 'G3', 'Bb3']), durationSteps: 4 },
      ],
      kickSteps:  [1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0],
      snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      hatSteps:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 2, 0],
    },
    {
      id: 'soy_blacktop_hustle',
      title: 'Blacktop Hustle',
      stageId: 'soy',
      bpm: 116,
      steps: 64,
      swing: 0.1,
      drumKit: 'boombap',
      bassTone: { wave: 'sawtooth', cutoff: 720, resonance: 4.0, gain: 0.32, decay: 0.16 },
      leadTone: { wave: 'sawtooth', detuneCents: 8, cutoff: 2900, gain: 0.14, decay: 0.16, vibrato: 3.5 },
      arpTone: { wave: 'triangle', cutoff: 2600, gain: 0.11, decay: 0.1 },
      padGain: 0.05,
      bass: seq([
        'G2', '-', 'G3', '-', 'F2', 'G2', 'Bb2', '-', 'C3', '-', 'Bb2', '-', 'G2', '-', 'D2', 'F2',
        'G2', '-', 'G3', '-', 'Bb2', '-', 'C3', 'D3', 'Eb3', '-', 'D3', '-', 'C3', 'Bb2', 'A2', '-',
      ]),
      lead: seq([
        'G4', '-', 'Bb4', '-', 'D5', '-', 'C5', 'Bb4', 'A4', '-', 'G4', '-', 'F4', '-', 'D4', '-',
        'G4', 'A4', 'Bb4', '-', 'D5', '-', 'F5', '-', 'D5', '-', 'C5', 'Bb4', 'G4', '-', '-', '-',
        'C5', '-', 'Eb5', '-', 'G5', '-', 'F5', 'Eb5', 'D5', '-', 'C5', 'Bb4', 'A4', '-', 'F4', '-',
        'G4', '-', 'Bb4', 'C5', 'D5', '-', 'F5', 'D5', 'C5', 'Bb4', 'A4', 'F4', 'G4', '-', '-', '-',
      ]),
      arp: seq([
        'G3', 'Bb3', 'D4', 'F4', 'Bb3', 'D4', 'F4', 'G4',
        'C4', 'Eb4', 'G4', 'Bb4', 'D4', 'F4', 'A4', 'C5',
      ]),
      chords: [
        { step: 0, notes: seq(['G3', 'Bb3', 'D4', 'F4']), durationSteps: 3 },
        { step: 16, notes: seq(['C3', 'Eb3', 'G3', 'Bb3']), durationSteps: 3 },
        { step: 32, notes: seq(['Eb3', 'G3', 'Bb3', 'D4']), durationSteps: 4 },
        { step: 48, notes: seq(['D3', 'F3', 'A3', 'C4']), durationSteps: 4 },
      ],
      kickSteps:  [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0],
      snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      hatSteps:   [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 2, 0],
    },
    {
      id: 'soy_midnight_bodega',
      title: 'Midnight Bodega',
      stageId: 'soy',
      bpm: 102,
      steps: 64,
      swing: 0.16,
      drumKit: 'boombap',
      bassTone: { wave: 'triangle', cutoff: 520, resonance: 2.0, gain: 0.4, decay: 0.24 },
      leadTone: { wave: 'triangle', detuneCents: 4, cutoff: 2400, gain: 0.2, decay: 0.22, vibrato: 5.5 },
      arpTone: { wave: 'sine', cutoff: 2800, gain: 0.1, decay: 0.14 },
      padGain: 0.07,
      bass: seq([
        'C2', '-', '-', 'C2', 'Eb2', '-', 'G2', '-', 'Ab2', '-', '-', 'Ab2', 'G2', '-', 'F2', 'G2',
        'C2', '-', 'C3', '-', 'Bb2', '-', 'G2', '-', 'F2', '-', 'Eb2', '-', 'D2', '-', 'G2', '-',
      ]),
      lead: seq([
        'G4', '-', 'Eb4', 'G4', 'Bb4', '-', 'C5', '-', 'G4', '-', 'F4', 'Eb4', 'D4', '-', '-', '-',
        'C5', '-', 'D5', 'Eb5', 'G5', '-', 'F5', 'Eb5', 'D5', '-', 'Bb4', '-', 'C5', '-', '-', '-',
        'Ab4', '-', 'C5', 'Eb5', 'G5', '-', 'Eb5', '-', 'F5', '-', 'D5', 'Bb4', 'G4', '-', 'F4', '-',
        'Eb4', 'F4', 'G4', '-', 'Bb4', '-', 'D5', 'C5', 'B4', '-', 'G4', '-', 'C5', '-', '-', '-',
      ]),
      arp: seq([
        'C4', 'Eb4', 'G4', 'Bb4', 'D4', 'G4', 'Bb4', 'D5',
        'Ab3', 'C4', 'Eb4', 'G4', 'G3', 'B3', 'D4', 'F4',
      ]),
      chords: [
        { step: 0, notes: seq(['C3', 'Eb3', 'G3', 'Bb3']), durationSteps: 6 },
        { step: 24, notes: seq(['F3', 'Ab3', 'C4', 'Eb4']), durationSteps: 4 },
        { step: 48, notes: seq(['G3', 'B3', 'D4', 'F4']), durationSteps: 6 },
      ],
      kickSteps:  [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      hatSteps:   [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 2, 0],
    },
  ],

  // --------------------------------------------------------------------------
  // DAMIAN — Ironworks Loading Dock (South Pier Bay · Night): Heavy Industrial
  // --------------------------------------------------------------------------
  damian: [
    {
      id: 'damian_steel_pier',
      title: 'Steel Pier Crunch',
      stageId: 'damian',
      bpm: 138,
      steps: 64,
      swing: 0,
      drumKit: 'industrial',
      bassTone: { wave: 'sawtooth', cutoff: 840, resonance: 4.5, gain: 0.34, decay: 0.14 },
      leadTone: { wave: 'sawtooth', detuneCents: 11, cutoff: 2700, gain: 0.16, decay: 0.16, vibrato: 3.0 },
      arpTone: { wave: 'square', cutoff: 1800, gain: 0.09, decay: 0.09 },
      padGain: 0.05,
      bass: seq([
        'E2', 'E2', 'F2', 'E2', 'E2', 'G2', 'E2', 'F2', 'E2', 'E2', 'A2', 'G2', 'F2', 'E2', 'D2', 'E2',
        'E2', 'E2', 'F2', 'E2', 'B2', 'A2', 'G2', 'F2', 'E2', 'E2', 'C3', 'B2', 'A2', 'G2', 'F2', 'E2',
      ]),
      lead: seq([
        'E4', '-', 'F4', 'E4', 'G4', '-', 'F4', 'E4', 'B4', '-', 'A4', 'G4', 'F4', '-', 'E4', '-',
        'E4', 'G4', 'B4', '-', 'C5', '-', 'B4', 'A4', 'G4', '-', 'F4', 'E4', 'D4', '-', 'E4', '-',
        'E5', '-', 'D5', 'C5', 'B4', '-', 'A4', 'G4', 'F4', 'G4', 'A4', '-', 'B4', '-', 'G4', '-',
        'E4', 'F4', 'G4', 'A4', 'B4', '-', 'C5', 'B4', 'A4', 'G4', 'F4', 'D4', 'E4', '-', '-', '-',
      ]),
      arp: seq([
        'E3', 'B3', 'E4', 'F4', 'E3', 'B3', 'G4', 'F4',
        'E3', 'A3', 'C4', 'B3', 'D3', 'A3', 'F4', 'E4',
      ]),
      chords: [
        { step: 0, notes: seq(['E2', 'B2', 'E3']), durationSteps: 4 },
        { step: 16, notes: seq(['F2', 'C3', 'F3']), durationSteps: 4 },
        { step: 32, notes: seq(['G2', 'D3', 'G3']), durationSteps: 4 },
        { step: 48, notes: seq(['F2', 'C3', 'E3']), durationSteps: 4 },
      ],
      kickSteps:  [1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 0, 1, 0],
      snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      hatSteps:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0],
    },
    {
      id: 'damian_foreman_stomp',
      title: "Foreman's Shift",
      stageId: 'damian',
      bpm: 126,
      steps: 64,
      swing: 0,
      drumKit: 'industrial',
      bassTone: { wave: 'square', cutoff: 680, resonance: 3.8, gain: 0.32, decay: 0.18 },
      leadTone: { wave: 'square', detuneCents: 9, cutoff: 2300, gain: 0.14, decay: 0.2, vibrato: 2.5 },
      arpTone: { wave: 'sawtooth', cutoff: 1700, gain: 0.08, decay: 0.1 },
      padGain: 0.06,
      bass: seq([
        'D2', '-', 'D2', 'D3', '-', 'D2', 'F2', '-', 'G2', '-', 'F2', '-', 'D2', 'C2', 'D2', '-',
        'D2', '-', 'D2', 'D3', '-', 'Bb2', 'A2', '-', 'G2', 'F2', 'E2', '-', 'A2', '-', 'C3', 'A2',
      ]),
      lead: seq([
        'D4', '-', '-', 'F4', 'G4', '-', 'A4', '-', 'Bb4', '-', 'A4', 'G4', 'F4', '-', 'D4', '-',
        'D4', '-', 'F4', 'G4', 'A4', '-', 'C5', '-', 'Bb4', '-', 'A4', 'F4', 'E4', '-', 'A3', '-',
        'D5', '-', 'C5', 'Bb4', 'A4', '-', 'G4', 'F4', 'E4', '-', 'F4', 'G4', 'A4', '-', '-', '-',
        'Bb4', '-', 'A4', 'G4', 'F4', '-', 'E4', 'D4', 'C4', '-', 'E4', 'G4', 'D4', '-', '-', '-',
      ]),
      arp: seq([
        'D3', 'A3', 'D4', 'F4', 'Bb2', 'F3', 'Bb3', 'D4',
        'C3', 'G3', 'C4', 'E4', 'A2', 'E3', 'A3', 'C4',
      ]),
      chords: [
        { step: 0, notes: seq(['D2', 'A2', 'D3']), durationSteps: 6 },
        { step: 24, notes: seq(['Bb2', 'F3', 'Bb3']), durationSteps: 4 },
        { step: 48, notes: seq(['A2', 'E3', 'A3']), durationSteps: 6 },
      ],
      kickSteps:  [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0],
      snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
      hatSteps:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 2, 1],
    },
    {
      id: 'damian_iron_lockdown',
      title: 'Harbor Lockdown',
      stageId: 'damian',
      bpm: 144,
      steps: 64,
      swing: 0,
      drumKit: 'industrial',
      bassTone: { wave: 'sawtooth', cutoff: 900, resonance: 4.2, gain: 0.33, decay: 0.12 },
      leadTone: { wave: 'sawtooth', detuneCents: 12, cutoff: 3000, gain: 0.15, decay: 0.14 },
      arpTone: { wave: 'square', cutoff: 2000, gain: 0.09, decay: 0.08 },
      padGain: 0.05,
      bass: seq([
        'F#2', 'F#2', 'G2', 'F#2', 'A2', 'F#2', 'G2', 'F#2',
        'B2', 'B2', 'C#3', 'B2', 'A2', 'G2', 'F#2', 'E2',
      ]),
      lead: seq([
        'F#4', '-', 'G4', 'A4', 'C#5', '-', 'B4', 'A4', 'G4', '-', 'F#4', 'E4', 'F#4', '-', '-', '-',
        'F#4', 'A4', 'C#5', '-', 'E5', '-', 'D5', 'C#5', 'B4', '-', 'A4', 'G4', 'F#4', '-', '-', '-',
        'C#5', '-', 'D5', 'C#5', 'B4', '-', 'A4', 'G4', 'A4', '-', 'B4', 'A4', 'G4', '-', 'F#4', '-',
        'F#4', 'G4', 'A4', 'B4', 'C#5', '-', 'E5', 'D5', 'C#5', 'B4', 'A4', 'G4', 'F#4', '-', '-', '-',
      ]),
      arp: seq([
        'F#3', 'C#4', 'F#4', 'G4', 'F#3', 'C#4', 'A4', 'G4',
        'B3', 'F#4', 'B4', 'A4', 'G3', 'D4', 'G4', 'F#4',
      ]),
      chords: [
        { step: 0, notes: seq(['F#2', 'C#3', 'F#3']), durationSteps: 4 },
        { step: 32, notes: seq(['G2', 'D3', 'G3']), durationSteps: 4 },
      ],
      kickSteps:  [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0],
      snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      hatSteps:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1],
    },
  ],

  // --------------------------------------------------------------------------
  // DYLAN — Mall Rooftop Arcade (Westgate Deck · Sunset): Synthwave / 16-Bit
  // --------------------------------------------------------------------------
  dylan: [
    {
      id: 'dylan_westgate_sunset',
      title: 'Westgate Sunset',
      stageId: 'dylan',
      bpm: 132,
      steps: 64,
      swing: 0,
      drumKit: 'synthwave',
      bassTone: { wave: 'sawtooth', cutoff: 760, resonance: 2.8, gain: 0.32, decay: 0.14 },
      leadTone: { wave: 'sawtooth', detuneCents: 10, cutoff: 3400, gain: 0.16, decay: 0.18, vibrato: 5.0 },
      arpTone: { wave: 'triangle', cutoff: 3200, gain: 0.12, decay: 0.11 },
      padGain: 0.07,
      bass: seq([
        'A2', 'A2', 'A3', 'A2', 'A2', 'A2', 'A3', 'A2',
        'F2', 'F2', 'F3', 'F2', 'F2', 'F2', 'F3', 'F2',
        'G2', 'G2', 'G3', 'G2', 'G2', 'G2', 'G3', 'G2',
        'E2', 'E2', 'E3', 'E2', 'G2', 'G2', 'B2', 'G2',
      ]),
      lead: seq([
        'A4', '-', 'C5', 'E5', '-', 'D5', 'C5', 'B4', 'C5', '-', 'E5', '-', 'A5', '-', 'G5', '-',
        'F5', '-', 'E5', 'D5', 'C5', '-', 'A4', 'C5', 'D5', '-', 'E5', '-', 'B4', '-', 'G4', '-',
        'A4', 'B4', 'C5', 'E5', 'G5', '-', 'E5', 'C5', 'F5', '-', 'E5', 'D5', 'C5', '-', 'A4', '-',
        'D5', '-', 'E5', 'F5', 'G5', '-', 'B5', 'G5', 'E5', '-', 'D5', 'B4', 'A4', '-', '-', '-',
      ]),
      arp: seq([
        'A3', 'C4', 'E4', 'A4', 'E4', 'C4', 'A3', 'E4',
        'F3', 'A3', 'C4', 'F4', 'G3', 'B3', 'D4', 'G4',
      ]),
      chords: [
        { step: 0, notes: seq(['A3', 'C4', 'E4']), durationSteps: 8 },
        { step: 16, notes: seq(['F3', 'A3', 'C4']), durationSteps: 8 },
        { step: 32, notes: seq(['G3', 'B3', 'D4']), durationSteps: 8 },
        { step: 48, notes: seq(['E3', 'G3', 'B3']), durationSteps: 8 },
      ],
      kickSteps:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      hatSteps:   [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 2, 0],
    },
    {
      id: 'dylan_quarter_up',
      title: 'Quarter Up',
      stageId: 'dylan',
      bpm: 140,
      steps: 64,
      swing: 0,
      drumKit: 'synthwave',
      bassTone: { wave: 'square', cutoff: 820, resonance: 3.0, gain: 0.3, decay: 0.13 },
      leadTone: { wave: 'square', detuneCents: 7, cutoff: 3400, gain: 0.15, decay: 0.15, vibrato: 4.5 },
      arpTone: { wave: 'triangle', cutoff: 3400, gain: 0.12, decay: 0.09 },
      padGain: 0.05,
      bass: seq([
        'D2', 'D3', 'D2', 'F2', 'G2', 'D2', 'A2', 'C3',
        'D2', 'D3', 'C2', 'C3', 'Bb1', 'Bb2', 'C2', 'C3',
      ]),
      lead: seq([
        'D5', '-', 'F5', 'A5', '-', 'G5', 'F5', 'E5', 'D5', 'C5', 'D5', '-', 'A4', '-', '-', '-',
        'F5', '-', 'G5', 'A5', 'C6', '-', 'A5', 'G5', 'F5', '-', 'E5', 'D5', 'C5', '-', 'A4', '-',
        'Bb4', '-', 'D5', 'F5', 'G5', '-', 'F5', 'D5', 'C5', '-', 'E5', 'G5', 'A5', '-', 'G5', '-',
        'F5', 'E5', 'D5', 'C5', 'D5', '-', 'F5', 'A5', 'G5', '-', 'E5', 'C5', 'D5', '-', '-', '-',
      ]),
      arp: seq([
        'D4', 'F4', 'A4', 'C5', 'D4', 'F4', 'A4', 'D5',
        'Bb3', 'D4', 'F4', 'Bb4', 'C4', 'E4', 'G4', 'C5',
      ]),
      chords: [
        { step: 0, notes: seq(['D3', 'F3', 'A3', 'C4']), durationSteps: 6 },
        { step: 24, notes: seq(['C3', 'E3', 'G3', 'Bb3']), durationSteps: 6 },
        { step: 48, notes: seq(['Bb2', 'D3', 'F3', 'A3']), durationSteps: 6 },
      ],
      kickSteps:  [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 1],
      snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      hatSteps:   [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 2, 0],
    },
    {
      id: 'dylan_neon_overpass',
      title: 'Neon Overpass',
      stageId: 'dylan',
      bpm: 124,
      steps: 64,
      swing: 0,
      drumKit: 'synthwave',
      bassTone: { wave: 'sawtooth', cutoff: 700, resonance: 2.5, gain: 0.34, decay: 0.16 },
      leadTone: { wave: 'sawtooth', detuneCents: 9, cutoff: 3100, gain: 0.15, decay: 0.2, vibrato: 5.5 },
      arpTone: { wave: 'triangle', cutoff: 3000, gain: 0.11, decay: 0.12 },
      padGain: 0.08,
      bass: seq([
        'E2', 'E2', 'E3', 'E2', 'E2', 'E2', 'G2', 'B2',
        'C2', 'C2', 'C3', 'C2', 'D2', 'D2', 'D3', 'D2',
      ]),
      lead: seq([
        'B4', '-', 'E5', '-', 'G5', '-', 'F#5', 'E5', 'D5', '-', 'B4', '-', 'A4', '-', 'B4', '-',
        'C5', '-', 'D5', 'E5', 'G5', '-', 'F#5', 'D5', 'E5', '-', '-', '-', '-', '-', '-', '-',
        'E5', '-', 'G5', 'A5', 'B5', '-', 'A5', 'G5', 'F#5', '-', 'D5', 'E5', 'F#5', '-', 'D5', '-',
        'C5', 'D5', 'E5', '-', 'F#5', '-', 'D5', 'B4', 'E5', '-', '-', '-', '-', '-', '-', '-',
      ]),
      arp: seq([
        'E4', 'G4', 'B4', 'E5', 'B4', 'G4', 'E4', 'B3',
        'C4', 'E4', 'G4', 'C5', 'D4', 'F#4', 'A4', 'D5',
      ]),
      chords: [
        { step: 0, notes: seq(['E3', 'G3', 'B3']), durationSteps: 8 },
        { step: 16, notes: seq(['C3', 'E3', 'G3']), durationSteps: 8 },
        { step: 32, notes: seq(['D3', 'F#3', 'A3']), durationSteps: 8 },
        { step: 48, notes: seq(['B2', 'D3', 'F#3']), durationSteps: 8 },
      ],
      kickSteps:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
      snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      hatSteps:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 2, 0],
    },
  ],

  // --------------------------------------------------------------------------
  // LORENA — Plaza del Ritmo: Mariachi, Cumbia & Fiesta Arcade
  // --------------------------------------------------------------------------
  lorena: [
    {
      id: 'lorena_plaza_mariachi',
      title: 'Plaza Mariachi',
      stageId: 'lorena',
      bpm: 144,
      steps: 64,
      swing: 0,
      drumKit: 'mariachi',
      // Warm guitarrón bounce (Am -> G -> F -> E7 Andalusian/Mariachi cadence)
      bassTone: { wave: 'triangle', cutoff: 640, resonance: 2.0, gain: 0.42, decay: 0.16 },
      // Brassy dual-trumpet lead + parallel 3rd duet harmony
      leadTone: { wave: 'sawtooth', detuneCents: 7, cutoff: 3400, gain: 0.145, decay: 0.17, vibrato: 6.2 },
      // Nylon requinto guitar arpeggios
      arpTone: { wave: 'triangle', cutoff: 3200, gain: 0.11, decay: 0.095 },
      padGain: 0.065,
      bass: seq([
        'A2', '-', 'E2', '-', 'A2', '-', 'E2', '-', 'A2', '-', 'E2', '-', 'A2', 'G2', 'F2', '-',
        'G2', '-', 'D2', '-', 'G2', '-', 'D2', '-', 'G2', '-', 'D2', '-', 'G2', 'F2', 'E2', '-',
        'F2', '-', 'C2', '-', 'F2', '-', 'C2', '-', 'F2', '-', 'C2', '-', 'F2', 'E2', 'D2', '-',
        'E2', '-', 'B1', '-', 'E2', '-', 'B1', '-', 'E2', '-', 'G#2', '-', 'B2', '-', 'E2', '-',
      ]),
      lead: seq([
        'E5', '-', 'A5', 'B5', 'C6', '-', 'B5', 'A5', 'G#5', 'A5', 'B5', '-', 'E5', '-', '-', '-',
        'D5', '-', 'G5', 'A5', 'B5', '-', 'A5', 'G5', 'F#5', 'G5', 'A5', '-', 'D5', '-', '-', '-',
        'C5', '-', 'F5', 'G5', 'A5', '-', 'G5', 'F5', 'E5', 'F5', 'G5', '-', 'C5', '-', '-', '-',
        'B4', 'C5', 'D5', 'E5', 'F5', 'E5', 'D5', 'C5', 'B4', '-', 'G#4', '-', 'E4', '-', '-', '-',
      ]),
      // Classic mariachi trumpet harmony in parallel 3rds below the lead
      leadHarmony: seq([
        'C5', '-', 'E5', 'G5', 'A5', '-', 'G5', 'E5', 'E5', 'F5', 'G#5', '-', 'B4', '-', '-', '-',
        'B4', '-', 'D5', 'F5', 'G5', '-', 'F5', 'D5', 'D5', 'E5', 'F5', '-', 'B4', '-', '-', '-',
        'A4', '-', 'C5', 'E5', 'F5', '-', 'E5', 'C5', 'C5', 'D5', 'E5', '-', 'A4', '-', '-', '-',
        'G#4', 'A4', 'B4', 'C5', 'D5', 'C5', 'B4', 'A4', 'G#4', '-', 'E4', '-', 'B3', '-', '-', '-',
      ]),
      arp: seq([
        'A3', 'C4', 'E4', 'A4', 'E4', 'C4', 'A3', 'E4',
        'G3', 'B3', 'D4', 'G4', 'D4', 'B3', 'G3', 'D4',
        'F3', 'A3', 'C4', 'F4', 'C4', 'A3', 'F3', 'C4',
        'E3', 'G#3', 'B3', 'E4', 'D4', 'B3', 'G#3', 'E3',
      ]),
      // Offbeat vihuela chord chops on the '&' of every beat
      chords: [
        { step: 2, notes: seq(['A3', 'C4', 'E4']), durationSteps: 1.4 },
        { step: 6, notes: seq(['A3', 'C4', 'E4']), durationSteps: 1.4 },
        { step: 10, notes: seq(['A3', 'C4', 'E4']), durationSteps: 1.4 },
        { step: 14, notes: seq(['A3', 'C4', 'E4']), durationSteps: 1.4 },
        { step: 18, notes: seq(['G3', 'B3', 'D4']), durationSteps: 1.4 },
        { step: 22, notes: seq(['G3', 'B3', 'D4']), durationSteps: 1.4 },
        { step: 26, notes: seq(['G3', 'B3', 'D4']), durationSteps: 1.4 },
        { step: 30, notes: seq(['G3', 'B3', 'D4']), durationSteps: 1.4 },
        { step: 34, notes: seq(['F3', 'A3', 'C4']), durationSteps: 1.4 },
        { step: 38, notes: seq(['F3', 'A3', 'C4']), durationSteps: 1.4 },
        { step: 42, notes: seq(['F3', 'A3', 'C4']), durationSteps: 1.4 },
        { step: 46, notes: seq(['F3', 'A3', 'C4']), durationSteps: 1.4 },
        { step: 50, notes: seq(['E3', 'G#3', 'B3', 'D4']), durationSteps: 1.4 },
        { step: 54, notes: seq(['E3', 'G#3', 'B3', 'D4']), durationSteps: 1.4 },
        { step: 58, notes: seq(['E3', 'G#3', 'B3', 'D4']), durationSteps: 1.8 },
      ],
      kickSteps:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
      snareSteps: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
      hatSteps:   [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 2, 0],
    },
    {
      id: 'lorena_cumbia_relampago',
      title: 'Cumbia Relámpago',
      stageId: 'lorena',
      bpm: 118,
      steps: 64,
      swing: 0.05,
      drumKit: 'mariachi',
      // Classic cumbia arpeggiated bass (Dm -> C -> Bb -> A7)
      bassTone: { wave: 'triangle', cutoff: 600, resonance: 2.4, gain: 0.44, decay: 0.19 },
      // Accordion / brass street cumbia melody with duet 3rds
      leadTone: { wave: 'sawtooth', detuneCents: 10, cutoff: 2900, gain: 0.135, decay: 0.17, vibrato: 5.0 },
      arpTone: { wave: 'triangle', cutoff: 3000, gain: 0.1, decay: 0.1 },
      padGain: 0.06,
      bass: seq([
        'D2', '-', 'F2', '-', 'A2', '-', 'F2', '-', 'D2', '-', 'F2', '-', 'A2', 'G2', 'F2', '-',
        'C2', '-', 'E2', '-', 'G2', '-', 'E2', '-', 'C2', '-', 'E2', '-', 'G2', 'F2', 'E2', '-',
        'Bb1', '-', 'D2', '-', 'F2', '-', 'D2', '-', 'Bb1', '-', 'D2', '-', 'F2', 'E2', 'D2', '-',
        'A1', '-', 'C#2', '-', 'E2', '-', 'G2', '-', 'A2', '-', 'G2', '-', 'E2', 'C#2', 'A1', '-',
      ]),
      lead: seq([
        'A4', '-', 'D5', 'E5', 'F5', '-', 'E5', 'D5', 'F5', '-', 'E5', 'D5', 'A4', '-', '-', '-',
        'G4', '-', 'C5', 'D5', 'E5', '-', 'D5', 'C5', 'E5', '-', 'D5', 'C5', 'G4', '-', '-', '-',
        'F4', '-', 'Bb4', 'C5', 'D5', '-', 'C5', 'Bb4', 'D5', '-', 'C5', 'Bb4', 'F4', '-', '-', '-',
        'E4', 'G4', 'A4', 'C#5', 'E5', '-', 'D5', 'C#5', 'B4', '-', 'C#5', 'A4', 'D5', '-', '-', '-',
      ]),
      leadHarmony: seq([
        'F4', '-', 'A4', 'C5', 'D5', '-', 'C5', 'A4', 'D5', '-', 'C5', 'A4', 'F4', '-', '-', '-',
        'E4', '-', 'G4', 'B4', 'C5', '-', 'B4', 'G4', 'C5', '-', 'B4', 'G4', 'E4', '-', '-', '-',
        'D4', '-', 'F4', 'A4', 'Bb4', '-', 'A4', 'F4', 'Bb4', '-', 'A4', 'F4', 'D4', '-', '-', '-',
        'C#4', 'E4', 'G4', 'A4', 'C#5', '-', 'Bb4', 'A4', 'G4', '-', 'A4', 'E4', 'F4', '-', '-', '-',
      ]),
      arp: seq([
        'D4', 'F4', 'A4', 'D5', 'C4', 'E4', 'G4', 'C5',
        'Bb3', 'D4', 'F4', 'Bb4', 'A3', 'C#4', 'E4', 'G4',
      ]),
      // Classic cumbia offbeat guitar/accordion chops
      chords: [
        { step: 2, notes: seq(['D4', 'F4', 'A4']), durationSteps: 1.5 },
        { step: 6, notes: seq(['D4', 'F4', 'A4']), durationSteps: 1.5 },
        { step: 10, notes: seq(['D4', 'F4', 'A4']), durationSteps: 1.5 },
        { step: 14, notes: seq(['D4', 'F4', 'A4']), durationSteps: 1.5 },
        { step: 18, notes: seq(['C4', 'E4', 'G4']), durationSteps: 1.5 },
        { step: 22, notes: seq(['C4', 'E4', 'G4']), durationSteps: 1.5 },
        { step: 26, notes: seq(['C4', 'E4', 'G4']), durationSteps: 1.5 },
        { step: 30, notes: seq(['C4', 'E4', 'G4']), durationSteps: 1.5 },
        { step: 34, notes: seq(['Bb3', 'D4', 'F4']), durationSteps: 1.5 },
        { step: 38, notes: seq(['Bb3', 'D4', 'F4']), durationSteps: 1.5 },
        { step: 42, notes: seq(['Bb3', 'D4', 'F4']), durationSteps: 1.5 },
        { step: 46, notes: seq(['Bb3', 'D4', 'F4']), durationSteps: 1.5 },
        { step: 50, notes: seq(['A3', 'C#4', 'E4', 'G4']), durationSteps: 1.5 },
        { step: 54, notes: seq(['A3', 'C#4', 'E4', 'G4']), durationSteps: 1.5 },
        { step: 58, notes: seq(['A3', 'C#4', 'E4', 'G4']), durationSteps: 2.0 },
      ],
      // Iconic cumbia güiro/kick/timbale syncopation
      kickSteps:  [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      snareSteps: [0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1],
      hatSteps:   [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 2, 1],
    },
    {
      id: 'lorena_jarabe_huracan',
      title: 'Jarabe Huracán',
      stageId: 'lorena',
      bpm: 154,
      steps: 64,
      swing: 0,
      drumKit: 'mariachi',
      // Festive Son Jalisciense / Jarabe major-key energy (G -> C -> D7 -> G)
      bassTone: { wave: 'triangle', cutoff: 680, resonance: 2.2, gain: 0.4, decay: 0.14 },
      leadTone: { wave: 'sawtooth', detuneCents: 7, cutoff: 3600, gain: 0.145, decay: 0.15, vibrato: 6.0 },
      arpTone: { wave: 'triangle', cutoff: 3500, gain: 0.115, decay: 0.085 },
      padGain: 0.06,
      bass: seq([
        'G2', '-', 'D2', '-', 'G2', '-', 'D2', '-', 'G2', '-', 'B2', '-', 'D3', 'B2', 'G2', '-',
        'C3', '-', 'G2', '-', 'C3', '-', 'G2', '-', 'C3', '-', 'B2', 'A2', 'G2', 'F#2', 'E2', '-',
        'D2', '-', 'A2', '-', 'D2', '-', 'F#2', '-', 'A2', '-', 'D3', '-', 'C3', 'B2', 'A2', '-',
        'G2', '-', 'D2', '-', 'G2', 'A2', 'B2', '-', 'D3', '-', 'A2', '-', 'G2', '-', 'D2', '-',
      ]),
      lead: seq([
        'D5', 'G5', 'B5', 'G5', 'D5', 'G5', 'B5', 'G5', 'A5', 'B5', 'C6', 'B5', 'A5', '-', 'D5', '-',
        'E5', 'G5', 'C6', 'G5', 'E5', 'G5', 'C6', 'G5', 'B5', 'A5', 'G5', 'F#5', 'E5', '-', 'C5', '-',
        'D5', 'F#5', 'A5', 'D6', 'C6', 'B5', 'A5', 'G5', 'F#5', 'G5', 'A5', 'B5', 'C6', '-', 'A5', '-',
        'B5', '-', 'G5', '-', 'D5', 'E5', 'F#5', 'G5', 'A5', 'B5', 'C6', 'A5', 'G5', '-', '-', '-',
      ]),
      leadHarmony: seq([
        'B4', 'D5', 'G5', 'D5', 'B4', 'D5', 'G5', 'D5', 'F#5', 'G5', 'A5', 'G5', 'F#5', '-', 'B4', '-',
        'C5', 'E5', 'G5', 'E5', 'C5', 'E5', 'G5', 'E5', 'G5', 'F#5', 'E5', 'D5', 'C5', '-', 'A4', '-',
        'A4', 'D5', 'F#5', 'B5', 'A5', 'G5', 'F#5', 'E5', 'D5', 'E5', 'F#5', 'G5', 'A5', '-', 'F#5', '-',
        'G5', '-', 'D5', '-', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5', 'A5', 'F#5', 'D5', '-', '-', '-',
      ]),
      arp: seq([
        'G4', 'B4', 'D5', 'G5', 'D5', 'B4', 'G4', 'D4',
        'C4', 'E4', 'G4', 'C5', 'D4', 'F#4', 'A4', 'C5',
      ]),
      chords: [
        { step: 2, notes: seq(['G3', 'B3', 'D4']), durationSteps: 1.3 },
        { step: 6, notes: seq(['G3', 'B3', 'D4']), durationSteps: 1.3 },
        { step: 10, notes: seq(['G3', 'B3', 'D4']), durationSteps: 1.3 },
        { step: 14, notes: seq(['G3', 'B3', 'D4']), durationSteps: 1.3 },
        { step: 18, notes: seq(['C4', 'E4', 'G4']), durationSteps: 1.3 },
        { step: 22, notes: seq(['C4', 'E4', 'G4']), durationSteps: 1.3 },
        { step: 26, notes: seq(['C4', 'E4', 'G4']), durationSteps: 1.3 },
        { step: 30, notes: seq(['C4', 'E4', 'G4']), durationSteps: 1.3 },
        { step: 34, notes: seq(['D3', 'F#3', 'A3', 'C4']), durationSteps: 1.3 },
        { step: 38, notes: seq(['D3', 'F#3', 'A3', 'C4']), durationSteps: 1.3 },
        { step: 42, notes: seq(['D3', 'F#3', 'A3', 'C4']), durationSteps: 1.3 },
        { step: 46, notes: seq(['D3', 'F#3', 'A3', 'C4']), durationSteps: 1.3 },
        { step: 50, notes: seq(['G3', 'B3', 'D4']), durationSteps: 1.3 },
        { step: 54, notes: seq(['D3', 'F#3', 'A3', 'C4']), durationSteps: 1.3 },
        { step: 58, notes: seq(['G3', 'B3', 'D4']), durationSteps: 1.8 },
      ],
      kickSteps:  [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      snareSteps: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 1],
      hatSteps:   [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 2, 1],
    },
  ],
};

// ============================================================================
// Victory Transition Themes (played immediately on MATCH_OVER into ResultsScreen)
// ============================================================================

// Four bars of call and response in F minor. The stereo meters follow this clock.
export const TITLE_TRACK = {
  id: 'rooftop_radio',
  title: 'Rooftop Radio',
  bpm: 96,
  steps: 64,
  swing: 0.16,
  drumKit: 'boombap',
  bassTone: { wave: 'sawtooth', cutoff: 370, resonance: 2.1, gain: 0.41, decay: 0.31 },
  leadTone: { wave: 'sawtooth', cutoff: 1700, detuneCents: 9, gain: 0.17, decay: 0.24 },
  arpTone: { wave: 'triangle', cutoff: 2200, gain: 0.14, decay: 0.2 },
  padGain: 0.16,
  bass: seq([
    'F2','-','-','F2','-','-','Ab2','-','C3','-','Eb3','-','-','C3','-','G2',
    'F2','-','-','-','-','F2','-','Eb2','F2','-','-','Ab2','-','-','C3','-',
    'Db2','-','-','Db3','-','-','Ab2','-','Db2','-','Eb2','-','-','F2','-','-',
    'C2','-','-','G2','-','Bb2','-','C3','-','-','G2','-','-','-','E2','-',
  ]),
  lead: seq([
    'C5','-','-','Ab4','-','-','F4','-','-','-','-','-','-','-','-','-',
    '-','-','-','-','-','-','-','-','Eb4','-','F4','-','-','-','G4','-',
    'Ab4','-','-','C5','-','-','Eb5','-','-','-','-','-','-','-','-','-',
    'D5','-','-','C5','-','-','G4','-','-','-','-','-','-','-','-','-',
  ]),
  leadHarmony: seq([
    'Ab4','-','-','F4','-','-','C4','-','-','-','-','-','-','-','-','-',
    '-','-','-','-','-','-','-','-','C4','-','C4','-','-','-','Eb4','-',
    'F4','-','-','Ab4','-','-','C5','-','-','-','-','-','-','-','-','-',
    'Bb4','-','-','G4','-','-','E4','-','-','-','-','-','-','-','-','-',
  ]),
  arp: seq(['-','-','-','-','-','-','-','-','-','C5','-','Ab4','-','Eb5','-','C5',
            '-','-','F4','-','-','Ab4','-','-','-','-','-','-','-','-','-','-']),
  chords: [
    { step: 0, notes: seq(['Ab3','C4','Eb4','G4']), durationSteps: 6 },
    { step: 14, notes: seq(['Ab3','C4','Eb4']), durationSteps: 3 },
    { step: 24, notes: seq(['G3','Bb3','Eb4']), durationSteps: 3 },
    { step: 32, notes: seq(['F3','Ab3','C4','Eb4']), durationSteps: 7 },
    { step: 46, notes: seq(['F3','Ab3','C4']), durationSteps: 2 },
    { step: 48, notes: seq(['E3','Bb3','D4','G4']), durationSteps: 7 },
  ],
  kickSteps:  [1,0,0,1,0,0,0,0,1,0,1,0,0,0,0,0, 1,0,0,0,0,1,0,1,0,0,1,0,0,0,0,0],
  snareSteps: [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
  hatSteps:   [1,0,1,0,1,0,1,1,1,0,2,0,1,0,1,0],
} satisfies LoopTrack;

const VICTORY_TRACKS: Record<VictoryOutcome, VictoryTrack> = {
  0: {
    id: 'victory_player_triumph',
    bpm: 132,
    fanfare: [
      { step: 0, notes: seq(['C4', 'E4', 'G4']), durationSteps: 2 },
      { step: 2, notes: seq(['D4', 'F4', 'A4']), durationSteps: 2 },
      { step: 4, notes: seq(['E4', 'G4', 'B4']), durationSteps: 2 },
      { step: 6, notes: seq(['G4', 'C5', 'E5']), durationSteps: 8 },
    ],
    bass: seq([
      'C3', '-', 'C3', '-', 'G2', '-', 'C3', '-', 'A2', '-', 'A2', '-', 'E2', '-', 'A2', '-',
      'F2', '-', 'F2', '-', 'G2', '-', 'B2', '-', 'C3', '-', 'G2', '-', 'C3', 'D3', 'E3', '-',
    ]),
    lead: seq([
      'G5', '-', 'E5', 'G5', 'A5', '-', 'G5', '-', 'E5', '-', 'C5', 'D5', 'E5', '-', '-', '-',
      'F5', '-', 'E5', 'D5', 'G5', '-', 'B5', '-', 'C6', '-', '-', '-', '-', '-', '-', '-',
    ]),
    arp: seq([
      'C4', 'E4', 'G4', 'C5', 'A3', 'C4', 'E4', 'A4',
      'F3', 'A3', 'C4', 'F4', 'G3', 'B3', 'D4', 'G4',
    ]),
    kickSteps:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hatSteps:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 2, 0],
  },
  1: {
    id: 'victory_cpu_challenger',
    bpm: 120,
    fanfare: [
      { step: 0, notes: seq(['A3', 'C4', 'E4']), durationSteps: 3 },
      { step: 3, notes: seq(['G3', 'B3', 'D4']), durationSteps: 3 },
      { step: 6, notes: seq(['A3', 'C4', 'E4', 'A4']), durationSteps: 8 },
    ],
    bass: seq([
      'A2', '-', 'A2', '-', 'E2', '-', 'G2', '-', 'F2', '-', 'F2', '-', 'D2', '-', 'E2', '-',
      'A2', '-', 'C3', '-', 'D3', '-', 'C3', '-', 'B2', '-', 'G2', '-', 'E2', '-', 'G2', '-',
    ]),
    lead: seq([
      'E5', '-', 'C5', 'A4', 'B4', '-', 'G4', '-', 'A4', '-', 'C5', 'D5', 'E5', '-', '-', '-',
      'F5', '-', 'E5', 'D5', 'C5', '-', 'B4', '-', 'A4', '-', '-', '-', '-', '-', '-', '-',
    ]),
    arp: seq([
      'A3', 'C4', 'E4', 'G4', 'F3', 'A3', 'C4', 'E4',
      'D3', 'F3', 'A3', 'C4', 'E3', 'G3', 'B3', 'D4',
    ]),
    kickSteps:  [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hatSteps:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 2, 0],
  },
  DRAW: {
    id: 'victory_draw_resolve',
    bpm: 116,
    fanfare: [
      { step: 0, notes: seq(['D4', 'G4', 'A4']), durationSteps: 4 },
      { step: 4, notes: seq(['D4', 'F#4', 'A4']), durationSteps: 8 },
    ],
    bass: seq([
      'D2', '-', 'D2', '-', 'A2', '-', 'D2', '-', 'C2', '-', 'C2', '-', 'G2', '-', 'C2', '-',
      'Bb1', '-', 'Bb1', '-', 'C2', '-', 'G2', '-', 'D2', '-', 'A2', '-', 'D2', '-', 'C2', '-',
    ]),
    lead: seq([
      'A4', '-', 'G4', 'F4', 'G4', '-', 'A4', '-', 'C5', '-', 'Bb4', 'A4', 'G4', '-', '-', '-',
      'F4', '-', 'G4', 'A4', 'Bb4', '-', 'C5', '-', 'D5', '-', '-', '-', '-', '-', '-', '-',
    ]),
    arp: seq([
      'D4', 'F4', 'A4', 'C5', 'C4', 'E4', 'G4', 'Bb4',
      'Bb3', 'D4', 'F4', 'A4', 'A3', 'D4', 'E4', 'A4',
    ]),
    kickSteps:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hatSteps:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 2, 0],
  },
};

export function getTracksForStage(stageId: CharacterId): StageTrack[] {
  return STAGE_TRACKS[stageId];
}

export function pickRandomTrackForStage(
  stageId: CharacterId,
  avoidTrackId?: string | null,
  rng: () => number = Math.random
): StageTrack {
  const pool = STAGE_TRACKS[stageId];
  const candidates =
    avoidTrackId && pool.length > 1 ? pool.filter((t) => t.id !== avoidTrackId) : pool;
  const idx = Math.floor(rng() * candidates.length) % candidates.length;
  return candidates[idx];
}

export interface StartBattleOptions {
  resume?: boolean;
  forceNewTrack?: boolean;
}

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.13;

export class BackgroundMusicEngine {
  private ctx: AudioContext | null = null;
  private destination: AudioNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private masterBus: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private battleBus: GainNode | null = null;
  private victoryBus: GainNode | null = null;
  private mix?: ReturnType<typeof createMusicMix>;

  private mode: MusicMode = 'idle';
  private activeStage: CharacterId | null = null;
  private currentTrack: StageTrack | typeof TITLE_TRACK | null = null;
  private lastTrackByStage: Partial<Record<CharacterId, string>> = {};
  private arrangementVariant = 0;

  private battleStep = 0;
  private battleLoopCount = 0;
  private nextBattleNoteTime = 0;

  private victoryTrack: VictoryTrack | null = null;
  private victoryStep = 0;
  private victoryLoopCount = 0;
  private nextVictoryNoteTime = 0;

  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private duckTimeout: ReturnType<typeof setTimeout> | null = null;
  private musicMuted = false;

  private ensureAudioGraph(
    ctx: AudioContext,
    noiseBuffer: AudioBuffer | null,
    destination: AudioNode
  ): void {
    this.noiseBuffer = noiseBuffer;
    if (this.ctx === ctx && this.masterBus && this.destination === destination) {
      return;
    }

    this.ctx = ctx;
    this.destination = destination;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 12;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.14;

    const duckGain = ctx.createGain();
    duckGain.gain.value = 1;

    const masterBus = ctx.createGain();
    masterBus.gain.value = 1;

    const battleBus = ctx.createGain();
    battleBus.gain.value = 1;

    const victoryBus = ctx.createGain();
    victoryBus.gain.value = 0;

    battleBus.connect(duckGain);
    victoryBus.connect(duckGain);
    duckGain.connect(compressor);
    compressor.connect(masterBus);
    masterBus.connect(destination);

    this.masterBus = masterBus;
    this.duckGain = duckGain;
    this.battleBus = battleBus;
    this.victoryBus = victoryBus;
  }

  public setMuted(muted: boolean): void {
    this.musicMuted = muted;
  }

  public getMode(): MusicMode {
    return this.mode;
  }

  public getCurrentTrack(): StageTrack | null {
    return this.currentTrack && 'stageId' in this.currentTrack ? this.currentTrack : null;
  }

  public startTitleMusic(ctx: AudioContext, noise: AudioBuffer | null, output: AudioNode) {
    if (this.mode === 'title') return;
    this.ensureAudioGraph(ctx, noise, output);
    this.startLoop(ctx, TITLE_TRACK, null);
  }

  public getTitleBeat() {
    if (this.mode === 'title' && !this.musicMuted) return this.loopBeat();
  }

  public getBattleBeat() {
    if (this.mode === 'battle') return this.loopBeat();
  }

  // The scheduler queues sixteenth notes ahead of playback. Subtract that
  // lead so visual cues follow the audible beat, including after a resume.
  private loopBeat(): number | undefined {
    if (!this.currentTrack || this.ctx?.state !== 'running') return;
    const steps = this.battleLoopCount * this.currentTrack.steps + this.battleStep;
    const lead = this.nextBattleNoteTime - this.ctx.currentTime;
    return Math.max(0, steps / 4 - lead * this.currentTrack.bpm / 60);
  }

  public getActiveStage(): CharacterId | null {
    return this.activeStage;
  }

  public startBattleMusic(
    ctx: AudioContext,
    noiseBuffer: AudioBuffer | null,
    destination: AudioNode,
    stageId: CharacterId,
    options: StartBattleOptions = {}
  ): StageTrack {
    this.ensureAudioGraph(ctx, noiseBuffer, destination);

    const canResumeSameTrack =
      options.resume &&
      !options.forceNewTrack &&
      this.mode === 'paused' &&
      this.activeStage === stageId &&
      this.currentTrack !== null;

    if (canResumeSameTrack && this.currentTrack && 'stageId' in this.currentTrack) {
      this.mode = 'battle';
      this.rampBus(this.victoryBus, 0, 0.08);
      this.rampBus(this.battleBus, 1, 0.035);
      this.nextBattleNoteTime = ctx.currentTime + 0.03;
      this.ensureSchedulerRunning();
      return this.currentTrack;
    }

    const avoidId = this.lastTrackByStage[stageId] ?? null;
    const track = pickRandomTrackForStage(stageId, avoidId);
    this.lastTrackByStage[stageId] = track.id;

    this.startLoop(ctx, track, stageId);
    return track;
  }

  private startLoop(ctx: AudioContext, track: StageTrack | typeof TITLE_TRACK, stageId: CharacterId | null) {
    this.mix = undefined;
    this.activeStage = stageId;
    this.currentTrack = track;
    this.arrangementVariant = Math.floor(Math.random() * 3);
    this.battleStep = 0;
    this.battleLoopCount = 0;
    this.victoryTrack = null;
    this.mode = stageId ? 'battle' : 'title';

    this.rampBus(this.victoryBus, 0, 0.16);
    this.rampBus(this.battleBus, 1, 0.04);
    this.nextBattleNoteTime = ctx.currentTime + 0.035;
    this.ensureSchedulerRunning();
  }

  public pauseBattleMusic(): void {
    if (this.mode !== 'battle') return;
    this.mode = 'paused';
    this.rampBus(this.battleBus, 0, 0.03);
    this.stopScheduler();
  }

  public stopBattleMusic(): void {
    if (this.mode === 'battle' || this.mode === 'paused') {
      this.mix = undefined;
      this.mode = 'idle';
      this.currentTrack = null;
      this.battleStep = 0;
      this.battleLoopCount = 0;
      this.rampBus(this.battleBus, 0, 0.045);
      this.stopScheduler();
    }
  }

  public transitionToVictoryMusic(
    ctx: AudioContext,
    noiseBuffer: AudioBuffer | null,
    destination: AudioNode,
    stageId: CharacterId,
    winner: VictoryOutcome
  ): void {
    this.ensureAudioGraph(ctx, noiseBuffer, destination);
    if (this.mode === 'victory') return;

    this.activeStage = stageId;
    this.mode = 'victory';

    // Smoothly fade out the stage battle loop and resolve with a warm cymbal swell
    this.rampBus(this.battleBus, 0, 0.22);
    if (this.duckGain && this.ctx) {
      this.duckGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.duckGain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.04);
    }

    const vTrack = VICTORY_TRACKS[winner];
    this.mix = undefined;
    this.victoryTrack = vTrack;
    this.victoryStep = 0;
    this.victoryLoopCount = 0;

    if (this.victoryBus) {
      this.rampBus(this.victoryBus, 1, 0.05);
    }

    // Play a clean transition crash/impact on victory bus right at transition
    if (!this.musicMuted && this.victoryBus) {
      this.triggerNoiseHit(ctx, this.victoryBus, ctx.currentTime + 0.015, 0.45, 4200, 'highpass', 0.18);
    }

    this.nextVictoryNoteTime = ctx.currentTime + 0.04;
    this.ensureSchedulerRunning();
  }

  public stopVictoryMusic(): void {
    if (this.mode !== 'victory') return;
    this.mix = undefined;
    this.mode = 'idle';
    this.victoryTrack = null;
    this.victoryStep = 0;
    this.victoryLoopCount = 0;
    this.rampBus(this.victoryBus, 0, 0.14);
    this.stopScheduler();
  }

  public stopAll(): void {
    this.mix = undefined;
    this.mode = 'idle';
    this.currentTrack = null;
    this.victoryTrack = null;
    this.battleStep = 0;
    this.victoryStep = 0;
    this.rampBus(this.battleBus, 0, 0.04);
    this.rampBus(this.victoryBus, 0, 0.08);
    this.stopScheduler();
  }

  public duck(factor = 0.48, durationSec = 0.7): void {
    if (!this.ctx || !this.duckGain || this.mode !== 'battle') return;
    const now = this.ctx.currentTime;
    this.duckGain.gain.cancelScheduledValues(now);
    this.duckGain.gain.setTargetAtTime(Math.max(0.15, Math.min(1, factor)), now, 0.02);
    if (this.duckTimeout !== null) {
      clearTimeout(this.duckTimeout);
    }
    this.duckTimeout = setTimeout(() => {
      if (this.ctx && this.duckGain) {
        this.duckGain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.12);
      }
      this.duckTimeout = null;
    }, Math.round(durationSec * 1000));
  }

  public syncClockOnUnlock(): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if ((this.mode === 'battle' || this.mode === 'title') && this.nextBattleNoteTime < this.ctx.currentTime - 0.12) {
      this.nextBattleNoteTime = this.ctx.currentTime + 0.025;
    }
    if (this.mode === 'victory' && this.nextVictoryNoteTime < this.ctx.currentTime - 0.12) {
      this.nextVictoryNoteTime = this.ctx.currentTime + 0.025;
    }
  }

  private rampBus(bus: GainNode | null, target: number, fadeSec: number): void {
    if (!bus || !this.ctx) return;
    const now = this.ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(target, now + fadeSec);
  }

  private ensureSchedulerRunning(): void {
    if (this.schedulerTimer !== null) return;
    this.schedulerTimer = setInterval(() => {
      this.tickScheduler();
    }, LOOKAHEAD_MS);
  }

  private stopScheduler(): void {
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private tickScheduler(): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    if ((this.mode === 'battle' || this.mode === 'title') && this.currentTrack && this.battleBus) {
      if (this.nextBattleNoteTime < now - 0.2) {
        this.nextBattleNoteTime = now + 0.02;
      }
      const stepDur = 60 / this.currentTrack.bpm / 4;
      while (this.nextBattleNoteTime < now + SCHEDULE_AHEAD_SEC) {
        const swingOffset =
          this.battleStep % 2 === 1 ? stepDur * this.currentTrack.swing : 0;
        if (!this.musicMuted) {
          this.scheduleBattleStep(
            this.ctx,
            this.battleBus,
            this.currentTrack,
            this.battleStep,
            this.battleLoopCount,
            this.nextBattleNoteTime + swingOffset,
            stepDur
          );
        }
        this.nextBattleNoteTime += stepDur;
        this.battleStep += 1;
        if (this.battleStep >= this.currentTrack.steps) {
          this.battleStep = 0;
          this.battleLoopCount += 1;
        }
      }
    } else if (this.mode === 'victory' && this.victoryTrack && this.victoryBus) {
      if (this.nextVictoryNoteTime < now - 0.2) {
        this.nextVictoryNoteTime = now + 0.02;
      }
      const stepDur = 60 / this.victoryTrack.bpm / 4;
      while (this.nextVictoryNoteTime < now + SCHEDULE_AHEAD_SEC) {
        if (!this.musicMuted) {
          this.scheduleVictoryStep(
            this.ctx,
            this.victoryBus,
            this.victoryTrack,
            this.victoryStep,
            this.victoryLoopCount,
            this.nextVictoryNoteTime,
            stepDur
          );
        }
        this.nextVictoryNoteTime += stepDur;
        this.victoryStep += 1;
        if (this.victoryStep >= 32) {
          this.victoryStep = 0;
          this.victoryLoopCount += 1;
        }
      }
    }
  }

  private scheduleBattleStep(
    ctx: AudioContext,
    bus: AudioNode,
    track: LoopTrack,
    step: number,
    loopCount: number,
    time: number,
    stepDur: number
  ): void {
    const mix = this.mix ??= createMusicMix(ctx, bus, track.drumKit, stepDur);
    // Bring the arpeggio forward on alternate passes.
    const lift = loopCount % 2 === 1;
    const accent = step % 4 === 0 ? 1 : step % 2 === 0 ? 0.9 : 0.8;
    // Short backspin before the title loop turns around.
    if (track === TITLE_TRACK && (step === 58 || step === 60) && this.noiseBuffer) {
      const scratch = ctx.createBufferSource();
      scratch.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 5;
      filter.frequency.setValueAtTime(680, time);
      filter.frequency.exponentialRampToValueAtTime(3900, time + 0.085);
      filter.frequency.exponentialRampToValueAtTime(450, time + 0.23);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, time);
      gain.gain.linearRampToValueAtTime(0, time + 0.25);
      scratch.connect(filter).connect(gain).connect(bus);
      scratch.start(time, 0, 0.25);
    }

    // 1. Bassline
    const bassMidi = track.bass[step % track.bass.length];
    if (bassMidi > 0) {
      this.triggerSynthVoice(ctx, bus, {
        freq: midiToFreq(bassMidi),
        time,
        duration: Math.min(track.bassTone.decay * 1.28, stepDur * 1.65),
        wave: track.bassTone.wave,
        gain: track.bassTone.gain * accent,
        cutoffStart: track.bassTone.cutoff * 1.45,
        cutoffEnd: track.bassTone.cutoff * 0.45,
        resonance: track.bassTone.resonance,
      });
    }

    // 2. Lead Melody + Optional Duet Harmony (Mariachi parallel 3rds!)
    const leadMidi = track.lead[step % track.lead.length];
    if (leadMidi > 0) {
      const liftOctave =
        this.arrangementVariant > 0 && loopCount % 2 === 1 && step >= 32 && step % 8 === 0
          ? 12
          : 0;
      this.triggerDualDetunedVoice(ctx, mix.lead, {
        freq: midiToFreq(leadMidi + liftOctave),
        time,
        duration: track.leadTone.decay * (track.lead[(step + 1) % track.lead.length] > 0 ? 0.96 : 1.55),
        wave: track.leadTone.wave,
        detuneCents: track.leadTone.detuneCents,
        cutoff: track.leadTone.cutoff,
        gain: track.leadTone.gain * accent,
        vibratoHz: track.leadTone.vibrato,
      });
    }

    if (track.leadHarmony) {
      const harmMidi = track.leadHarmony[step % track.leadHarmony.length];
      if (harmMidi > 0) {
        this.triggerDualDetunedVoice(ctx, mix.harmony, {
          freq: midiToFreq(harmMidi),
          time,
          duration: track.leadTone.decay,
          wave: track.leadTone.wave,
          detuneCents: Math.max(4, track.leadTone.detuneCents - 2),
          cutoff: track.leadTone.cutoff * 0.9,
          gain: track.leadTone.gain * 0.72,
          vibratoHz: track.leadTone.vibrato,
        });
      }
    }

    // 3. Arpeggiator layer
    const arpMidi = track.arp[step % track.arp.length];
    if (arpMidi > 0) {
      const arpLift = loopCount % 2 === 1 && this.arrangementVariant === 2 ? 12 : 0;
      this.triggerSynthVoice(ctx, mix.arp, {
        freq: midiToFreq(arpMidi + arpLift),
        time,
        duration: track.arpTone.decay,
        wave: track.arpTone.wave,
        gain: track.arpTone.gain * (lift ? 1 : 0.73),
        cutoffStart: track.arpTone.cutoff,
        cutoffEnd: track.arpTone.cutoff * 0.7,
        resonance: 1.2,
      });
    }

    // 4. Chord Pads / Stabs
    if (track.chords && track.padGain) {
      for (const ch of track.chords) {
        if (ch.step === step) {
          const dur = ch.durationSteps * stepDur;
          for (const [stringIndex, noteMidi] of ch.notes.entries()) {
            this.triggerSynthVoice(ctx, mix.pad, {
              freq: midiToFreq(noteMidi),
              time: time + (track.drumKit === 'mariachi' ? stringIndex * 0.006 : 0),
              duration: dur,
              wave: 'triangle',
              gain: track.padGain / Math.max(1, ch.notes.length * 0.55),
              cutoffStart: 1900,
              cutoffEnd: 1100,
              resonance: 0.7,
              attack: track.drumKit === 'synthwave' ? 0.05 : 0.009,
            });
          }
        }
      }
    }

    // 5. Drums + End-of-Bar Turnaround Fill (steps 60..63)
    const isTurnaround = step >= track.steps - 4;
    const kick = track.kickSteps[step % track.kickSteps.length];
    const snare =
      track.snareSteps[step % track.snareSteps.length] ||
      (isTurnaround && (step - (track.steps - 4) + this.arrangementVariant) % 2 === 1 ? 1 : 0);
    const hat = track.hatSteps[step % track.hatSteps.length];

    if (kick > 0) {
      this.triggerKick(ctx, bus, track.drumKit, time, kick * accent);
    }
    if (snare > 0) {
      this.triggerSnare(ctx, bus, track.drumKit, time, isTurnaround ? 0.85 : 1);
    }
    if (hat > 0) {
      this.triggerHat(ctx, mix.hat, track.drumKit, time, hat === 2, accent);
    }
  }

  private scheduleVictoryStep(
    ctx: AudioContext,
    bus: AudioNode,
    track: VictoryTrack,
    step: number,
    loopCount: number,
    time: number,
    stepDur: number
  ): void {
    const mix = this.mix ??= createMusicMix(ctx, bus, 'synthwave', stepDur);
    // First-pass fanfare stabs on loop 0
    if (loopCount === 0) {
      for (const hit of track.fanfare) {
        if (hit.step === step) {
          const dur = hit.durationSteps * stepDur;
          for (const m of hit.notes) {
            this.triggerDualDetunedVoice(ctx, mix.lead, {
              freq: midiToFreq(m),
              time,
              duration: dur,
              wave: 'sawtooth',
              detuneCents: 9,
              cutoff: 3200,
              gain: 0.14,
              vibratoHz: 4.5,
            });
          }
        }
      }
    }

    const bassMidi = track.bass[step % track.bass.length];
    if (bassMidi > 0) {
      this.triggerSynthVoice(ctx, bus, {
        freq: midiToFreq(bassMidi),
        time,
        duration: 0.17,
        wave: 'sawtooth',
        gain: 0.28,
        cutoffStart: 780,
        cutoffEnd: 320,
        resonance: 2.2,
      });
    }

    // Play victory loop lead from loop 1 onwards (or after fanfare resolves on loop 0)
    if (loopCount > 0 || step >= 16) {
      const leadMidi = track.lead[step % track.lead.length];
      if (leadMidi > 0) {
        this.triggerDualDetunedVoice(ctx, mix.lead, {
          freq: midiToFreq(leadMidi),
          time,
          duration: 0.19,
          wave: 'triangle',
          detuneCents: 6,
          cutoff: 3600,
          gain: 0.18,
          vibratoHz: 5.5,
        });
      }
    }

    const arpMidi = track.arp[step % track.arp.length];
    if (arpMidi > 0) {
        this.triggerSynthVoice(ctx, mix.arp, {
        freq: midiToFreq(arpMidi),
        time,
        duration: 0.11,
        wave: 'triangle',
        gain: 0.095,
        cutoffStart: 2800,
        cutoffEnd: 1800,
        resonance: 1,
      });
    }

    if (track.kickSteps[step % track.kickSteps.length]) {
      this.triggerKick(ctx, bus, 'synthwave', time, 0.9);
    }
    if (track.snareSteps[step % track.snareSteps.length]) {
      this.triggerSnare(ctx, bus, 'synthwave', time, 0.85);
    }
    const hat = track.hatSteps[step % track.hatSteps.length];
    if (hat > 0) {
      this.triggerHat(ctx, mix.hat, 'synthwave', time, hat === 2, step % 4 === 0 ? 1 : 0.8);
    }
  }

  private triggerSynthVoice(
    ctx: AudioContext,
    bus: AudioNode,
    opts: {
      freq: number;
      time: number;
      duration: number;
      wave: OscillatorType;
      gain: number;
      cutoffStart: number;
      cutoffEnd: number;
      resonance: number;
      attack?: number;
    }
  ): void {
    const osc = ctx.createOscillator();
    osc.type = opts.wave;
    osc.frequency.setValueAtTime(Math.max(25, opts.freq), opts.time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = opts.resonance;
    filter.frequency.setValueAtTime(Math.min(16000, opts.cutoffStart), opts.time);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(100, opts.cutoffEnd),
      opts.time + opts.duration
    );

    const env = ctx.createGain();
    const atk = opts.attack ?? 0.006;
    env.gain.setValueAtTime(0.0001, opts.time);
    env.gain.linearRampToValueAtTime(opts.gain, opts.time + atk);
    // A pad holds behind the line. Plucked notes lose energy faster, but
    // still have a body before the short final release.
    const hold = opts.attack ? 0.73 : 0.52;
    env.gain.exponentialRampToValueAtTime(opts.gain * (opts.attack ? 0.45 : 0.28), opts.time + opts.duration * hold);
    env.gain.exponentialRampToValueAtTime(0.0001, opts.time + opts.duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(bus);

    osc.start(opts.time);
    osc.stop(opts.time + opts.duration + 0.025);
  }

  private triggerDualDetunedVoice(
    ctx: AudioContext,
    bus: AudioNode,
    opts: {
      freq: number;
      time: number;
      duration: number;
      wave: OscillatorType;
      detuneCents: number;
      cutoff: number;
      gain: number;
      vibratoHz?: number;
    }
  ): void {
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = opts.wave;
    oscB.type = opts.wave;
    oscA.frequency.setValueAtTime(opts.freq, opts.time);
    oscB.frequency.setValueAtTime(opts.freq, opts.time);
    oscA.detune.setValueAtTime(-opts.detuneCents, opts.time);
    oscB.detune.setValueAtTime(opts.detuneCents, opts.time);

    let vibOsc: OscillatorNode | null = null;
    if (opts.vibratoHz && opts.vibratoHz > 0) {
      vibOsc = ctx.createOscillator();
      vibOsc.type = 'sine';
      vibOsc.frequency.value = opts.vibratoHz;
      const vibGain = ctx.createGain();
      // Express vibrato as a fraction of pitch and ease it in after the attack.
      vibGain.gain.setValueAtTime(0, opts.time);
      vibGain.gain.linearRampToValueAtTime(opts.freq * 0.006, opts.time + 0.095);
      vibOsc.connect(vibGain);
      vibGain.connect(oscA.frequency);
      vibGain.connect(oscB.frequency);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(opts.cutoff, opts.time);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(400, opts.cutoff * 0.55),
      opts.time + opts.duration
    );

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, opts.time);
    env.gain.linearRampToValueAtTime(opts.gain * 0.76, opts.time + 0.009);
    env.gain.exponentialRampToValueAtTime(opts.gain * 0.31, opts.time + opts.duration * 0.66);
    env.gain.exponentialRampToValueAtTime(0.0001, opts.time + opts.duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(env);
    env.connect(bus);

    oscA.start(opts.time);
    oscB.start(opts.time);
    vibOsc?.start(opts.time);
    oscA.stop(opts.time + opts.duration + 0.025);
    oscB.stop(opts.time + opts.duration + 0.025);
    vibOsc?.stop(opts.time + opts.duration + 0.025);
  }

  private triggerKick(
    ctx: AudioContext,
    bus: AudioNode,
    kit: DrumKitStyle,
    time: number,
    velocity: number
  ): void {
    const startFreq =
      kit === 'industrial' ? 155 : kit === 'taiko' ? 120 : kit === 'mariachi' ? 112 : 138;
    const endFreq =
      kit === 'boombap' ? 42 : kit === 'taiko' ? 52 : kit === 'mariachi' ? 48 : 38;
    const dur = kit === 'industrial' ? 0.15 : kit === 'mariachi' ? 0.16 : 0.21;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq * 1.28, time + 0.043);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.47 * velocity, time + 0.003);
    env.gain.exponentialRampToValueAtTime(0.18 * velocity, time + dur * 0.53);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(env);
    env.connect(bus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private triggerSnare(
    ctx: AudioContext,
    bus: AudioNode,
    kit: DrumKitStyle,
    time: number,
    velocity: number
  ): void {
    const freq =
      kit === 'boombap' ? 1550 : kit === 'taiko' ? 1150 : kit === 'mariachi' ? 2450 : 2100;
    const dur = kit === 'industrial' ? 0.24 : kit === 'mariachi' ? 0.115 : 0.18;
    this.triggerNoiseHit(ctx, bus, time, dur, freq, 'bandpass', 0.34 * velocity);
    if (kit !== 'mariachi') {
      this.triggerNoiseHit(ctx, bus, time + 0.013, dur, 4100, 'highpass', 0.12 * velocity);
    }

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(
      kit === 'taiko' ? 240 : kit === 'mariachi' ? 320 : 195,
      time
    );
    body.frequency.exponentialRampToValueAtTime(kit === 'mariachi' ? 165 : 105, time + 0.055);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22 * velocity, time);
    g.gain.exponentialRampToValueAtTime(0.07 * velocity, time + 0.038);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
    body.connect(g);
    g.connect(bus);
    body.start(time);
    body.stop(time + 0.12);
  }

  private triggerHat(
    ctx: AudioContext,
    bus: AudioNode,
    kit: DrumKitStyle,
    time: number,
    open: boolean,
    accent: number
  ): void {
    // Mariachi/cumbia kit uses a crisp güiro/shaker bandpass texture
    if (kit === 'mariachi') {
      const freq = open ? 4800 : 5800;
      const dur = open ? 0.19 : 0.09;
      const gain = (open ? 0.16 : 0.095) * accent;
      this.triggerNoiseHit(ctx, bus, time, dur, freq, 'bandpass', gain);
      return;
    }
    const cutoff = kit === 'industrial' ? 6200 : 7600;
    const dur = open ? 0.23 : 0.067;
    const gain = (open ? 0.11 : 0.072) * accent;
    this.triggerNoiseHit(ctx, bus, time, dur, cutoff, 'highpass', gain);
  }

  private triggerNoiseHit(
    ctx: AudioContext,
    bus: AudioNode,
    time: number,
    duration: number,
    filterFreq: number,
    filterType: BiquadFilterType,
    gainPeak: number
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(100, Math.min(18000, filterFreq)), time);

    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, gainPeak), time);
    g.gain.exponentialRampToValueAtTime(gainPeak * 0.25, time + duration * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(bus);
    // Vary attack texture without consuming gameplay RNG.
    const offset = (time * 0.37) % Math.max(0.001, this.noiseBuffer.duration - duration);
    src.start(time, offset);
    src.stop(time + duration + 0.02);
  }
}
