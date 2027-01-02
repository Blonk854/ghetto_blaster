import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, VolumeX, X } from 'lucide-react';
import { soundEngine } from '../game/audio/soundEngine';
import type { Difficulty } from '../game/types';
import { ControlsReference } from './ControlsReference';
import { TitleArt } from './TitleArt';
import { VolumeControls } from './VolumeControls';
import './ArcadeSelect.css';
import './TitleScreen.css';

interface TitleScreenProps {
  difficulty: Difficulty;
  onChangeDifficulty: (d: Difficulty) => void;
  onStart: () => void;
  onStartDemo: () => void;
  onAttract?: () => void;
  onOpenRigInspector?: () => void;
}

const difficulties = { easy: 'Easy', medium: 'Normal', hard: 'Hard' };
const levels = Object.keys(difficulties) as Difficulty[];
const options = ['Start Game', 'Demo Mode', 'Controls & Audio'];
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Guide({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  return (
    <dialog className="fighter-guide" aria-labelledby="title-help" ref={ref} onCancel={close}
      onClick={e => { if (e.target === ref.current) close(); }}>
      <div className="p-5 md:p-8 space-y-5">
        <div className="flex justify-between items-center">
          <h2 id="title-help" className="font-display text-3xl font-extrabold uppercase italic">Controls & Audio</h2>
          <button type="button" className="flex gap-2 p-2 cursor-pointer hover:text-amber-300" onClick={close}>
            Esc <X aria-label="Close" />
          </button>
        </div>
        <ControlsReference />
        <VolumeControls />
      </div>
    </dialog>
  );
}

// A background tab, an open guide or an unfinished asset load never launches a match.
function useAttract(onAttract?: () => void) {
  useEffect(() => {
    if (!onAttract) return;
    let timer: number;
    const reset = () => {
      window.clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(onAttract, 30000);
    };
    const events = ['keydown', 'pointerdown', 'pointermove', 'wheel', 'focusin'];
    reset();
    for (const type of events) window.addEventListener(type, reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      window.clearTimeout(timer);
      for (const type of events) window.removeEventListener(type, reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [onAttract]);
}

export function TitleScreen({
  difficulty, onChangeDifficulty, onStart, onStartDemo, onAttract, onOpenRigInspector,
}: TitleScreenProps) {
  const [selected, setSelected] = useState(0);
  const [showGuide, setShowGuide] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [intro, setIntro] = useState(() => !reducedMotion());
  const [leaving, setLeaving] = useState(false);
  const exit = useRef<number>(undefined);
  const menu = useRef<HTMLDivElement>(null);
  useAttract(showGuide || leaving ? undefined : onAttract);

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
    const next = (levels.indexOf(difficulty) + delta + levels.length) % levels.length;
    onChangeDifficulty(levels[next]);
    soundEngine.playMenuMove(levels[next]);
  }

  function activate(index: number) {
    if (leaving) return;
    soundEngine.unlock();
    if (index === 2) {
      soundEngine.playMenuAction('open');
      setShowGuide(true);
      return;
    }
    soundEngine.playMenuConfirm();
    const go = index === 0 ? onStart : onStartDemo;
    if (intro || reducedMotion()) return go();
    soundEngine.stopTitleMusic();
    setLeaving(true);
    exit.current = window.setTimeout(go, 320);
  }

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
        const direction = code === 'ArrowUp' || code === 'KeyW' ? -1 : 1;
        const next = (selected + direction + options.length) % options.length;
        setSelected(next);
        soundEngine.playMenuMove();
        menu.current?.querySelectorAll('button')[next].focus({ preventScroll: true });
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
          <div className="title-level" role="group" aria-label="CPU difficulty">
            Difficulty
            <button type="button" aria-label="Previous difficulty" onClick={() => changeLevel(-1)}>◀</button>
            <strong aria-live="polite"><span key={difficulty}>{difficulties[difficulty]}</span></strong>
            <button type="button" aria-label="Next difficulty" onClick={() => changeLevel(1)}>▶</button>
          </div>
          <footer className="title-footer">
            <span><kbd><ArrowUp /></kbd><kbd><ArrowDown /></kbd> Select</span>
            <span><kbd>Enter</kbd> Confirm</span>
            <button type="button" aria-pressed={muted} aria-label={muted ? 'Unmute audio' : 'Mute audio'} onClick={toggleMute}>
              <kbd>M</kbd> {muted && <VolumeX />} {muted ? 'Muted' : 'Audio'}
            </button>
          </footer>
        </div>
        {import.meta.env.DEV && onOpenRigInspector && (
          <button className="absolute top-1 left-1 bg-slate-950/80 px-2 py-1 text-xs" onClick={onOpenRigInspector}>
            Rig & Likeness
          </button>
        )}
      </div>
      {showGuide && <Guide close={() => { soundEngine.playMenuAction('close'); setShowGuide(false); }} />}
    </main>
  );
}
