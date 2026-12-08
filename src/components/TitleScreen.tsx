import { useCallback, useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { CHARACTER_ORDER, CHARACTERS } from '../game/characters';
import { soundEngine } from '../game/audio/soundEngine';
import { Difficulty } from '../game/types';
import { ControlsReference } from './ControlsReference';
import { FighterPortrait } from './FighterPortrait';
import { VolumeControls } from './VolumeControls';

interface TitleScreenProps {
  difficulty: Difficulty;
  onChangeDifficulty: (d: Difficulty) => void;
  onStart: () => void;
  onStartDemo: () => void;
  onOpenRigInspector?: () => void;
}

const DIFFICULTIES: Array<{ id: Difficulty; label: string }> = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Normal' },
  { id: 'hard', label: 'Hard' },
];

export function TitleScreen({
  difficulty,
  onChangeDifficulty,
  onStart,
  onStartDemo,
  onOpenRigInspector,
}: TitleScreenProps) {
  const [showGuide, setShowGuide] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  useEffect(() => {
    return soundEngine.subscribe(() => {
      setMuted(soundEngine.isMuted());
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    soundEngine.unlock();
    const nextMuted = soundEngine.toggleMuted();
    if (!nextMuted) {
      soundEngine.playMenuMove();
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter') {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playMenuConfirm();
        onStart();
      } else if (e.code === 'Escape' && showGuide) {
        e.preventDefault();
        soundEngine.playMenuBack();
        setShowGuide(false);
      } else if (
        e.code === 'KeyM' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleMute, onStart, showGuide]);

  return (
    <div className="min-h-screen w-full bg-[#0B0D12] text-slate-100 flex flex-col justify-between px-6 py-8 md:px-12">
      <div className="max-w-6xl w-full mx-auto flex items-center justify-end gap-2 pb-4">
        {import.meta.env.DEV && onOpenRigInspector && (
          <button
            type="button"
            onClick={onOpenRigInspector}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border bg-[#141821] hover:bg-[#1C2230] border-sky-500/40 text-sky-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Rig & Likeness
          </button>
        )}
        <button
          type="button"
          onClick={handleToggleMute}
          aria-pressed={muted}
          aria-label={muted ? 'Unmute synthesized arcade audio' : 'Mute synthesized arcade audio'}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
            muted
              ? 'bg-rose-950/40 hover:bg-rose-950/60 border-rose-500/50 text-rose-200'
              : 'bg-[#141821] hover:bg-[#1C2230] border-slate-700 text-slate-200'
          }`}
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-rose-400" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4 text-amber-400" aria-hidden="true" />
          )}
          <span>{muted ? 'Audio Muted (M)' : 'Audio On (M)'}</span>
        </button>
      </div>

      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col justify-center gap-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Hero Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-widest uppercase text-amber-400">
                1P Versus CPU · Best of 3 Rounds · 60 Hz Arcade Engine
              </p>
              <h1 className="font-display italic font-extrabold text-6xl sm:text-7xl tracking-tight text-white leading-[0.95] [text-wrap:balance]">
                GHETTOBRAWLER II
              </h1>
              <p className="text-slate-300 text-base max-w-lg leading-relaxed pt-1">
                Four neighborhood rivals, four distinct fighting styles, and frame-by-frame arcade combat across city streets and rooftops.
              </p>
            </div>

            {/* Difficulty Segmented Control */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-slate-400 block">CPU Difficulty</span>
              <div className="inline-flex p-1 bg-[#141821] border border-slate-800 rounded-lg gap-1">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playMenuMove();
                      onChangeDifficulty(d.id);
                    }}
                    className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      difficulty === d.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary CTA */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playMenuConfirm();
                  onStart();
                }}
                className="px-7 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-2xl tracking-wide rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Select Fighter (Enter)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playMenuConfirm();
                  onStartDemo();
                }}
                className="px-5 py-3.5 bg-[#19202D] hover:bg-[#232D3F] border border-sky-500/40 text-sky-200 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Demo Mode (CPU vs CPU)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playMenuMove();
                  setShowGuide((v) => !v);
                }}
                className="px-5 py-3.5 bg-[#141821] hover:bg-[#1C2230] border border-slate-700 text-slate-200 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showGuide ? 'Hide Controls' : 'Controls & Audio'}
              </button>
            </div>
          </div>

          {/* Right Roster Lineup */}
          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-4">
            {CHARACTER_ORDER.map((id) => {
              const c = CHARACTERS[id];
              return (
                <div
                  key={id}
                  className="bg-[#141821] border border-slate-800/90 rounded-xl p-3 flex flex-col items-center justify-between gap-2 relative overflow-hidden"
                  style={{
                    backgroundImage: `radial-gradient(circle at 50% 38%, ${c.accentColor}1C 0%, transparent 68%)`,
                  }}
                >
                  <div className="w-full h-44 flex items-end justify-center overflow-hidden">
                    <FighterPortrait
                      charId={id}
                      className="max-h-full w-auto object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.6)]"
                    />
                  </div>
                  <div className="text-center w-full border-t border-slate-800 pt-2">
                    <div className="font-display font-bold text-lg text-white leading-tight">
                      {c.name}
                    </div>
                    <div className="text-xs text-slate-400 truncate">{c.archetype}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Collapsible Controls + Volume Panel */}
        {showGuide && (
          <div className="bg-[#141821] border border-slate-800 rounded-xl p-6 space-y-6">
            <ControlsReference />
            <div className="border-t border-slate-800 pt-5">
              <VolumeControls />
            </div>
          </div>
        )}
      </div>

      {/* Quiet Bottom Keyboard Summary */}
      <div className="max-w-6xl w-full mx-auto pt-6 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
        <span>Move: A / D · Jump: W · Crouch: S · Punches: J / K / L · Kicks: U / I / O</span>
        <span>Press Enter to advance · Esc to pause during match</span>
      </div>
    </div>
  );
}
