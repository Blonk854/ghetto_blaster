import { CHARACTERS } from '../game/characters';
import { CharacterId } from '../game/types';

interface ControlsReferenceProps {
  characterId?: CharacterId;
}

export function ControlsReference({ characterId }: ControlsReferenceProps) {
  const char = characterId ? CHARACTERS[characterId] : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
      <div className="space-y-3">
        <h3 className="font-display text-lg font-bold tracking-wide text-amber-400">
          Movement & Basic Actions
        </h3>
        <div className="divide-y divide-slate-800/80 border border-slate-800 bg-[#11151E] rounded-lg">
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-slate-300">Move Left / Right</span>
            <span className="font-mono-nums text-xs font-semibold text-slate-100">A / D</span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-slate-300">Jump / Crouch</span>
            <span className="font-mono-nums text-xs font-semibold text-slate-100">W / S</span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-slate-300">Guard (Stand / Low)</span>
            <span className="font-mono-nums text-xs font-semibold text-slate-100">Hold Back / Down-Back</span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-slate-300">Punches (Light / Med / Heavy)</span>
            <span className="font-mono-nums text-xs font-semibold text-amber-300">J / K / L</span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-slate-300">Kicks (Light / Med / Heavy)</span>
            <span className="font-mono-nums text-xs font-semibold text-sky-300">U / I / O</span>
          </div>
          {characterId === 'damian' && (
            <>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Forward Light Punch</span>
                <span className="font-mono-nums text-xs text-amber-300">Toward + J</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Forward Light Kick</span>
                <span className="font-mono-nums text-xs text-amber-300">Toward + U</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Forward Heavy Kick (Overhead)</span>
                <span className="font-mono-nums text-xs text-amber-300">Toward + O</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Forward Jumping Heavy Punch</span>
                <span className="font-mono-nums text-xs text-amber-300">L during forward jump</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Siberian Splash</span>
                <span className="font-mono-nums text-xs text-amber-300">S + L in air</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Jump Headbutt</span>
                <span className="font-mono-nums text-xs text-amber-300">S + K in air</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Knee Drop</span>
                <span className="font-mono-nums text-xs text-amber-300">S + O while descending</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Bite Grab</span>
                <span className="font-mono-nums text-xs text-amber-300">Toward + L up close</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Suplex</span>
                <span className="font-mono-nums text-xs text-amber-300">Away + L up close</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Grounder</span>
                <span className="font-mono-nums text-xs text-amber-300">Toward + I up close</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Face Grab</span>
                <span className="font-mono-nums text-xs text-amber-300">Toward + K up close</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Chest Grab</span>
                <span className="font-mono-nums text-xs text-amber-300">Away + K up close</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-300">Aerial Shoulder Toss</span>
                <span className="font-mono-nums text-xs text-amber-300">Toward + K in air near a jumper</span>
              </div>
            </>
          )}
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-slate-300">Confirm / Pause</span>
            <span className="font-mono-nums text-xs font-semibold text-slate-100">Enter / Esc</span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-display text-lg font-bold tracking-wide text-amber-400">
          {char ? `${char.name} Special Moves` : 'Special Moves & Mechanics'}
        </h3>
        {char ? (
          <div className="space-y-3">
            {char.specialGuides.map((sp) => (
              <div
                key={sp.name}
                className="border border-slate-800 bg-[#11151E] rounded-lg p-3.5 space-y-1"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <span className="font-semibold text-slate-100">{sp.name}</span>
                  <span className="font-mono-nums text-xs text-amber-300">
                    {sp.input}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{sp.summary}</p>
              </div>
            ))}
            {char.canWallJump && (
              <div className="border border-sky-900/60 bg-[#0E182A] rounded-lg p-3 text-xs text-sky-200">
                Wall Jump Trait: Jump near either arena edge and press <span className="font-mono-nums font-bold">W</span> again in mid-air to kick across the stage.
              </div>
            )}
          </div>
        ) : (
          <div className="border border-slate-800 bg-[#11151E] rounded-lg p-4 space-y-2.5 text-slate-300 text-xs leading-relaxed">
            <p>
              <strong className="text-slate-100">Motion Fighters (Soy, Damian, Lorena):</strong> Roll quarter-circle motions (<span className="font-mono-nums text-amber-300">S → S+D → D + Punch</span> or <span className="font-mono-nums text-sky-300">S → S+A → A + Kick</span>) to cancel normals into specials.
            </p>
            <p>
              <strong className="text-slate-100">Charge Fighter (Dylan):</strong> Hold Back or Down for half a second, then snap Forward + Punch or Up + Kick.
            </p>
            <p>
              <strong className="text-slate-100">Crouch & Air Attacks:</strong> Hold <span className="font-mono-nums">S</span> or jump with <span className="font-mono-nums">W</span> and press Punch or Kick for low sweeps and overhead jump-ins.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
