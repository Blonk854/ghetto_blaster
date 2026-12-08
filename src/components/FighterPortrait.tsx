import { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { CHARACTERS } from '../game/characters';
import { CharacterId } from '../game/types';

interface FighterPortraitProps {
  charId: CharacterId;
  className?: string;
  flipped?: boolean;
}

export function FighterPortrait({ charId, className = '', flipped = false }: FighterPortraitProps) {
  const c = CHARACTERS[charId];
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [c.portraitUrl]);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={c.name}
        className={`flex flex-col items-center justify-center gap-1.5 rounded-lg bg-[#0E131D] border border-slate-800/80 px-4 py-3 text-center ${className}`}
        style={{
          backgroundImage: `radial-gradient(circle at 50% 42%, ${c.accentColor}26 0%, transparent 72%)`,
        }}
      >
        <Shield className="w-6 h-6" style={{ color: c.accentColor }} aria-hidden="true" />
        <span className="font-display font-bold text-sm text-slate-200 tracking-wide">
          {c.name}
        </span>
      </div>
    );
  }

  return (
    <img
      src={c.portraitUrl}
      alt={c.name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${flipped ? '-scale-x-100 ' : ''}${className}`}
    />
  );
}
