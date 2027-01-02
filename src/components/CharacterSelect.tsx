import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, X } from 'lucide-react';
import { CHARACTER_ORDER, CHARACTERS } from '../game/characters';
import { nextFighter, randomFighter } from '../game/characterSelect';
import { soundEngine } from '../game/audio/soundEngine';
import type { CharacterId, Difficulty } from '../game/types';
import { ControlsReference } from './ControlsReference';
import { MatchupPreview } from './MatchupPreview';
import './ArcadeSelect.css';
import './CharacterSelect.css';

interface CharacterSelectProps {
  playerChar: CharacterId;
  cpuChar: CharacterId;
  difficulty: Difficulty;
  onSelectPlayer: (id: CharacterId) => void;
  onSelectCpu: (id: CharacterId) => void;
  onConfirm: () => void;
  onBack: () => void;
}

type Side = 'P1' | 'CPU';

interface ProfileProps {
  id: CharacterId;
  side: Side;
  active: boolean;
  onActivate: () => void;
}

function Profile({ id, side, active, onActivate }: ProfileProps) {
  const fighter = CHARACTERS[id];
  return (
    <button
      type="button"
      className="fighter-profile"
      data-side={side}
      data-id={id}
      aria-label={`Choose ${side} fighter, currently ${fighter.name}`}
      aria-description={`${fighter.archetype}. ${Object.entries(fighter.stats).map(([key, value]) => key + ' ' + value).join(', ')}`}
      aria-pressed={active}
      onClick={onActivate}
    >
      <span key={id} className="fighter-bust">
        <img src={fighter.portraitUrl} alt="" />
      </span>
      <span className="fighter-banner">
        <span>{side}</span>
        <strong>{fighter.name}</strong>
      </span>
      <span className="fighter-stats">
        <strong>{fighter.archetype}</strong>
        {Object.entries(fighter.stats).map(([stat, value]) => (
          <span className="fighter-stat" key={stat}>
            {stat}
            <span className="fighter-meter"><span style={{ width: value + '%' }} /></span>
            <span>{value}</span>
          </span>
        ))}
      </span>
    </button>
  );
}

function MoveList({ id, onClose }: { id: CharacterId; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fighter = CHARACTERS[id];
  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  return (
    <dialog
      className="fighter-guide"
      ref={dialog}
      aria-labelledby="guide-title"
      onCancel={onClose}
      onClick={event => { if (event.target === dialog.current) onClose(); }}
    >
      <div className="p-5 md:p-8">
        <div className="flex items-center justify-between gap-4">
          <h2 id="guide-title" className="font-display font-extrabold italic uppercase text-3xl">
            {fighter.name} · Move List
          </h2>
          <button type="button" onClick={onClose} className="flex items-center gap-2 cursor-pointer p-2 hover:text-amber-300">
            Esc <X aria-label="Close" />
          </button>
        </div>
        <p className="text-slate-300 text-sm mt-2 mb-6">{fighter.description}</p>
        <ControlsReference characterId={id} />
      </div>
    </dialog>
  );
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function CharacterSelect({
  playerChar, cpuChar, difficulty, onSelectPlayer, onSelectCpu, onConfirm, onBack,
}: CharacterSelectProps) {
  const [side, setSide] = useState<Side>('P1');
  const [showGuide, setShowGuide] = useState(false);
  const [locked, setLocked] = useState(false);
  const [rolling, setRolling] = useState<CharacterId | null>(null);
  const timer = useRef<number>(undefined);
  const roster = useRef<HTMLDivElement>(null);
  const current = side === 'P1' ? playerChar : cpuChar;
  const busy = locked || rolling !== null;
  const apply = side === 'P1' ? onSelectPlayer : onSelectCpu;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function focusFighter(id: CharacterId) {
    roster.current?.querySelector<HTMLButtonElement>(`[data-id="${id}"]`)?.focus({ preventScroll: true });
  }

  function select(id: CharacterId) {
    if (busy) return;
    soundEngine.unlock();
    soundEngine.playFighterMove(id, side);
    apply(id);
  }

  function switchSide(next: Side = side === 'P1' ? 'CPU' : 'P1') {
    if (busy) return;
    focusFighter(next === 'P1' ? playerChar : cpuChar);
    if (next === side) return;
    soundEngine.unlock();
    soundEngine.playSideSwitch(next);
    setSide(next);
  }

  function randomize() {
    if (busy) return;
    soundEngine.unlock();
    const result = randomFighter(current);
    let steps = reducedMotion() ? 0 : CHARACTER_ORDER.length - 1;
    let cursor = result;
    function advance() {
      if (steps === 0) {
        setRolling(null);
        apply(result);
        soundEngine.playMenuAction('randomPick');
        return;
      }
      cursor = nextFighter(cursor, 1);
      soundEngine.playFighterMove(cursor, side, true);
      steps--;
      setRolling(cursor);
      timer.current = window.setTimeout(advance, 60 + (CHARACTER_ORDER.length - steps) * 12);
    }
    advance();
  }

  function toggleGuide() {
    if (busy) return;
    soundEngine.unlock();
    soundEngine.playMenuAction(showGuide ? 'close' : 'open');
    setShowGuide(!showGuide);
  }

  function back() {
    if (locked) return;
    window.clearTimeout(timer.current);
    soundEngine.unlock();
    soundEngine.playMenuBack();
    onBack();
  }

  function confirm() {
    if (busy) return;
    soundEngine.unlock();
    setLocked(true);
    if (reducedMotion()) {
      soundEngine.playMenuConfirm();
      onConfirm();
    } else {
      soundEngine.playMatchupConfirm();
      timer.current = window.setTimeout(onConfirm, 820);
    }
  }

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return;
      const { code } = event;
      if (showGuide) {
        if (code === 'KeyM' && !event.repeat) toggleGuide();
        return;
      }
      if (locked) return;
      const left = code === 'ArrowLeft' || code === 'KeyA';
      const right = code === 'ArrowRight' || code === 'KeyD';
      if (left || right) {
        event.preventDefault();
        if (busy) return;
        const next = nextFighter(current, left ? -1 : 1);
        select(next);
        focusFighter(next);
      } else if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'KeyW' || code === 'KeyS') {
        event.preventDefault();
        if (!event.repeat) switchSide();
      } else if (code === 'Enter' || code === 'NumpadEnter') {
        if (event.target instanceof HTMLButtonElement && !roster.current?.contains(event.target)) return;
        event.preventDefault();
        if (!event.repeat) confirm();
      } else if (code === 'Escape' && !event.repeat) {
        event.preventDefault();
        back();
      } else if (code === 'KeyR' && !event.repeat) {
        event.preventDefault();
        randomize();
      } else if (code === 'KeyM' && !event.repeat) {
        event.preventDefault();
        toggleGuide();
      }
    }
    window.addEventListener('keydown', keyDown);
    return () => window.removeEventListener('keydown', keyDown);
  });

  const player = side === 'P1' && rolling ? rolling : playerChar;
  const cpu = side === 'CPU' && rolling ? rolling : cpuChar;
  return (
    <main className="arcade-select" aria-label="Character select">
      <div className="arcade-board character-board" data-active={side} data-rolling={!!rolling} data-locked={locked} inert={locked}>
        <div className="fighter-scene">
          <MatchupPreview player={player} cpu={cpu} locked={locked} paused={showGuide} />
          <span className="fighter-difficulty">
            Difficulty <strong>{difficulty === 'medium' ? 'Normal' : difficulty}</strong>
          </span>
        </div>

        <Profile side="P1" id={player} active={side === 'P1'} onActivate={() => switchSide('P1')} />
        <Profile side="CPU" id={cpu} active={side === 'CPU'} onActivate={() => switchSide('CPU')} />

        <div ref={roster} className="fighter-roster" role="group" aria-label={`Choose ${side} fighter`}>
          {CHARACTER_ORDER.map(id => {
            const fighter = CHARACTERS[id];
            return (
              <button
                type="button"
                key={id}
                data-id={id}
                data-player={player === id}
                data-cpu={cpu === id}
                disabled={busy}
                tabIndex={id === current ? 0 : -1}
                aria-pressed={id === (rolling ?? current)}
                onClick={() => select(id)}
              >
                <span className="fighter-tile"><img src={fighter.portraitUrl} alt="" /></span>
                <span className="fighter-label">{fighter.name}</span>
                {player === id && <span className="fighter-tag">P1</span>}
                {cpu === id && <span className="fighter-tag cpu-tag">CPU</span>}
                {locked && (player === id || cpu === id) && (
                  <span className="arcade-lock" aria-hidden="true"><Check /></span>
                )}
              </button>
            );
          })}
          <button type="button" className="fighter-random" tabIndex={-1} disabled={busy} onClick={randomize}>
            <span className="fighter-tile" aria-hidden="true">?</span>
            <span className="fighter-label">Random</span>
          </button>
        </div>

        <footer className="arcade-actions fighter-actions">
          <button type="button" onClick={back}><kbd>Esc</kbd> Back</button>
          <span className="arcade-arrows fighter-move">
            <kbd><ArrowLeft /></kbd><kbd><ArrowRight /></kbd> Move
          </span>
          <button type="button" className="arcade-arrows" disabled={busy} onClick={() => switchSide()}>
            <kbd><ArrowUp /></kbd><kbd><ArrowDown /></kbd> P1 / CPU
          </button>
          <button type="button" disabled={busy} onClick={randomize}><kbd>R</kbd> Random</button>
          <button type="button" disabled={busy} onClick={toggleGuide}><kbd>M</kbd> Move List</button>
          <button type="button" disabled={busy} onClick={confirm}><kbd>Enter</kbd> Select Stage</button>
        </footer>
        <span className="sr-only" aria-live="polite">
          {side} selecting. P1 {CHARACTERS[playerChar].name} versus CPU {CHARACTERS[cpuChar].name}
        </span>
      </div>
      {showGuide && <MoveList id={current} onClose={toggleGuide} />}
    </main>
  );
}
