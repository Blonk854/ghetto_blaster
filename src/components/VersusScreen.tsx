import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CHARACTERS } from '../game/characters';
import { soundEngine } from '../game/audio/soundEngine';
import { CharacterId, Difficulty } from '../game/types';
import { arenaInfo, isBonusArena, type ArenaId } from '../game/venues';
import { FighterPortrait } from './FighterPortrait';

interface VersusScreenProps {
  playerChar: CharacterId;
  cpuChar: CharacterId;
  arena: ArenaId;
  difficulty: Difficulty;
  onStartMatch: () => void;
  onBack: () => void;
}

export function VersusScreen({
  playerChar,
  cpuChar,
  arena,
  difficulty,
  onStartMatch,
  onBack,
}: VersusScreenProps) {
  const p1 = CHARACTERS[playerChar];
  const p2 = CHARACTERS[cpuChar];
  const venue = arenaInfo(arena);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || (e.code === 'Enter' && e.target instanceof HTMLButtonElement)) return;
      if (e.code === 'Enter') {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playMenuConfirm();
        onStartMatch();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        soundEngine.playMenuBack();
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack, onStartMatch]);

  return (
    <div className="versus-screen min-h-screen w-full bg-[#0B0D12] text-slate-100 flex flex-col justify-between px-6 py-8 md:px-12">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            soundEngine.playMenuBack();
            onBack();
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-300 hover:text-white bg-[#141821] border border-slate-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Change Stage
        </button>

        <div className="text-right text-xs text-slate-400">
          {isBonusArena(arena) ? 'Bonus Arena' : 'Stage'} ·{' '}
          <span className="text-slate-100 font-semibold">{venue.arenaName}</span> · {venue.arenaSubtitle}
        </div>
      </div>

      {/* Main VS Faceoff */}
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-11 gap-6 items-center my-6">
        {/* P1 Card */}
        <div
          className="md:col-span-5 bg-[#141821] border border-slate-800 rounded-2xl p-6 flex flex-col items-center text-center gap-4"
          style={{
            backgroundImage: `radial-gradient(circle at 50% 45%, ${p1.accentColor}22 0%, transparent 68%)`,
          }}
        >
          <div className="text-xs font-semibold tracking-wider text-amber-400">
            PLAYER 1
          </div>
          <div className="h-64 flex items-end justify-center">
            <FighterPortrait
              charId={playerChar}
              className="max-h-full w-auto object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.65)]"
            />
          </div>
          <div className="space-y-1">
            <h2 className="font-display font-extrabold text-4xl text-white">{p1.name}</h2>
            <p className="text-sm text-slate-400">{p1.archetype}</p>
          </div>
        </div>

        {/* VS Centerpiece */}
        <div className="md:col-span-1 flex flex-col items-center justify-center py-2">
          <span className="font-display italic font-extrabold text-6xl text-amber-400 tracking-tight">
            VS
          </span>
        </div>

        {/* CPU Card */}
        <div
          className="md:col-span-5 bg-[#141821] border border-slate-800 rounded-2xl p-6 flex flex-col items-center text-center gap-4"
          style={{
            backgroundImage: `radial-gradient(circle at 50% 45%, ${p2.accentColor}22 0%, transparent 68%)`,
          }}
        >
          <div className="text-xs font-semibold tracking-wider text-sky-400">
            CPU · {difficulty === 'medium' ? 'NORMAL' : difficulty.toUpperCase()}
          </div>
          <div className="h-64 flex items-end justify-center">
            <FighterPortrait
              charId={cpuChar}
              flipped
              className="max-h-full w-auto object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.65)]"
            />
          </div>
          <div className="space-y-1">
            <h2 className="font-display font-extrabold text-4xl text-white">{p2.name}</h2>
            <p className="text-sm text-slate-400">{p2.archetype}</p>
          </div>
        </div>
      </div>

      {/* Start Match Action */}
      <div className="max-w-5xl w-full mx-auto flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            soundEngine.playMenuConfirm();
            onStartMatch();
          }}
          className="px-10 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-2xl tracking-wide rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Start Match (Enter)
        </button>
        <p className="text-xs text-slate-400">
          Best of 3 rounds · 99 seconds per round · Press Esc at any time to pause
        </p>
      </div>
    </div>
  );
}
