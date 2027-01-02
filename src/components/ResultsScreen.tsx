import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CHARACTERS, pickVictoryTaunt } from '../game/characters';
import { soundEngine } from '../game/audio/soundEngine';
import { resultDetails, roundStamp } from '../game/results';
import type { CharacterId, MatchResultSummary, SessionStreak } from '../game/types';
import { arenaInfo, type ArenaId } from '../game/venues';
import type { Exchange } from '../game/versus';
import { ArenaPreview } from './ArenaPreview';
import { ResultPortrait } from './ResultPortrait';
import { VictoryStageCanvas } from './VictoryStageCanvas';
import { useGamepad } from './useGamepad';
import './ArcadeSelect.css';
import './ResultsScreen.css';

interface ResultsScreenProps {
  summary: MatchResultSummary;
  arena: ArenaId;
  sessionStreak: SessionStreak;
  newBest: boolean;
  exchange?: Exchange;
  onRematch: () => void;
  onChangeStage: () => void;
  onNextDemoMatch: () => void;
  onCharacterSelect: () => void;
  onTitle: () => void;
}

function ScoreName({ id, label }: { id: CharacterId; label: string }) {
  const { name } = CHARACTERS[id];
  return (
    <div className="result-name">
      <span>{label}</span>
      <strong data-long={name.length > 10}>{name}</strong>
    </div>
  );
}

const DEMO_SECONDS = 5;

export function ResultsScreen({
  summary, arena, sessionStreak: record, newBest, exchange,
  onRematch, onChangeStage, onNextDemoMatch, onCharacterSelect, onTitle,
}: ResultsScreenProps) {
  const { winner, p1Char, p2Char, p1Rounds, p2Rounds, roundHistory, isDemo, isLocal } = summary;
  const victor = winner === 'DRAW' ? null : winner === 0 ? p1Char : p2Char;
  const result = resultDetails(summary, record.consecutiveWins, exchange);
  const [line] = useState(() => result.line ?? pickVictoryTaunt(victor ?? p1Char, winner === 1 ? p1Char : p2Char));
  const [replay, setReplay] = useState(0);
  const [countdown, setCountdown] = useState(DEMO_SECONDS);
  const [leaving, setLeaving] = useState(false);
  const menu = useRef<HTMLElement>(null);
  const announced = useRef(false);
  const exitTimer = useRef<number>(undefined);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [skipped, setSkipped] = useState(reduced);
  const [showPose, setShowPose] = useState(!reduced && !!victor);
  const [ready, setReady] = useState(reduced);
  // Hold the stage through the longest fighter celebration (72 ticks at 60 Hz).
  const reveal = victor ? 1430 : 140;
  const stars = result.streakWin ? Math.min(record.consecutiveWins, 5) : 0;

  useEffect(() => {
    if (leaving) return;
    const timers: number[] = [];
    const at = (time: number, fn: () => void) => timers.push(window.setTimeout(fn, time));
    if (!skipped) {
      at(reveal, () => soundEngine.playVersusArrival(winner === 'DRAW' ? 0 : winner === 1 ? 1 : -1));
      at(reveal + 280, () => setShowPose(false));
      at(reveal + 630, () => soundEngine.playResultStamp(0));
      roundHistory.forEach((round, i) => at(reveal + 790 + i * 105, () =>
        soundEngine.playResultStamp(i + 1, 'winner' in round ? round.winner : undefined)));
      at(reveal + 1300, () => {
        setReady(true);
        if (stars) soundEngine.playResultStreak();
      });
    }
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [leaving, replay, skipped, reveal, winner, roundHistory, stars]);

  // Skipping the visual build-up should never restart an announcement mid-word.
  useEffect(() => {
    if (leaving) return;
    const timer = window.setTimeout(() => {
      if (announced.current) return;
      soundEngine.playResultCall(result.call);
      announced.current = true;
    }, skipped ? 0 : reveal + 260);
    return () => window.clearTimeout(timer);
  }, [leaving, replay, skipped, reveal, result.call]);

  useEffect(() => () => {
    announced.current = false;
    soundEngine.stopAnnouncer();
  }, [replay, leaving]);

  useEffect(() => () => {
    window.clearTimeout(exitTimer.current);
    soundEngine.stopVictoryMusic();
  }, []);

  useEffect(() => {
    if (!isDemo || leaving) return;
    if (countdown === 0) {
      onNextDemoMatch();
      return;
    }
    const timer = window.setTimeout(() => setCountdown(n => n - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [isDemo, countdown, leaving, onNextDemoMatch]);

  function skip() {
    if (leaving || ready) return;
    soundEngine.unlock();
    soundEngine.playMenuAction('skip');
    setSkipped(true);
    setReady(true);
    setShowPose(false);
  }

  function replayPose() {
    soundEngine.playMenuAction('replay');
    setReplay(n => n + 1);
    setReady(false);
    setSkipped(false);
    setShowPose(true);
  }

  function go(action: () => void) {
    if (leaving) return;
    soundEngine.unlock();
    if (action === onTitle || action === onCharacterSelect) soundEngine.playMenuBack();
    else soundEngine.playMenuConfirm();
    if (reduced) {
      action();
      return;
    }
    setLeaving(true);
    soundEngine.playVersusExit();
    exitTimer.current = window.setTimeout(action, 340);
  }

  const next = isDemo ? onNextDemoMatch : onRematch;
  const { pad } = useGamepad(action => {
    if (leaving || !menu.current) return;
    const buttons = Array.from(menu.current.querySelectorAll('button'));
    const focus = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (action === 'back') go(isDemo ? onTitle : onCharacterSelect);
    else if (!ready) {
      if (action === 'confirm' || action === 'start') skip();
    } else if (action === 'confirm') (buttons[focus] ?? buttons[buttons.length - 1]).click();
    else if (action === 'start') go(next);
    else if (action === 'guide' && !isDemo) go(onChangeStage);
    else if (action === 'random' && !isDemo && victor) replayPose();
    else if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
      const step = action === 'left' || action === 'up' ? -1 : 1;
      buttons[(focus + buttons.length + step) % buttons.length].focus();
      soundEngine.playMenuMove();
    }
  });
  const backKey = pad?.back ?? 'Esc';
  const actions = [
    { label: isDemo ? 'Exit demo' : 'Title', key: isDemo ? backKey : '', action: onTitle },
    { label: 'Character select', key: isDemo ? '' : backKey, action: onCharacterSelect },
    ...(!isDemo ? [{ label: 'Change stage', key: pad?.guide ?? 'S', action: onChangeStage }] : []),
    ...(!isDemo && victor ? [{ label: 'Replay', key: pad?.random ?? 'R', action: replayPose }] : []),
    { label: isDemo ? `Next match (${countdown}s)` : result.rematch, key: pad?.pause ?? 'Enter', action: next },
  ];

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented || leaving) return;
      const { code, target } = event;
      const buttons = Array.from(menu.current!.querySelectorAll('button'));
      const focus = buttons.indexOf(target as HTMLButtonElement);
      const enter = code === 'Enter' || code === 'NumpadEnter';
      if (event.repeat && (enter || code === 'Space')) event.preventDefault();
      if (event.repeat) return;
      if (code.startsWith('Arrow')) {
        const step = code === 'ArrowLeft' || code === 'ArrowUp' ? -1 : 1;
        buttons[((focus < 0 ? buttons.length - 1 : focus) + buttons.length + step) % buttons.length].focus();
        soundEngine.playMenuMove();
      } else if (enter && focus < 0) go(next);
      else if (code === 'Escape') go(isDemo ? onTitle : onCharacterSelect);
      else if (code === 'KeyS' && !isDemo) go(onChangeStage);
      else if (code === 'KeyR' && !isDemo && victor) replayPose();
      else if (code === 'Space' && !ready) skip();
      else return;
      event.preventDefault();
    }
    window.addEventListener('keydown', keyDown);
    return () => window.removeEventListener('keydown', keyDown);
  });

  return (
    <main className="arcade-select overflow-clip" aria-label="Match results">
      <div className="arcade-board result-board" data-result={result.headline}
        data-reduced={reduced} data-winner={winner} data-leaving={leaving} inert={leaving}>
        <div className="result-stage"><ArenaPreview arena={arena} full /></div>
        <div key={replay} className="result-show" data-skip={skipped}
          style={{ '--reveal': reveal + 'ms' } as CSSProperties}>
          {showPose && victor && <VictoryStageCanvas charId={victor} />}
          <div className="result-shade" />
          <div className="result-edges" />
          <ResultPortrait id={p1Char} slot={0} won={winner === 0} />
          <ResultPortrait id={p2Char} slot={1} won={winner === 1} />
          <div className="result-sparks" aria-hidden="true">
            {Array.from({ length: 32 }, (_, i) => (
              <i key={i} style={{ left: (i * 37 % 100) + '%', animationDelay: -i * 0.43 + 's',
                animationDuration: 3 + (i % 7) * 0.57 + 's' }} />
            ))}
          </div>
          <header className="result-heading">
            <h1><img src={`/assets/results/${result.headline}.webp`} alt={result.headline + '!'} /></h1>
            <h2 data-long={victor && CHARACTERS[victor].name.length > 10}>{victor ? CHARACTERS[victor].name + ' wins' : 'Even match'}</h2>
            <blockquote>“{line}”</blockquote>
          </header>
          <section className="result-score" aria-label="Rounds won">
            <ScoreName id={p1Char} label={isDemo ? 'CPU 1' : 'Player 1'} />
            <b>{p1Rounds}</b><span>–</span><b>{p2Rounds}</b>
            <ScoreName id={p2Char} label={isDemo ? 'CPU 2' : isLocal ? 'Player 2' : 'CPU'} />
          </section>
          <ol className="result-rounds" aria-label="Round history">
            {roundHistory.map((round, i) => (
              <li key={i} data-slot={'winner' in round ? round.winner : 'draw'}
                style={{ animationDelay: `calc(var(--reveal) + ${790 + 105 * i}ms)` }}>
                R{i + 1}　{roundStamp(round, isDemo, isLocal)}
              </li>
            ))}
          </ol>
          <div className="result-highlight">
            {stars > 0 && (
              <div className="result-stars" aria-hidden="true">
                {Array.from({ length: stars }, (_, i) => (
                  <span key={i} style={{ animationDelay: `calc(var(--reveal) + ${1260 + i * 65}ms)` }}>★</span>
                ))}
              </div>
            )}
            <strong>{result.highlight}</strong>
            <p>{arenaInfo(arena).arenaName}</p>
          </div>
          <aside className="result-record">
            {isDemo ? 'Demo mode' : isLocal ? (winner === 'DRAW' ? 'Local draw' : `Player ${winner + 1} wins`) : <>
              Session　{record.wins}W　{record.losses}L　{record.draws}D
              <span data-best={newBest}>{newBest ? 'New best' : 'Best streak'}　{record.bestWinStreak}</span>
              {record.consecutiveLosses > 1 && <span>{record.consecutiveLosses} straight losses</span>}
            </>}
          </aside>
        </div>
        {!ready && <button type="button" className="result-skip" tabIndex={-1} onClick={skip}>
          <span>Skip · {pad?.confirm ?? 'Space'}</span>
        </button>}
        <nav className="result-menu" ref={menu} aria-label="Results options">
          {actions.map(({ label, key, action }) => (
            <button key={key || label} type="button" onClick={event => {
              if (action === replayPose) {
                event.currentTarget.blur();
                replayPose();
              } else go(action);
            }}>
              {key && <kbd>{key}</kbd>}{label}
            </button>
          ))}
        </nav>
      </div>
    </main>
  );
}
