import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check } from 'lucide-react';
import { CHARACTER_ORDER, CHARACTERS } from '../game/characters';
import { nextFighter, randomFighter } from '../game/characterSelect';
import { soundEngine } from '../game/audio/soundEngine';
import type { CharacterId, Difficulty } from '../game/types';
import { GuideDialog } from './ControlsReference';
import { navigatePanel, useGamepad } from './useGamepad';
import { padLabels, type PadStatus } from '../game/gamepad';
import { MatchupPreview } from './MatchupPreview';
import './ArcadeSelect.css';
import './CharacterSelect.css';

interface CharacterSelectProps {
  local: boolean;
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
  local: boolean;
  id: CharacterId;
  side: Side;
  active: boolean;
  onActivate: () => void;
}

function Profile({ id, side, active, onActivate, local }: ProfileProps) {
  const fighter = CHARACTERS[id];
  const label = local && side === 'CPU' ? 'P2' : side;
  return (
    <button
      type="button"
      className="fighter-profile"
      data-side={side}
      data-id={id}
      aria-label={`Choose ${label} fighter, currently ${fighter.name}`}
      aria-description={`${fighter.archetype}. ${Object.entries(fighter.stats).map(([key, value]) => key + ' ' + value).join(', ')}`}
      aria-pressed={active}
      onClick={onActivate}
    >
      <span key={id} className="fighter-bust">
        <img src={fighter.portraitUrl} alt="" />
      </span>
      <span className="fighter-banner">
        <span>{label}</span>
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

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function PlayerPrompt({ number, status, ready }: { number: number; status: PadStatus; ready: boolean }) {
  const buttons = padLabels(status);
  return (
    <span className="player-prompt" data-player={number} data-ready={ready}>
      <strong>P{number}</strong>
      {!buttons ? 'Press × / A to join' : ready ? <>Ready · {buttons.back} to undo</> :
        <>{status} <kbd>{buttons.confirm}</kbd> Lock in</>}
    </span>
  );
}

export function CharacterSelect({
  playerChar, cpuChar, difficulty, onSelectPlayer, onSelectCpu, onConfirm, onBack, local,
}: CharacterSelectProps) {
  const [ready, setReady] = useState([false, false]);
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
    if (busy || (local && ready[side === 'P1' ? 0 : 1])) return;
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
    if (locked || rolling !== null) return;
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

  function move(step: -1 | 1) {
    if (busy) return;
    const next = nextFighter(current, step);
    select(next);
    focusFighter(next);
  }

  const { pad, p1, p2, status } = useGamepad((action, slot) => {
    if (local && action === 'disconnect') {
      window.clearTimeout(timer.current);
      setLocked(false);
      setReady(prev => prev.map((value, i) => i === slot ? false : value));
      return;
    }
    if (showGuide) {
      const dialog = document.querySelector('dialog[open]');
      if (action === 'back' || action === 'guide' || action === 'start') toggleGuide();
      else if (dialog instanceof HTMLElement) navigatePanel(dialog, action);
      return;
    }
    if (local) {
      if (locked) return;
      const target = slot === 0 ? 'P1' : 'CPU';
      const fighter = slot === 0 ? playerChar : cpuChar;
      if (action === 'back' && !ready[slot]) return back();
      if (action === 'back' || action === 'start' || action === 'confirm') {
        setReady(prev => prev.map((value, i) => i === slot ? action !== 'back' : value));
        if (action === 'back') soundEngine.playMenuBack();
        else if (!ready[slot]) soundEngine.playMenuConfirm();
      } else if (action === 'guide') {
        setSide(target);
        setShowGuide(true);
        soundEngine.playMenuAction('open');
      } else if (!ready[slot] && (action === 'left' || action === 'right' || action === 'random')) {
        const id = action === 'random' ? randomFighter(fighter) : nextFighter(fighter, action === 'left' ? -1 : 1);
        setSide(target);
        soundEngine.playFighterMove(id, target);
        if (slot === 0) onSelectPlayer(id);
        else onSelectCpu(id);
      }
      return;
    }
    if (action === 'left' || action === 'right') move(action === 'left' ? -1 : 1);
    if (action === 'up' || action === 'down') switchSide();
    if (action === 'confirm' || action === 'start') confirm();
    if (action === 'back') back();
    if (action === 'random') randomize();
    if (action === 'guide') toggleGuide();
  }, local);

  useEffect(() => {
    if (local && p1 && p2 && ready[0] && ready[1] && !showGuide && !locked) confirm();
  }, [local, p1, p2, ready, showGuide, locked]);

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return;
      const { code } = event;
      if (showGuide) {
        if (code === 'KeyM' && !event.repeat) toggleGuide();
        return;
      }
      if (locked) return;
      if (local && code !== 'Escape') return;
      const left = code === 'ArrowLeft' || code === 'KeyA';
      const right = code === 'ArrowRight' || code === 'KeyD';
      if (left || right) {
        event.preventDefault();
        move(left ? -1 : 1);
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
          <span className="fighter-difficulty" aria-live="polite">
            {local ? <strong>{status === 'unavailable' ? 'Gamepads unavailable · Use localhost or HTTPS'
              : locked ? 'Both ready' : !p1 || !p2 ? 'Join with two controllers' : 'Both players lock in to continue'}</strong>
              : <>Difficulty <strong>{difficulty === 'medium' ? 'Normal' : difficulty}</strong></>}
          </span>
        </div>

        <Profile local={local} side="P1" id={player} active={side === 'P1'} onActivate={() => switchSide('P1')} />
        <Profile local={local} side="CPU" id={cpu} active={side === 'CPU'} onActivate={() => switchSide('CPU')} />

        <div ref={roster} className="fighter-roster" role="group" aria-label={local ? 'Choose fighters' : `Choose ${side} fighter`}>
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
                {cpu === id && <span className="fighter-tag cpu-tag">{local ? 'P2' : 'CPU'}</span>}
                {locked && (player === id || cpu === id) && (
                  <span className="arcade-lock" aria-hidden="true"><Check /></span>
                )}
              </button>
            );
          })}
          <button type="button" className="fighter-random" tabIndex={-1} disabled={busy} onClick={() => local ? select(randomFighter(current)) : randomize()}>
            <span className="fighter-tile" aria-hidden="true">?</span>
            <span className="fighter-label">Random</span>
          </button>
        </div>

        {local ? <footer className="arcade-actions fighter-actions local-actions" aria-live="polite">
          <PlayerPrompt number={1} status={p1} ready={ready[0]} />
          <button type="button" onClick={back}>Back</button>
          <PlayerPrompt number={2} status={p2} ready={ready[1]} />
        </footer> : <footer className="arcade-actions fighter-actions">
          <button type="button" onClick={back}><kbd>{pad?.back ?? 'Esc'}</kbd> Back</button>
          <span className="arcade-arrows fighter-move">
            <kbd><ArrowLeft /></kbd><kbd><ArrowRight /></kbd> Move
          </span>
          <button type="button" className="arcade-arrows" disabled={busy} onClick={() => switchSide()}>
            <kbd><ArrowUp /></kbd><kbd><ArrowDown /></kbd> P1 / CPU
          </button>
          <button type="button" disabled={busy} onClick={randomize}><kbd>{pad?.random ?? 'R'}</kbd> Random</button>
          <button type="button" disabled={busy} onClick={toggleGuide}><kbd>{pad?.guide ?? 'M'}</kbd> Move List</button>
          <button type="button" disabled={busy} onClick={confirm}><kbd>{pad?.confirm ?? 'Enter'}</kbd> Select Stage</button>
        </footer>}
        <span className="sr-only" aria-live="polite">
          P1 {CHARACTERS[playerChar].name} versus {local ? 'P2' : 'CPU'} {CHARACTERS[cpuChar].name}
        </span>
      </div>
      {showGuide && <GuideDialog characterId={current} close={toggleGuide} status={local ? (side === 'P1' ? p1 : p2) : status} />}
    </main>
  );
}
