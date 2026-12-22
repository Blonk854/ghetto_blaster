import { useEffect, useMemo, useRef, useState } from 'react';
import { CHARACTERS, pickVictoryTaunt } from '../game/characters';
import { soundEngine } from '../game/audio/soundEngine';
import { MatchResultSummary, SessionStreak } from '../game/types';
import { FighterPortrait } from './FighterPortrait';
import { VictoryStageCanvas } from './VictoryStageCanvas';

interface ResultsScreenProps {
  summary: MatchResultSummary;
  sessionStreak?: SessionStreak;
  onRematch: () => void;
  onChangeStage: () => void;
  onNextDemoMatch?: () => void;
  onCharacterSelect: () => void;
  onTitle: () => void;
}

const DEMO_ADVANCE_SECONDS = 5;

export function ResultsScreen({
  summary,
  sessionStreak,
  onRematch,
  onChangeStage,
  onNextDemoMatch,
  onCharacterSelect,
  onTitle,
}: ResultsScreenProps) {
  const isDemo = Boolean(summary.isDemo);
  const p1 = CHARACTERS[summary.p1Char];
  const p2 = CHARACTERS[summary.p2Char];
  const [countdown, setCountdown] = useState(DEMO_ADVANCE_SECONDS);

  const headline =
    summary.winner === 0
      ? `${p1.name.toUpperCase()} WINS!`
      : summary.winner === 1
        ? `${p2.name.toUpperCase()} WINS!`
        : 'MATCH DRAW!';

  const subheadline = isDemo
    ? summary.winner === 0
      ? 'CPU 1 Victory · Demo Mode'
      : summary.winner === 1
        ? 'CPU 2 Victory · Demo Mode'
        : 'Demo Match Draw'
    : summary.winner === 0
      ? 'Player 1 Victory'
      : summary.winner === 1
        ? 'CPU Victory — Run It Back'
        : 'Even Matchup After Tiebreaker';

  const hasMatchWin = summary.winner === 0 || summary.winner === 1;
  const featured = summary.winner === 1 ? p2 : p1;
  const loser = summary.winner === 1 ? p1 : p2;

  const victoryTaunt = useMemo(() => {
    if (summary.winner === 0) {
      return pickVictoryTaunt(summary.p1Char, summary.p2Char);
    }
    if (summary.winner === 1) {
      return pickVictoryTaunt(summary.p2Char, summary.p1Char);
    }
    return 'Deadlocked to the final bell. Run the tiebreaker to settle the block.';
  }, [summary]);

  const onNextDemoMatchRef = useRef(onNextDemoMatch);
  useEffect(() => {
    onNextDemoMatchRef.current = onNextDemoMatch;
  }, [onNextDemoMatch]);

  useEffect(() => {
    if (!isDemo || !onNextDemoMatch) return;
    setCountdown(DEMO_ADVANCE_SECONDS);
  }, [isDemo, onNextDemoMatch]);

  useEffect(() => {
    if (!isDemo || !onNextDemoMatch) return;

    if (countdown <= 0) {
      onNextDemoMatchRef.current?.();
      return;
    }

    const timer = window.setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [isDemo, onNextDemoMatch, countdown]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'KeyS' && !isDemo) {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playMenuMove();
        onChangeStage();
      } else if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playMenuConfirm();
        if (isDemo && onNextDemoMatch) {
          onNextDemoMatch();
        } else {
          onRematch();
        }
      } else if (e.code === 'Escape') {
        e.preventDefault();
        soundEngine.playMenuBack();
        if (isDemo) {
          onTitle();
        } else {
          onCharacterSelect();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      soundEngine.stopVictoryMusic();
    };
  }, [isDemo, onChangeStage, onCharacterSelect, onNextDemoMatch, onRematch, onTitle]);

  return (
    <div className="min-h-screen w-full bg-[#0B0D12] text-slate-100 flex items-center justify-center px-6 py-10">
      <div className="max-w-4xl w-full bg-[#141821] border border-slate-800 rounded-2xl p-6 md:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        {/* Winner Victory Animation Showcase (on win) or Draw Portrait */}
        <div className="md:col-span-5 flex flex-col items-center justify-center bg-[#0E1219] border border-slate-800 rounded-xl p-4">
          {hasMatchWin ? (
            <VictoryStageCanvas charId={featured.id} />
          ) : (
            <div className="py-4 flex items-center justify-center gap-3">
              <FighterPortrait
                charId={summary.p1Char}
                className="h-52 w-auto object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.65)]"
              />
              <FighterPortrait
                charId={summary.p2Char}
                flipped
                className="h-52 w-auto object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.65)]"
              />
            </div>
          )}
        </div>

        {/* Summary & Actions */}
        <div className="md:col-span-7 space-y-6">
          <div className="space-y-3">
            <p
              className="text-xs font-semibold uppercase tracking-widest"
              style={{ color: hasMatchWin ? featured.accentColor : '#FBBF24' }}
            >
              {subheadline}
            </p>
            <h2 className="font-display italic font-extrabold text-5xl text-white leading-none text-balance">
              {headline}
            </h2>
            <blockquote className="pt-3 border-t border-slate-800/80">
              <p className="text-base text-slate-100 leading-relaxed italic">
                <span
                  aria-hidden="true"
                  className="font-display font-bold text-lg mr-1"
                  style={{ color: hasMatchWin ? featured.accentColor : '#94A3B8' }}
                >
                  “
                </span>
                {victoryTaunt}
                <span
                  aria-hidden="true"
                  className="font-display font-bold text-lg ml-0.5"
                  style={{ color: hasMatchWin ? featured.accentColor : '#94A3B8' }}
                >
                  ”
                </span>
              </p>
              {hasMatchWin && (
                <footer className="mt-1.5 text-xs text-slate-400">
                  <span className="font-semibold text-slate-200">{featured.name}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{featured.title}</span>
                  <span aria-hidden="true"> · </span>
                  <span>vs. {loser.name}</span>
                </footer>
              )}
            </blockquote>
          </div>

          {/* Scoreboard */}
          <div className="grid grid-cols-3 gap-4 border-y border-slate-800 py-4 text-center">
            <div>
              <div className="text-xs text-slate-400">
                {p1.name} ({isDemo ? 'CPU 1' : 'P1'})
              </div>
              <div className="font-mono-nums font-bold text-3xl text-amber-400">
                {summary.p1Rounds}
              </div>
            </div>
            <div className="flex flex-col justify-center">
              <div className="text-xs text-slate-500">Rounds</div>
              <div className="text-sm font-semibold text-slate-300">Best of 3</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">
                {p2.name} ({isDemo ? 'CPU 2' : 'CPU'})
              </div>
              <div className="font-mono-nums font-bold text-3xl text-sky-400">
                {summary.p2Rounds}
              </div>
            </div>
          </div>

          {/* Session Win / Loss Streak Counter */}
          {!isDemo && sessionStreak && (
            <div
              className="grid grid-cols-3 gap-4 border-b border-slate-800 pb-4 text-center"
              aria-label="Session win and loss streak"
            >
              <div>
                <div className="text-xs text-slate-400">Consecutive Wins</div>
                <div
                  className={`font-mono-nums font-bold text-2xl ${
                    sessionStreak.consecutiveWins > 0
                      ? 'text-amber-400'
                      : sessionStreak.consecutiveLosses > 0
                        ? 'text-rose-400'
                        : 'text-slate-300'
                  }`}
                >
                  {sessionStreak.consecutiveWins}
                </div>
                <div className="text-[11px] text-slate-400">
                  {sessionStreak.consecutiveWins > 0
                    ? `${sessionStreak.consecutiveWins}W Win Streak`
                    : sessionStreak.consecutiveLosses > 0
                      ? `${sessionStreak.consecutiveLosses}L Loss Streak`
                      : 'Even Streak'}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400">Best Win Streak</div>
                <div className="font-mono-nums font-bold text-2xl text-slate-100">
                  {sessionStreak.bestWinStreak}
                </div>
                <div className="text-[11px] text-slate-400">Session High</div>
              </div>

              <div>
                <div className="text-xs text-slate-400">Session Record</div>
                <div className="font-mono-nums font-bold text-2xl text-slate-100">
                  {sessionStreak.wins}W–{sessionStreak.losses}L
                  {sessionStreak.draws > 0 ? `–${sessionStreak.draws}D` : ''}
                </div>
                <div className="text-[11px] text-slate-400">Current Session</div>
              </div>
            </div>
          )}

          {/* Round Breakdown */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
            {summary.roundHistory.map((r, idx) => {
              const label =
                r.kind === 'KO'
                  ? `${r.winner === 0 ? p1.name : p2.name} (KO)`
                  : r.kind === 'TIME_OVER'
                    ? `${r.winner === 0 ? p1.name : p2.name} (Time)`
                    : r.kind === 'DOUBLE_KO'
                      ? 'Double KO'
                      : 'Time Draw';
              return (
                <span key={idx}>
                  R{idx + 1}: <strong className="text-slate-200">{label}</strong>
                </span>
              );
            })}
          </div>

          {/* Navigation Actions */}
          <div className="flex flex-wrap gap-3 pt-2">
            {isDemo && onNextDemoMatch ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playMenuConfirm();
                  onNextDemoMatch();
                }}
                className="px-6 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xl tracking-wide rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Next Match ({countdown}s · Enter)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playMenuConfirm();
                  onRematch();
                }}
                className="px-6 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xl tracking-wide rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Rematch (Enter)
              </button>
            )}
            {!isDemo && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playMenuMove();
                  onChangeStage();
                }}
                className="px-5 py-3 bg-[#1C2230] hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Change Stage (S)
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuMove();
                onCharacterSelect();
              }}
              className="px-5 py-3 bg-[#1C2230] hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDemo ? 'Play Character Select' : 'Character Select'}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuBack();
                onTitle();
              }}
              className="px-4 py-3 text-slate-400 hover:text-slate-200 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              {isDemo ? 'Exit Demo (Esc)' : 'Title'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
