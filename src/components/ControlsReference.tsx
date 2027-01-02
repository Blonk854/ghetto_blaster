import { CHARACTERS } from '../game/characters';
import { COUNTERS } from '../game/engine/counters';
import { PERFECT_BLOCK } from '../game/engine/guard';
import { COMBO_RULES, GRAB_ESCAPE_ADVANTAGE, RISE, TECH_FRAMES } from '../game/engine/constants';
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
            <span className="text-slate-300">Throw Tech / Grab Escape</span>
            <span className="font-mono-nums text-xs font-semibold text-sky-300">A or D + K or L</span>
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
        <div className="space-y-2 rounded-lg border border-slate-800 bg-[#11151E] p-3 text-xs leading-relaxed text-slate-300">
          <h4 className="font-bold text-amber-300">Combos &amp; cancels</h4>
          <p>At close range, try <strong className="text-sky-300">J → K → S + L → K → L</strong>. Tap each
            follow-up as the previous blow lands. Release S after the launcher.</p>
          <p>Cancel eligible attacks into stronger normals or specials within {COMBO_RULES.hitCancel} frames of a hit.
            Ordinary blocks allow only specials for {COMBO_RULES.blockCancel} frames. Perfect blocks stop cancels.</p>
          <p>Down + heavy punch launches during a combo or against a jumper. Land up to {COMBO_RULES.juggleHits} air
            hits. A heavy or special ends the juggle.</p>
          <p>The percentage shows damage scaling. Each new move drops {COMBO_RULES.scaleStep} percentage points
            to a minimum of {COMBO_RULES.minimumScale}%. A multi-hit move keeps one rate.</p>
        </div>
        <div className="space-y-2 rounded-lg border border-slate-800 bg-[#11151E] p-3 text-xs leading-relaxed text-slate-300">
          <h4 className="font-bold text-amber-300">Knockdown recovery</h4>
          <p>After a strike, tap from {RISE.early} frames before ground impact through {RISE.late} frames after it.
            Leave the buttons alone for a normal rise. Throws have fixed timing.</p>
          <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <strong className="text-teal-300">J</strong><span>Quick rise · Get up {RISE.quickFrames} frames sooner.</span>
            <strong className="text-sky-300">Back + J</strong><span>Back rise · Retreat as you get up.</span>
            <strong className="text-purple-300">U</strong><span>Delayed rise · Stay down {RISE.delayFrames} extra frames.</span>
          </div>
          <p>Hold guard as you rise or buffer a special to perform a reversal on the first free frame.</p>
        </div>
        <div className="space-y-2 rounded-lg border border-slate-800 bg-[#11151E] p-3 text-xs leading-relaxed text-slate-300">
          <p>
            <strong className="text-teal-300">Perfect Block</strong> · Press Back or Down-Back on impact or up to{' '}
            {PERFECT_BLOCK.window - 1} frames earlier. Take no chip damage and recover{' '}
            {PERFECT_BLOCK.stunReduction} frames sooner. Release and time each hit separately.
          </p>
          <p>Hold Back for overheads and Down-Back for lows. Switch height while blocking. Throws beat either guard.
            An early press locks out another perfect block attempt for {PERFECT_BLOCK.retry} frames.</p>
          <p>
            <strong className="text-sky-300">Throw Tech</strong> · Hold Left or Right and tap K or L on the catch or
            within {TECH_FRAMES} frames afterward to avoid all damage. Two ordinary ground throws also break each other.
            Air throws and special grabs cannot be teched.
          </p>
          <p>
            <strong className="text-orange-300">Grab Escape</strong> · Use the same input before Damian’s last bite,
            face shove or chest takedown. You still take damage and recover {GRAB_ESCAPE_ADVANTAGE} frames before Damian.
          </p>
          <p>
            <strong className="text-amber-300">{COUNTERS.counter.label}</strong> · Interrupt an attack before it becomes
            active for +{COUNTERS.counter.damagePercent}% damage and {COUNTERS.counter.hitstun} extra frames of hitstun.
          </p>
          <p>
            <strong className="text-orange-300">{COUNTERS.punish.label}</strong> · Hit an opponent recovering from an
            attack for +{COUNTERS.punish.damagePercent}% damage and {COUNTERS.punish.hitstun} extra frames of hitstun.
          </p>
          <p>Land a clean strike or projectile to earn a bonus. Throws and absorbed hits don’t count. Knockdowns gain damage only.</p>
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
