import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { soundEngine } from '../game/audio/soundEngine';
import { CHARACTERS } from '../game/characters';
import { STAGE_WIDTH } from '../game/engine/constants';
import { drawArenaBackground, drawArenaForeground } from '../game/rendering/arenas';
import type { CharacterId } from '../game/types';
import {
  arenaInfo, arenaPreview, availableArenas, moveStageCursor, pickRandomArena, STAGE_GRID,
  venueReady, type ArenaId, type StageChoice, type VenueAvailability,
} from '../game/venues';
import './ArcadeSelect.css';
import './StageSelect.css';

interface StageSelectProps {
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

// Start on the landmarks and tilt down toward each crowd in game coordinates.
const previewCrop: Record<ArenaId, [top: number, travel: number]> = {
  soy: [76, 36], damian: [62, 44], dylan: [113, 48], lorena: [65, 25],
  lantern: [38, 58], roller: [69, 43], detroit: [78, 28],
};

function LivePreview({ arena }: { arena: ArenaId }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const surface = canvas.current!;
    const ctx = surface.getContext('2d');
    if (!ctx) return;
    const start = performance.now();
    const still = reducedMotion();
    const [top, travel] = previewCrop[arena];
    let request = 0;
    let previous = -1;
    const draw = (now: number) => {
      if (!still) request = requestAnimationFrame(draw);
      // Render at 30 fps, keeping the arena animations on their native 60 Hz clock.
      const tick = Math.max(0, Math.floor((now - start) * 0.03));
      if (tick === previous) return;
      previous = tick;
      const frame = 104 + tick * 2;
      const pan = 13 * Math.sin(tick / 110);
      const zoom = 1.045 + 0.012 * Math.sin(tick / 90);
      const scale = surface.width / STAGE_WIDTH * zoom;
      const crop = top + travel * (1 - Math.cos(tick / 95)) / 2;
      const remaining = 75 - (tick / 30) % 45;
      ctx.save();
      ctx.setTransform(scale, 0, 0, scale, surface.width / 2 - (STAGE_WIDTH / 2 + pan) * scale, -crop * scale);
      drawArenaBackground(ctx, arena, pan, frame, remaining, 0, undefined, zoom);
      drawArenaForeground(ctx, arena, pan, frame, remaining);
      ctx.restore();
    };
    draw(start);
    return () => cancelAnimationFrame(request);
  }, [arena]);

  return <canvas ref={canvas} width={1256} height={414} aria-hidden="true" />;
}

function Portrait({ id, side }: { id: CharacterId; side: 'P1' | 'CPU' }) {
  return (
    <div className="stage-fighter" data-side={side} data-fighter={id}>
      <div className="stage-portrait"><img alt="" src={CHARACTERS[id].portraitUrl} /></div>
      <div className="stage-nameplate">
        <span>{side}</span>
        <strong>{CHARACTERS[id].name}</strong>
      </div>
    </div>
  );
}

export function StageSelect({
  playerChar, cpuChar, initialArena, assetsReady, availability, onBack, onConfirm,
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
    soundEngine.playMenuMove();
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
        soundEngine.playMenuMove();
        timer.current = window.setTimeout(advance, 50 + 100 / steps);
      } else if (confirmAfter) {
        lock(result);
      } else {
        soundEngine.playMenuConfirm();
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

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const direction = directions[event.code as keyof typeof directions];
      if (direction) {
        event.preventDefault();
        if (busy) return;
        const columns = getComputedStyle(grid.current!).gridTemplateColumns.split(' ').length;
        const next = moveStageCursor(choice, direction, columns, availability);
        select(next);
        grid.current!.querySelector<HTMLButtonElement>(`[data-id="${next}"]`)?.focus();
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
      <div className="arcade-board stage-board" data-phase={phase}>
        <div className="stage-window">
          <div className="stage-scene">
            {choice === 'random' ? (
              <span className="stage-mystery" aria-hidden="true">?</span>
            ) : !assetsReady || phase === 'spin' ? (
              <img src={arenaPreview(choice)} alt="" />
            ) : (
              <LivePreview arena={choice} />
            )}
          </div>
          <div className="stage-caption" aria-live={phase === 'spin' ? 'off' : 'polite'}>
            <h1>{info?.arenaName ?? 'Random Stage'}</h1>
            <p>{info?.arenaSubtitle.replace(' · ', '   /   ') ?? 'Confirm to roll'}</p>
          </div>
        </div>
        <Portrait side="P1" id={playerChar} />
        <Portrait side="CPU" id={cpuChar} />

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
            <kbd>Esc</kbd> Back
          </button>
          <span className="arcade-arrows stage-move">
            {[ArrowLeft, ArrowUp, ArrowDown, ArrowRight].map((Icon, i) =>
              <kbd key={i}><Icon aria-hidden="true" /></kbd>)}
            Move
          </span>
          <button type="button" disabled={busy} onClick={() => shuffle(false)}>
            <kbd>R</kbd> Random Stage
          </button>
          <button type="button" disabled={busy} onClick={confirm}>
            <kbd>Enter</kbd> Confirm Stage
          </button>
        </footer>
      </div>
    </main>
  );
}
