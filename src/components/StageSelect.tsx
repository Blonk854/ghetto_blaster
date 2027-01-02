import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check } from 'lucide-react';
import { soundEngine } from '../game/audio/soundEngine';
import { CHARACTERS } from '../game/characters';
import { ArenaPreview } from './ArenaPreview';
import { useGamepad } from './useGamepad';
import { versusPortrait } from '../game/versus';
import type { CharacterId } from '../game/types';
import {
  arenaInfo, arenaPreview, availableArenas, moveStageCursor, pickRandomArena, STAGE_GRID,
  venueReady, type ArenaId, type StageChoice, type VenueAvailability,
} from '../game/venues';
import './ArcadeSelect.css';
import './StageSelect.css';

interface StageSelectProps {
  local: boolean;
  playerChar: CharacterId;
  cpuChar: CharacterId;
  initialArena: ArenaId;
  assetsReady: boolean;
  availability: VenueAvailability;
  onBack: () => void;
  onConfirm: (id: ArenaId) => void;
}

const directions = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
} as const;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Portrait({ id, side }: { id: CharacterId; side: 'P1' | 'CPU' | 'P2' }) {
  return (
    <div className="stage-fighter" data-side={side === 'P2' ? 'CPU' : side} data-fighter={id}>
      <div className="stage-portrait"><img alt="" src={CHARACTERS[id].portraitUrl} /></div>
      <div className="stage-nameplate">
        <span>{side}</span>
        <strong>{CHARACTERS[id].name}</strong>
      </div>
    </div>
  );
}

export function StageSelect({
  playerChar, cpuChar, initialArena, assetsReady, availability, onBack, onConfirm, local,
}: StageSelectProps) {
  const [choice, setChoice] = useState<StageChoice>(initialArena);
  const [phase, setPhase] = useState<'select' | 'spin' | 'locked'>('select');
  const grid = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(undefined);
  const busy = phase !== 'select';

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function select(next: StageChoice) {
    if (busy || next === choice) return;
    soundEngine.unlock();
    soundEngine.playMenuMove('stage');
    setChoice(next);
  }

  function back() {
    if (phase === 'locked') return;
    window.clearTimeout(timer.current);
    soundEngine.unlock();
    soundEngine.playMenuBack();
    onBack();
  }

  function lock(id: ArenaId) {
    setPhase('locked');
    soundEngine.playStageConfirm();
    timer.current = window.setTimeout(() => onConfirm(id), reducedMotion() ? 0 : 340);
  }

  function shuffle(confirmAfter: boolean) {
    if (busy) return;
    soundEngine.unlock();
    const result = pickRandomArena(availability, choice);
    const stages = availableArenas(availability);
    let index = stages.indexOf(result);
    // Run through the available stages once, slowing down as the cursor lands.
    let steps = reducedMotion() ? 1 : stages.length;
    setPhase('spin');
    function advance() {
      steps--;
      index = (index + 1) % stages.length;
      setChoice(steps ? stages[index] : result);
      if (steps) {
        soundEngine.playMenuMove('roll');
        timer.current = window.setTimeout(advance, 50 + 100 / steps);
      } else if (confirmAfter) {
        lock(result);
      } else {
        soundEngine.playMenuAction('randomPick');
        setPhase('select');
      }
    }
    advance();
  }

  function confirm() {
    if (busy) return;
    soundEngine.unlock();
    if (choice === 'random') shuffle(true);
    else lock(choice);
  }

  function move(direction: typeof directions[keyof typeof directions]) {
    if (busy) return;
    const columns = getComputedStyle(grid.current!).gridTemplateColumns.split(' ').length;
    const next = moveStageCursor(choice, direction, columns, availability);
    select(next);
    grid.current!.querySelector<HTMLButtonElement>(`[data-id="${next}"]`)?.focus();
  }

  const { pad } = useGamepad(action => {
    if (action === 'up' || action === 'down' || action === 'left' || action === 'right') move(action);
    if (action === 'confirm' || action === 'start') confirm();
    if (action === 'back') back();
    if (action === 'random') shuffle(false);
  });

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const direction = directions[event.code as keyof typeof directions];
      if (direction) {
        event.preventDefault();
        move(direction);
      } else if (event.code === 'Enter' || event.code === 'NumpadEnter') {
        if (event.target instanceof HTMLButtonElement && !grid.current?.contains(event.target)) return;
        event.preventDefault();
        if (!event.repeat) confirm();
      } else if (event.code === 'Escape' && !event.repeat) {
        event.preventDefault();
        back();
      } else if (event.code === 'KeyR' && !event.repeat) {
        event.preventDefault();
        shuffle(false);
      }
    }
    window.addEventListener('keydown', keyDown);
    return () => window.removeEventListener('keydown', keyDown);
  });

  const info = choice === 'random' ? null : arenaInfo(choice);
  return (
    <main className="arcade-select" aria-label="Stage select">
      <link rel="preload" as="image" href={versusPortrait(playerChar)} />
      <link rel="preload" as="image" href={versusPortrait(cpuChar)} />
      <link rel="preload" as="image" href="/assets/versus/vs.webp" />
      <div className="arcade-board stage-board" data-phase={phase}>
        <div className="stage-window">
          <div className="stage-scene">
            {choice === 'random' ? (
              <span className="stage-mystery" aria-hidden="true">?</span>
            ) : !assetsReady || phase === 'spin' ? (
              <img src={arenaPreview(choice)} alt="" />
            ) : (
              <ArenaPreview arena={choice} />
            )}
          </div>
          {phase === 'select' && <div key={choice} className="stage-scan" aria-hidden="true" />}
          {phase === 'locked' && <span className="arcade-lock" aria-hidden="true"><Check /></span>}
          <div className="stage-caption" aria-live={phase === 'spin' ? 'off' : 'polite'}>
            <h1>{info?.arenaName ?? 'Random Stage'}</h1>
            <p>{info?.arenaSubtitle.replace(' · ', '   /   ') ?? 'Confirm to roll'}</p>
          </div>
        </div>
        <Portrait side="P1" id={playerChar} />
        <Portrait side={local ? 'P2' : 'CPU'} id={cpuChar} />

        <div className="stage-grid" ref={grid} role="group" aria-label="Stages">
          {STAGE_GRID.map(id => {
            const ready = venueReady(id, availability);
            const name = id === 'random' ? 'Random' : arenaInfo(id).arenaName;
            return (
              <button
                key={id}
                type="button"
                data-id={id}
                disabled={!ready || busy}
                aria-pressed={id === choice}
                tabIndex={id === choice ? 0 : -1}
                onClick={() => select(id)}
                onDoubleClick={confirm}
              >
                {id === 'random' ? <span className="stage-mystery" aria-hidden="true">?</span> :
                  <img src={arenaPreview(id)} alt="" />}
                {!ready && <small>{ready === null ? 'Loading…' : 'Unavailable'}</small>}
                <span className="stage-label">{name}</span>
              </button>
            );
          })}
        </div>

        <footer className="arcade-actions stage-actions">
          <button type="button" onClick={back} disabled={phase === 'locked'}>
            <kbd>{pad?.back ?? 'Esc'}</kbd> Back
          </button>
          <span className="arcade-arrows stage-move">
            {[ArrowLeft, ArrowUp, ArrowDown, ArrowRight].map((Icon, i) =>
              <kbd key={i}><Icon aria-hidden="true" /></kbd>)}
            Move
          </span>
          <button type="button" disabled={busy} onClick={() => shuffle(false)}>
            <kbd>{pad?.random ?? 'R'}</kbd> Random Stage
          </button>
          <button type="button" disabled={busy} onClick={confirm}>
            <kbd>{pad?.confirm ?? 'Enter'}</kbd> Confirm Stage
          </button>
        </footer>
      </div>
    </main>
  );
}
