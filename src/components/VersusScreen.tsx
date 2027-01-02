import { useEffect, useRef, useState } from 'react';
import { CHARACTERS } from '../game/characters';
import { soundEngine } from '../game/audio/soundEngine';
import type { CharacterId, Difficulty } from '../game/types';
import { arenaInfo, arenaPreview, type ArenaId } from '../game/venues';
import { chooseExchange, versusPortrait, type Exchange } from '../game/versus';
import { ArenaPreview } from './ArenaPreview';
import { useGamepad } from './useGamepad';
import './ArcadeSelect.css';
import './VersusScreen.css';

interface VersusScreenProps {
  local: boolean;
  playerChar: CharacterId;
  cpuChar: CharacterId;
  arena: ArenaId;
  assetsReady: boolean;
  difficulty: Difficulty;
  onStartMatch: (exchange: Exchange) => void;
  onBack: () => void;
}

function Rival({ id, label, line, side }: {
  id: CharacterId; label: string; line: string; side: 'player' | 'cpu';
}) {
  const fighter = CHARACTERS[id];
  return (
    <section className="vs-rival" data-side={side} data-fighter={id}>
      <div className="vs-portrait">
        <img
          src={versusPortrait(id)}
          alt=""
          onError={event => {
            // Keep the matchup legible even if a high-resolution portrait is unavailable.
            const image = event.currentTarget;
            if (image.getAttribute('src') !== fighter.portraitUrl) image.src = fighter.portraitUrl;
          }}
        />
      </div>
      <div className="vs-caption">
        <div className="vs-nameplate">
          <span>{label}</span>
          <h2>{fighter.name}</h2>
        </div>
        <p className="vs-title">{fighter.title}</p>
        <p className="vs-line">“{line}”</p>
      </div>
    </section>
  );
}

export function VersusScreen({
  playerChar, cpuChar, arena, assetsReady, difficulty, onStartMatch, onBack, local,
}: VersusScreenProps) {
  const venue = arenaInfo(arena);
  const [exchange] = useState(() => chooseExchange(playerChar, cpuChar));
  const [challenge, reply] = exchange;
  const [leaving, setLeaving] = useState(false);
  const entranceStart = useRef(0);
  const exitTimer = useRef<number>(undefined);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (leaving || reduced) return;
    entranceStart.current = performance.now();
    // Match the portrait entrances and emblem impact in VersusScreen.css.
    const timers = [
      window.setTimeout(() => soundEngine.playVersusArrival(-1), 130),
      window.setTimeout(() => soundEngine.playVersusArrival(1), 330),
      window.setTimeout(() => soundEngine.playVersusImpact(), 830),
    ];
    return () => {
      timers.forEach(timer => window.clearTimeout(timer));
      soundEngine.stopAnnouncer();
    };
  }, [leaving, reduced]);

  useEffect(() => () => window.clearTimeout(exitTimer.current), []);

  function back() {
    if (leaving) return;
    soundEngine.playMenuBack();
    onBack();
  }

  function start() {
    if (leaving) return;
    soundEngine.unlock();
    // A skip during the entrance mustn't flash the finished portraits and footer.
    if (reduced || performance.now() - entranceStart.current < 1400) {
      soundEngine.playMenuConfirm();
      onStartMatch(exchange);
      return;
    }
    setLeaving(true);
    soundEngine.playVersusExit();
    exitTimer.current = window.setTimeout(() => onStartMatch(exchange), 440);
  }

  const { pad } = useGamepad(action => {
    if (action === 'confirm' || action === 'start') start();
    if (action === 'back') back();
  });

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      if (event.code === 'Enter' || event.code === 'NumpadEnter') {
        if (event.target instanceof HTMLButtonElement && !event.repeat) return;
        event.preventDefault();
        if (!event.repeat) start();
      } else if (event.code === 'Escape' && !event.repeat) {
        event.preventDefault();
        back();
      }
    }
    window.addEventListener('keydown', keyDown);
    return () => window.removeEventListener('keydown', keyDown);
  });

  return (
    <main className="arcade-select overflow-clip" aria-label="Versus">
      <div className="arcade-board vs-board" data-leaving={leaving} inert={leaving}>
        <div className="vs-art">
          <div className="vs-location">
            {assetsReady ? <ArenaPreview arena={arena} full /> : <img src={arenaPreview(arena)} alt="" />}
          </div>
          <div className="vs-shade" />
          <div className="vs-streaks" aria-hidden="true" />
          <svg className="vs-lightning" viewBox="0 0 440 640" aria-hidden="true">
            <g>
              <path pathLength="1" d="M220 320 265 229 249 232 300 166 272 176 329 90 307 95 364 0" />
              <path pathLength="1" d="M274 176 264 139 253 144 222 74 222 91 196 44 M327 92 372 71 369 82 420 45" />
            </g>
            <g>
              <path pathLength="1" d="M220 320 156 415 177 408 116 500 146 488 89 572 99 574 44 640" />
              <path pathLength="1" d="M144 489 160 522 197 531 190 540 248 585 M119 497 64 515 72 505 4 532" />
            </g>
          </svg>
        </div>
        <Rival id={playerChar} side="player" label="Player 1" line={challenge} />
        <Rival id={cpuChar} side="cpu" label={local ? 'Player 2' : `CPU / ${difficulty === 'medium' ? 'Normal' : difficulty}`} line={reply} />
        <div className="vs-clash">
          <img className="vs-emblem" src="/assets/versus/vs.webp" alt="VS" />
          <div className="vs-sparks" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <i key={i} style={{ rotate: `${i * 15}deg`, animationDelay: `${815 + (i % 5) * 18}ms` }} />
            ))}
          </div>
        </div>
        <div className="vs-venue">
          <h1>{venue.arenaName}</h1>
          <p>{venue.arenaSubtitle.replace(' · ', '   /   ')}</p>
        </div>
        <footer className="arcade-actions vs-actions">
          <button type="button" onClick={back}><kbd>{pad?.back ?? 'Esc'}</kbd> Change Stage</button>
          <span>Best of 3 <b /> 99 Sec / Round</span>
          <button type="button" onClick={start}><kbd>{pad?.confirm ?? 'Enter'}</kbd> Start Fight</button>
        </footer>
      </div>
    </main>
  );
}
