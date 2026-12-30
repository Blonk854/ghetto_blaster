import { useEffect, useState } from 'react';
import { Volume2, VolumeX, Music } from 'lucide-react';
import { soundEngine } from '../game/audio/soundEngine';

interface VolumeControlsProps {
  compact?: boolean;
}

export function VolumeControls({ compact = false }: VolumeControlsProps) {
  const [musicVol, setMusicVol] = useState(() => Math.round(soundEngine.getMusicVolume() * 100));
  const [sfxVol, setSfxVol] = useState(() => Math.round(soundEngine.getSfxVolume() * 100));
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  useEffect(() => {
    return soundEngine.subscribe(() => {
      setMusicVol(Math.round(soundEngine.getMusicVolume() * 100));
      setSfxVol(Math.round(soundEngine.getSfxVolume() * 100));
      setMuted(soundEngine.isMuted());
    });
  }, []);

  const handleMusicChange = (val: number) => {
    soundEngine.unlock();
    setMusicVol(val);
    soundEngine.setMusicVolume(val / 100);
  };

  const handleSfxChange = (val: number) => {
    soundEngine.unlock();
    setSfxVol(val);
    soundEngine.setSfxVolume(val / 100);
    soundEngine.playMenuMove('volume');
  };

  const handleToggleMute = () => {
    soundEngine.unlock();
    const nextMuted = soundEngine.toggleMuted();
    if (!nextMuted) {
      soundEngine.playMenuAction('unmute');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Synthesized Arcade Audio
        </span>
        <button
          type="button"
          onClick={handleToggleMute}
          aria-pressed={muted}
          aria-label={muted ? 'Unmute all arcade audio' : 'Mute all arcade audio'}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            muted
              ? 'bg-rose-950/40 hover:bg-rose-950/60 border-rose-500/50 text-rose-200'
              : 'bg-[#19202D] hover:bg-[#232D3F] border-slate-700 text-slate-200'
          }`}
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          )}
          <span>{muted ? 'Muted' : 'Audio On'}</span>
        </button>
      </div>

      <div
        className={`${compact ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : 'grid grid-cols-1 sm:grid-cols-2 gap-5'} ${
          muted ? 'opacity-60' : ''
        }`}
      >
        <label className="flex flex-col gap-1.5 text-sm text-slate-200">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium">
              <Music className="w-4 h-4 text-amber-400" aria-hidden="true" />
              Music Volume
            </span>
            <span className="font-mono-nums text-xs text-slate-400">
              {muted ? 'Muted' : `${musicVol}%`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={musicVol}
            onChange={(e) => handleMusicChange(Number(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
            aria-label="Music Volume"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm text-slate-200">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium">
              <Volume2 className="w-4 h-4 text-amber-400" aria-hidden="true" />
              Effects Volume
            </span>
            <span className="font-mono-nums text-xs text-slate-400">
              {muted ? 'Muted' : `${sfxVol}%`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={sfxVol}
            onChange={(e) => handleSfxChange(Number(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
            aria-label="Effects Volume"
          />
        </label>
      </div>
    </div>
  );
}

