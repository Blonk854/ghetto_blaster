import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Gamepad2, VolumeX } from 'lucide-react';
import { gamepad, navigatePanel, useGamepad } from './useGamepad';
import { soundEngine } from '../game/audio/soundEngine';
import type { Difficulty } from '../game/types';
import { GuideDialog } from './ControlsReference';
import { TitleArt } from './TitleArt';
import './ArcadeSelect.css';
import './TitleScreen.css';

interface TitleScreenProps {
  difficulty: Difficulty;
  onChangeDifficulty: (d: Difficulty) => void;
  onStart: () => void;
  onStartLocal: (firstIndex?: number) => void;
  onStartDemo: () => void;
  onAttract?: () => void;
  onOpenRigInspector?: () => void;
}

const difficulties = { easy: 'Easy', medium: 'Normal', hard: 'Hard' };
const levels = Object.keys(difficulties) as Difficulty[];
const options = ['1 Player', '2 Players', 'Demo Mode', 'Controls & Audio'];
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// A background tab, an open guide or an unfinished asset load never launches a match.
function useAttract(onAttract?: () => void) {
  const resetTimer = useRef<() => void>(undefined);
  useEffect(() => {
    if (!onAttract) return;
    let timer: number;
    const reset = () => {
      window.clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(onAttract, 30000);
    };
    const events = ['keydown', 'pointerdown', 'pointermove', 'wheel', 'focusin'];
    resetTimer.current = reset;
    reset();
    for (const type of events) window.addEventListener(type, reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      resetTimer.current = undefined;
      window.clearTimeout(timer);
      for (const type of events) window.removeEventListener(type, reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [onAttract]);
  return resetTimer;
}

export function TitleScreen({
  difficulty, onChangeDifficulty, onStart, onStartLocal, onStartDemo, onAttract, onOpenRigInspector,
}: TitleScreenProps) {
  const [selected, setSelected] = useState(0);
  const [showGuide, setShowGuide] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [intro, setIntro] = useState(() => !reducedMotion());
  const [leaving, setLeaving] = useState(false);
  const exit = useRef<number>(undefined);
  const menu = useRef<HTMLDivElement>(null);
  const resetTimer = useAttract(showGuide || leaving ? undefined : onAttract);

  useEffect(() => {
    const unsubscribe = soundEngine.subscribe(() => setMuted(soundEngine.isMuted()));
    const start = () => {
      if (document.hidden) soundEngine.stopTitleMusic();
      else if (navigator.userActivation?.hasBeenActive) soundEngine.startTitleMusic(reducedMotion());
    };
    start();
    document.addEventListener('visibilitychange', start);
    return () => {
      document.removeEventListener('visibilitychange', start);
      unsubscribe();
      window.clearTimeout(exit.current);
      soundEngine.stopTitleMusic();
    };
  }, []);

  useEffect(() => {
    if (!intro) return;
    const timers = [
      window.setTimeout(() => soundEngine.playTitleHit(false), 890),
      window.setTimeout(() => soundEngine.playTitleHit(true), 1260),
      window.setTimeout(() => setIntro(false), 1800),
    ];
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [intro]);

  function toggleMute() {
    if (!soundEngine.toggleMuted()) {
      soundEngine.startTitleMusic(true);
      soundEngine.playMenuAction('unmute');
    }
  }

  function changeLevel(delta: number) {
    if (selected === 1) return;
    const next = (levels.indexOf(difficulty) + delta + levels.length) % levels.length;
    onChangeDifficulty(levels[next]);
    soundEngine.playMenuMove(levels[next]);
  }

  function activate(index: number, firstIndex?: number) {
    if (leaving) return;
    soundEngine.unlock();
    if (index === 3) {
      soundEngine.playMenuAction('open');
      setShowGuide(true);
      return;
    }
    soundEngine.playMenuConfirm();
    const go = index === 0 ? onStart : index === 1 ? () => onStartLocal(firstIndex) : onStartDemo;
    if (intro || reducedMotion()) return go();
    soundEngine.stopTitleMusic();
    setLeaving(true);
    exit.current = window.setTimeout(go, 320);
  }

  function move(direction: number) {
    const next = (selected + direction + options.length) % options.length;
    setSelected(next);
    soundEngine.playMenuMove();
    menu.current?.querySelectorAll('button')[next].focus({ preventScroll: true });
  }

  function closeGuide() {
    soundEngine.playMenuAction('close');
    setShowGuide(false);
  }

  const { pad, status } = useGamepad(action => {
    if (leaving || action === 'disconnect') return;
    resetTimer.current?.();
    if (showGuide) {
      const dialog = document.querySelector('dialog[open]');
      if (action === 'back' || action === 'start') closeGuide();
      else if (action === 'guide') toggleMute();
      else if (dialog instanceof HTMLElement) navigatePanel(dialog, action);
      return;
    }
    soundEngine.startTitleMusic(true);
    setIntro(false);
    if (action === 'up' || action === 'down') move(action === 'up' ? -1 : 1);
    if (action === 'left' || action === 'right') changeLevel(action === 'left' ? -1 : 1);
    if (action === 'confirm' || action === 'start') activate(selected, gamepad.activeIndex);
    if (action === 'guide') toggleMute();
  });

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (leaving || event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return;
      const { code } = event;
      if (code === 'KeyM') {
        event.preventDefault();
        if (!event.repeat) toggleMute();
        return;
      }
      if (showGuide) return;
      soundEngine.startTitleMusic(true);
      setIntro(false);
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'ArrowDown' || code === 'KeyS') {
        event.preventDefault();
        move(code === 'ArrowUp' || code === 'KeyW' ? -1 : 1);
      } else if (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowRight' || code === 'KeyD') {
        event.preventDefault();
        changeLevel(code === 'ArrowLeft' || code === 'KeyA' ? -1 : 1);
      } else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') {
        if (event.target instanceof HTMLButtonElement && !menu.current?.contains(event.target) && !event.repeat) return;
        event.preventDefault();
        if (!event.repeat) activate(selected);
      }
    }
    window.addEventListener('keydown', keyDown);
    return () => window.removeEventListener('keydown', keyDown);
  });

  return (
    <main className="arcade-select overflow-clip" aria-label="GhettoBrawler II"
      onPointerDown={() => {
        if (leaving) return;
        soundEngine.startTitleMusic(true);
        if (intro) setIntro(false);
      }}>
      <div className="arcade-board title-board" data-intro={intro} data-leaving={leaving} inert={leaving}>
        <h1 className="sr-only">GhettoBrawler II</h1>
        <TitleArt />
        <div className="title-controls">
          <div className="title-menu" ref={menu}>
            {options.map((label, i) => (
              <button key={label} type="button" data-selected={i === selected}
                onFocus={() => setSelected(i)}
                onPointerEnter={e => {
                  if (e.pointerType === 'mouse' && selected !== i) {
                    setSelected(i);
                    if (soundEngine.getMusicMode() === 'title') soundEngine.playMenuMove();
                  }
                }}
                onClick={() => activate(i)}>
                <span>{label}</span>
              </button>
            ))}
          </div>
          {selected === 1 ? <div className="title-level">Local match · Two controllers</div> :
          <div className="title-level" role="group" aria-label="CPU difficulty">
            Difficulty
            <button type="button" aria-label="Previous difficulty" onClick={() => changeLevel(-1)}>◀</button>
            <strong aria-live="polite"><span key={difficulty}>{difficulties[difficulty]}</span></strong>
            <button type="button" aria-label="Next difficulty" onClick={() => changeLevel(1)}>▶</button>
          </div>}
          <footer className="title-footer">
            <span><kbd><ArrowUp /></kbd><kbd><ArrowDown /></kbd> Select</span>
            <span><kbd>{pad?.confirm ?? 'Enter'}</kbd> Confirm</span>
            <button type="button" aria-pressed={muted} aria-label={muted ? 'Unmute audio' : 'Mute audio'} onClick={toggleMute}>
              <kbd>{pad?.guide ?? 'M'}</kbd> {muted && <VolumeX />} {muted ? 'Muted' : 'Audio'}
            </button>
            <span className="pad-status" data-ready={!!pad} role="status">
              <Gamepad2 /> {pad ? `${status} connected` : status === 'unavailable'
                ? 'Gamepad unavailable' : 'Press a controller button'}
            </span>
          </footer>
        </div>
        {import.meta.env.DEV && onOpenRigInspector && (
          <button className="absolute top-1 left-1 bg-slate-950/80 px-2 py-1 text-xs" onClick={onOpenRigInspector}>
            Rig & Likeness
          </button>
        )}
      </div>
      {showGuide && <GuideDialog close={closeGuide} status={status} />}
    </main>
  );
}
