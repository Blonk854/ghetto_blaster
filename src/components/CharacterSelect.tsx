import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CHARACTER_ORDER, CHARACTERS } from '../game/characters';
import { soundEngine } from '../game/audio/soundEngine';
import { CharacterId, Difficulty } from '../game/types';
import {
  arenaInfo, arenaPreview, resolveArena, venueChoices, venueReady, type VenueAvailability, type VenueChoice,
} from '../game/venues';
import { ControlsReference } from './ControlsReference';
import { FighterPortrait } from './FighterPortrait';

interface CharacterSelectProps {
  playerChar: CharacterId;
  cpuChar: CharacterId;
  venue: VenueChoice;
  availability: VenueAvailability;
  onSelectVenue: (venue: VenueChoice) => void;
  difficulty: Difficulty;
  onSelectPlayer: (id: CharacterId) => void;
  onSelectCpu: (id: CharacterId) => void;
  onConfirm: () => void;
  onBack: () => void;
}

export function CharacterSelect({
  playerChar,
  cpuChar,
  venue,
  availability,
  onSelectVenue,
  difficulty,
  onSelectPlayer,
  onSelectCpu,
  onConfirm,
  onBack,
}: CharacterSelectProps) {
  const selected = CHARACTERS[playerChar];
  const activeVenue = venue === 'player' && playerChar === cpuChar ? 'home' : venue;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Let the native radio group handle arrow keys when it has focus.
      if (e.target instanceof HTMLInputElement && e.code.startsWith('Arrow')) return;
      if (e.code === 'Enter') {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playMenuConfirm();
        onConfirm();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        soundEngine.playMenuBack();
        onBack();
      } else if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey) {
        const options = venueChoices(playerChar, cpuChar).filter(id => venueReady(id, availability));
        soundEngine.unlock();
        soundEngine.playMenuMove();
        onSelectVenue(options[(options.indexOf(activeVenue) + 1) % options.length]);
      } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        e.preventDefault();
        const idx = CHARACTER_ORDER.indexOf(playerChar);
        const next = CHARACTER_ORDER[(idx + CHARACTER_ORDER.length - 1) % CHARACTER_ORDER.length];
        soundEngine.unlock();
        soundEngine.playMenuMove();
        onSelectPlayer(next);
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        e.preventDefault();
        const idx = CHARACTER_ORDER.indexOf(playerChar);
        const next = CHARACTER_ORDER[(idx + 1) % CHARACTER_ORDER.length];
        soundEngine.unlock();
        soundEngine.playMenuMove();
        onSelectPlayer(next);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack, onConfirm, onSelectPlayer, onSelectVenue, playerChar, cpuChar, availability, activeVenue]);

  return (
    <div className="min-h-screen w-full bg-[#0B0D12] text-slate-100 px-6 py-6 md:px-10">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuBack();
                onBack();
              }}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-300 hover:text-white bg-[#141821] border border-slate-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back
            </button>
            <div>
              <h2 className="font-display font-extrabold text-3xl tracking-wide text-white leading-none">
                SELECT YOUR FIGHTER
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Difficulty: {difficulty === 'medium' ? 'Normal' : difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} · Use A / D or click a fighter
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playMenuConfirm();
              onConfirm();
            }}
            className="px-7 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xl tracking-wide rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Confirm Matchup (Enter)
          </button>
        </div>

        {/* All Four Fighter Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {CHARACTER_ORDER.map((id) => {
            const c = CHARACTERS[id];
            const isP1 = playerChar === id;
            const isCpu = cpuChar === id;
            return (
              <div
                key={id}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playMenuMove();
                  onSelectPlayer(id);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    soundEngine.unlock();
                    soundEngine.playMenuMove();
                    onSelectPlayer(id);
                  }
                }}
                className={`rounded-xl p-4 flex flex-col gap-3 transition-colors cursor-pointer border ${
                  isP1
                    ? 'bg-[#192030]'
                    : 'bg-[#141821] border-slate-800 hover:border-slate-600'
                }`}
                style={{
                  borderColor: isP1 ? c.accentColor : undefined,
                  backgroundImage: isP1
                    ? `radial-gradient(circle at 50% 42%, ${c.accentColor}28 0%, transparent 72%)`
                    : `radial-gradient(circle at 50% 44%, ${c.accentColor}14 0%, transparent 70%)`,
                }}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span style={{ color: isP1 ? c.accentColor : '#94A3B8' }}>
                    {isP1 ? 'P1 SELECTED' : c.title}
                  </span>
                  {isCpu && <span className="text-sky-400">CPU</span>}
                </div>

                <div className="h-44 flex items-end justify-center overflow-hidden">
                  <FighterPortrait
                    charId={id}
                    className="max-h-full w-auto object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.6)]"
                  />
                </div>

                <div className="border-t border-slate-800 pt-2.5 space-y-1">
                  <div className="font-display font-bold text-2xl text-white leading-none">
                    {c.name}
                  </div>
                  <div className="text-xs font-medium text-amber-300/90">{c.archetype}</div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundEngine.unlock();
                    soundEngine.playMenuMove();
                    onSelectCpu(id);
                  }}
                  className={`w-full py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                    isCpu
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-[#0E1219] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {isCpu ? 'CPU Opponent Active' : 'Set as CPU Opponent'}
                </button>
              </div>
            );
          })}
        </div>

        <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <legend className="mb-2 font-display text-lg font-bold tracking-wide">
            SELECT ARENA <span className="ml-2 font-sans text-xs font-normal text-slate-400">R to switch</span>
          </legend>
          {venueChoices(playerChar, cpuChar).map(choice => {
            const id = resolveArena(choice, playerChar, cpuChar);
            const info = arenaInfo(id);
            const ready = venueReady(choice, availability);
            const disabled = !ready;
            return (
              <label
                key={choice}
                className={`relative isolate flex items-center gap-3 overflow-hidden rounded-xl border px-4 py-3 focus-within:ring-2 focus-within:ring-sky-400 ${
                  choice === 'detroit' && playerChar !== cpuChar ? 'md:col-span-2' : ''
                } ${
                  activeVenue === choice ? 'border-amber-400 bg-[#192030]' : 'border-slate-700 bg-[#141821]'
                } ${disabled ? 'opacity-60' : 'cursor-pointer hover:border-amber-300'}`}
              >
                <img
                  src={arenaPreview(id)}
                  alt=""
                  className="absolute right-0 inset-y-0 -z-10 h-full w-1/2 object-cover [mask-image:linear-gradient(to_right,transparent,black_65%)]"
                />
                <input
                  type="radio"
                  name="arena"
                  checked={activeVenue === choice}
                  disabled={disabled}
                  className="accent-amber-400"
                  onChange={() => {
                    soundEngine.unlock();
                    soundEngine.playMenuMove();
                    onSelectVenue(choice);
                  }}
                />
                <span className="drop-shadow-md">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-amber-300">
                    {choice === 'home' ? 'CPU home arena' : choice === 'player' ? 'Your home arena' : 'Bonus arena'}
                  </span>
                  <span className="block font-display text-xl font-bold">{info.arenaName}</span>
                  <span className="block text-xs text-slate-300">
                    {disabled ? (ready === null ? 'Loading…' : 'Arena unavailable') : info.arenaSubtitle}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>

        {/* Selected Character Profile + Controls */}
        <div className="bg-[#141821] border border-slate-800 rounded-xl p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-baseline gap-3">
                <h3 className="font-display font-extrabold text-3xl text-white">
                  {selected.name}
                </h3>
                <span className="text-sm text-amber-400 font-medium">
                  {selected.archetype}
                </span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">{selected.description}</p>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-x-6 gap-y-3">
              {(
                [
                  ['Power', selected.stats.power],
                  ['Speed', selected.stats.speed],
                  ['Range', selected.stats.range],
                  ['Mobility', selected.stats.mobility],
                ] as const
              ).map(([label, val]) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">{label}</span>
                    <span className="font-mono-nums text-slate-200">{val}</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-150"
                      style={{ width: `${val}%`, backgroundColor: selected.accentColor }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-800 pt-5">
            <ControlsReference characterId={playerChar} />
          </div>
        </div>
      </div>
    </div>
  );
}
