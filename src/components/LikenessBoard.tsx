import { useEffect, useRef, useState } from 'react';
import { CHARACTER_ORDER, CHARACTERS } from '../game/characters';
import { renderCharacterInspectorFrame } from '../game/sprites/characterArtist';
import {
  ALL_ANIMATION_IDS,
  animationFor,
  frameTicks,
} from '../game/sprites/spriteMetadata';
import { spriteRegistry } from '../game/sprites/spriteRegistry';
import { AnimationId, CharacterId } from '../game/types';

const TARGET_URL: Record<CharacterId, string> = {
  soy: '/assets/aistudio/portrait_7a2923e8.png',
  damian: CHARACTERS.damian.portraitUrl,
  dylan: '/assets/likeness/dylan.jpg',
  lorena: '/assets/likeness/lorena.jpg',
};

const ACTION_FRAME: Record<CharacterId, { anim: AnimationId; frame: number; label: string }> = {
  soy: { anim: 'attack1L', frame: 1, label: 'Jab' },
  damian: { anim: 'special1', frame: 2, label: 'Barge' },
  dylan: { anim: 'attack2M', frame: 2, label: 'Kick' },
  lorena: { anim: 'attack2L', frame: 2, label: 'Kick' },
};

const ANIMATION_GROUPS: ReadonlyArray<{ label: string; ids: ReadonlyArray<AnimationId> }> = [
  {
    label: 'Movement',
    ids: [
      'idle',
      'turnaround',
      'walkForward',
      'walkBackward',
      'crouchDown',
      'crouchIdle',
      'crouchUp',
      'neutralJump',
      'forwardJump',
      'backwardJump',
      'jumpAscent',
      'jumpApex',
      'jumpDescent',
      'jumpLand',
      'backwardJumpLand',
      'wallJump',
    ],
  },
  {
    label: 'Standing Attacks',
    ids: [
      'attack1L',
      'forwardAttack1L',
      'attack1M',
      'attack1H',
      'forwardAttack1H',
      'attack2L',
      'forwardAttack2L',
      'attack2M',
      'forwardAttack2M',
      'attack2H',
      'forwardAttack2H',
    ],
  },
  {
    label: 'Close Attacks',
    ids: [
      'ryu_close_a1L',
      'ryu_close_a1M',
      'ryu_close_a1H',
      'ryu_close_a2L',
      'ryu_close_a2M',
      'ryu_close_a2H',
    ],
  },
  {
    label: 'Crouch & Air',
    ids: [
      'crouchAttack1',
      'crouchAttack1M',
      'crouchAttack1H',
      'crouchAttack2L',
      'crouchAttack2M',
      'crouchAttack2',
      'airAttack1',
      'airAttack1M',
      'airAttack1H',
      'forwardAirAttack1',
      'forwardAirAttack1M',
      'forwardAirAttack1H',
      'siberianSplash',
      'jumpHeadbutt',
      'kneeDrop',
      'airAttack2',
      'airAttack2M',
      'airAttack2H',
      'forwardAirAttack2',
      'forwardAirAttack2M',
      'forwardAirAttack2H',
      'stompKick',
      'ryu_crouch_a1L',
      'ryu_crouch_a1M',
      'ryu_crouch_a1H',
      'ryu_crouch_a2L',
      'ryu_crouch_a2M',
      'ryu_crouch_a2H',
      'ryu_neutral_a1L',
      'ryu_neutral_a1M',
      'ryu_neutral_a1H',
      'ryu_neutral_a2L',
      'ryu_neutral_a2M',
      'ryu_neutral_a2H',
      'ryu_jump_a1L',
      'ryu_jump_a1M',
      'ryu_jump_a1H',
      'ryu_jump_a2L',
      'ryu_jump_a2M',
      'ryu_jump_a2H',
    ],
  },
  {
    label: 'Specials & Defense',
    ids: [
      'special1', 'special2', 'special3', 'spinningLariat', 'spinningClothesline',
      'biteGrab', 'suplex', 'faceGrab', 'chestGrab', 'grounder',
      'atomicDrop', 'aerialShoulderToss', 'doubleRussianSuplex',
      'shoulderThrow', 'airBodyToss', 'hipThrow', 'blockStand', 'blockCrouch', 'hitstun',
      'closeAbdomenHit', 'closeHeadHit', 'crouchingHit', 'knockdown', 'wakeup',
    ],
  },
  {
    label: 'Match Flow',
    ids: ['intro', 'knockout', 'victory', 'victory2', 'victoryIntro', 'victoryAction', 'victoryHold', 'defeat'],
  },
];

const ZOOM_LEVELS = [1, 2, 3, 4] as const;

function FrameCanvas({
  charId,
  anim,
  frame,
}: {
  charId: CharacterId;
  anim: AnimationId;
  frame: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    spriteRegistry.blitSpriteFrame(canvas, charId, anim, frame);
  }, [anim, charId, frame]);

  return (
    <canvas
      ref={ref}
      className="h-[132px] w-auto bg-[#141821] border border-slate-800 rounded-md"
      aria-label={`${CHARACTERS[charId].name} ${anim} frame ${frame}`}
    />
  );
}

function InspectorThumbCanvas({
  charId,
  anim,
  frame,
  showRigOverlay,
}: {
  charId: CharacterId;
  anim: AnimationId;
  frame: number;
  showRigOverlay: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    renderCharacterInspectorFrame(canvas, charId, anim, frame, showRigOverlay, 1);
  }, [anim, charId, frame, showRigOverlay]);

  return (
    <canvas
      ref={ref}
      className="h-[72px] w-auto block"
      aria-label={`${CHARACTERS[charId].name} ${anim} thumbnail ${frame + 1}`}
    />
  );
}

export function LikenessBoard({ onBackToGame }: { onBackToGame?: () => void }) {
  const [selectedChar, setSelectedChar] = useState<CharacterId>('soy');
  const [selectedAnim, setSelectedAnim] = useState<AnimationId>('idle');
  const [frameIdx, setFrameIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showRigOverlay, setShowRigOverlay] = useState(false);
  const [zoom, setZoom] = useState<number>(3);

  const inspectorCanvasRef = useRef<HTMLCanvasElement>(null);
  const meta = animationFor(selectedChar, selectedAnim);
  const clampedFrame = Math.max(0, Math.min(meta.frameCount - 1, frameIdx));
  const duration = frameTicks(meta, clampedFrame);

  const handleSelectAnim = (nextAnim: AnimationId) => {
    setSelectedAnim(nextAnim);
    setFrameIdx(0);
  };

  useEffect(() => {
    if (!isPlaying) return;
    const frameIntervalMs = (duration / 60) * 1000;
    let rafId = 0;
    let lastTick = performance.now();

    const step = (now: number) => {
      if (now - lastTick >= frameIntervalMs) {
        const steps = Math.max(1, Math.floor((now - lastTick) / frameIntervalMs));
        lastTick += steps * frameIntervalMs;
        setFrameIdx((prev) => {
          const next = prev + steps;
          if (meta.loop) return next % meta.frameCount;
          return next >= meta.frameCount ? 0 : next;
        });
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, selectedChar, selectedAnim, meta.frameCount, duration, meta.loop]);

  useEffect(() => {
    const canvas = inspectorCanvasRef.current;
    if (!canvas) return;
    renderCharacterInspectorFrame(canvas, selectedChar, selectedAnim, clampedFrame, showRigOverlay, 3);
  }, [clampedFrame, selectedAnim, selectedChar, showRigOverlay]);

  const isAnimVisible = (charId: CharacterId, id: AnimationId) => {
    if (id === 'knockout' || id === 'victory2' || id === 'spinningLariat' ||
        id === 'spinningClothesline' || id === 'biteGrab' || id === 'suplex' || id === 'faceGrab' ||
        id === 'chestGrab' || id === 'grounder' || id === 'atomicDrop' ||
        id === 'aerialShoulderToss' || id === 'doubleRussianSuplex' || id === 'forwardAttack2L' ||
        id === 'siberianSplash' || id === 'jumpHeadbutt' || id === 'kneeDrop') {
      return charId === 'damian';
    }
    if ((id === 'crouchAttack1M' || id === 'crouchAttack1H') && charId !== 'dylan' && charId !== 'damian') return false;
    if ((id === 'airAttack1M' || id === 'airAttack1H') && charId !== 'dylan' && charId !== 'damian') return false;
    if (id === 'forwardAirAttack1M') return charId === 'dylan';
    if (id === 'forwardAirAttack1H') return charId === 'dylan' || charId === 'damian';
    if (id === 'airAttack2M' && charId !== 'dylan' && charId !== 'damian') return false;
    if (id === 'forwardAirAttack2M' && charId !== 'dylan') return false;
    if (id.startsWith('ryu_') && charId !== 'soy') return false;
    if (id === 'turnaround' && charId !== 'soy' && charId !== 'lorena') return false;
    if (id === 'hipThrow' && charId !== 'soy' && charId !== 'dylan') return false;
    if (id === 'hitstun' && charId === 'lorena') return false;
    if ((id === 'closeAbdomenHit' || id === 'closeHeadHit') && charId === 'damian') return true;
    if ((id === 'closeAbdomenHit' || id === 'closeHeadHit' || id === 'crouchingHit') &&
        charId !== 'soy' && charId !== 'lorena' && charId !== 'dylan') return false;
    if ((id === 'backwardJump' || id === 'backwardJumpLand') && charId !== 'lorena') return false;
    if (id === 'airBodyToss' && charId !== 'lorena' && charId !== 'dylan') return false;
    if (
      charId === 'soy' &&
      (id.startsWith('forwardAttack') ||
        id.startsWith('crouchAttack') ||
        id.startsWith('airAttack') ||
        id.startsWith('forwardAirAttack') ||
        id === 'stompKick' ||
        id === 'wallJump')
    ) {
      return false;
    }
    if (charId === 'lorena' && (id === 'jumpAscent' || id === 'jumpApex' || id === 'jumpDescent')) {
      return false;
    }
    return true;
  };

  const ungroupedAnims = ALL_ANIMATION_IDS.filter(
    (id) => isAnimVisible(selectedChar, id) && !ANIMATION_GROUPS.some((group) => group.ids.includes(id))
  );

  const char = CHARACTERS[selectedChar];
  const displayWidth = meta.frameWidth * zoom;
  const displayHeight = meta.frameHeight * zoom;

  return (
    <div className="min-h-screen w-full bg-[#0B0D12] text-slate-100 px-4 py-4">
      <div className="max-w-[1600px] mx-auto space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-3">
          <div>
            <h1 className="font-display font-extrabold text-3xl tracking-wide text-white">
              Rig & Likeness Inspector
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Frame-by-frame modular bone rig alignment, joint pivot verification, and portrait likeness review.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Select fighter">
              {CHARACTER_ORDER.map((id) => {
                const active = id === selectedChar;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setSelectedChar(id);
                      if (!isAnimVisible(id, selectedAnim)) {
                        setSelectedAnim('idle');
                        setFrameIdx(0);
                      }
                    }}
                    className={`px-3 py-1.5 text-sm font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-[#141821] text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    {CHARACTERS[id].name}
                  </button>
                );
              })}
            </div>
            {onBackToGame && (
              <button
                type="button"
                onClick={onBackToGame}
                className="px-3 py-1.5 text-sm font-semibold rounded-md bg-[#141821] hover:bg-[#1C2230] border border-slate-700 text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Back to Game
              </button>
            )}
          </div>
        </header>

        <section className="bg-[#141821] border border-slate-800 rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2 className="font-display text-2xl font-bold text-amber-400 tracking-wide">
                {char.name}
              </h2>
              <span className="text-sm text-slate-400">{char.title}</span>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                · {selectedAnim} · Frame {clampedFrame + 1}/{meta.frameCount} · {duration}t/f (60Hz) ·{' '}
                {meta.loop ? 'Loop' : 'Once'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setFrameIdx((clampedFrame - 1 + meta.frameCount) % meta.frameCount);
                  }}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-[#0B0D12] border border-slate-700 text-slate-200 hover:border-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                    isPlaying
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-[#0B0D12] text-slate-200 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {isPlaying ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setFrameIdx((clampedFrame + 1) % meta.frameCount);
                  }}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-[#0B0D12] border border-slate-700 text-slate-200 hover:border-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Next
                </button>
              </div>

              <div className="flex items-center gap-1" role="group" aria-label="Inspector zoom">
                {ZOOM_LEVELS.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setZoom(level)}
                    className={`px-2 py-1.5 text-xs font-mono font-semibold rounded-md border tabular-nums whitespace-nowrap shrink-0 cursor-pointer ${
                      zoom === level
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-[#0B0D12] text-slate-300 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {level}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowRigOverlay((v) => !v)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                  showRigOverlay
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/60'
                    : 'bg-[#0B0D12] text-slate-300 border-slate-700 hover:border-slate-500'
                }`}
              >
                Bone Overlay: {showRigOverlay ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_220px] gap-4 items-start">
            <aside className="bg-[#0B0D12] border border-slate-800 rounded-md p-3 space-y-3 max-h-[660px] overflow-y-auto">
              {ANIMATION_GROUPS.map((group) => {
                const visibleIds = group.ids.filter((id) => isAnimVisible(selectedChar, id));
                if (visibleIds.length === 0) return null;
                return (
                <div key={group.label} className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {group.label}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {visibleIds.map((id) => {
                      const active = id === selectedAnim;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleSelectAnim(id)}
                          className={`px-2 py-1 text-left text-xs font-mono rounded border truncate cursor-pointer ${
                            active
                              ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold'
                              : 'bg-[#141821] text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                          }`}
                          title={id}
                        >
                          {id}
                        </button>
                      );
                    })}
                  </div>
                </div>
                );
              })}
              {ungroupedAnims.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Other
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {ungroupedAnims.map((id) => {
                      const active = id === selectedAnim;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleSelectAnim(id)}
                          className={`px-2 py-1 text-left text-xs font-mono rounded border truncate cursor-pointer ${
                            active
                              ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold'
                              : 'bg-[#141821] text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                          }`}
                        >
                          {id}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </aside>

            <div className="space-y-3 min-w-0">
              <div className="bg-[#0B0D12] border border-slate-800 rounded-md p-3 overflow-auto flex items-center justify-center min-h-[420px] max-h-[640px]">
                <canvas
                  ref={inspectorCanvasRef}
                  style={{ width: `${displayWidth}px`, height: `${displayHeight}px` }}
                  className="block shrink-0 bg-[#10141D] border border-slate-800/80 rounded"
                  aria-label={`${char.name} rig inspector ${selectedAnim} frame ${clampedFrame + 1}`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 bg-[#0B0D12] border border-slate-800 rounded-md px-3 py-2">
                <label className="text-xs font-semibold text-slate-300 whitespace-nowrap shrink-0" htmlFor="frame-scrubber">
                  Frame Scrubber
                </label>
                <input
                  id="frame-scrubber"
                  type="range"
                  min={0}
                  max={Math.max(0, meta.frameCount - 1)}
                  step={1}
                  value={clampedFrame}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setFrameIdx(Number(e.target.value));
                  }}
                  className="flex-1 min-w-[140px] accent-amber-400 cursor-pointer"
                />
                <span className="text-xs font-mono text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                  {clampedFrame + 1} / {meta.frameCount}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-sm bg-sky-400" />
                  Near limbs
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-sm bg-amber-400" />
                  Far limbs
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                  Spine & head
                </span>
                <span className="text-slate-500">· Dashed lines mark ground datum & center pivot</span>
              </div>
            </div>

            <aside className="bg-[#0B0D12] border border-slate-800 rounded-md p-3 space-y-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Likeness Reference
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                <figure className="space-y-1">
                  <img
                    src={char.portraitUrl}
                    alt={`${char.name} portrait`}
                    className="w-full h-28 object-contain bg-black border border-slate-800 rounded"
                  />
                  <figcaption className="text-[11px] text-slate-500">Portrait</figcaption>
                </figure>
                <figure className="space-y-1">
                  <img
                    src={TARGET_URL[selectedChar]}
                    alt={`${char.name} sprite target`}
                    className="w-full h-28 object-contain bg-black border border-slate-800 rounded"
                  />
                  <figcaption className="text-[11px] text-slate-500">Target Sheet</figcaption>
                </figure>
              </div>

              <div className="border-t border-slate-800 pt-2.5 space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  All Frames ({meta.frameCount})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: meta.frameCount }, (_, i) => {
                    const active = i === clampedFrame;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setFrameIdx(i);
                        }}
                        className={`p-0.5 rounded border bg-[#141821] cursor-pointer ${
                          active
                            ? 'border-amber-400 ring-1 ring-amber-400/60'
                            : 'border-slate-800 hover:border-slate-600'
                        }`}
                        title={`Jump to frame ${i + 1}`}
                      >
                        <InspectorThumbCanvas
                          charId={selectedChar}
                          anim={selectedAnim}
                          frame={i}
                          showRigOverlay={showRigOverlay}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>
          </div>
        </section>

        <section className="space-y-4">
          <div className="border-b border-slate-800 pb-2">
            <h2 className="font-display font-bold text-xl tracking-wide text-white">
              Roster Likeness Strip
            </h2>
          </div>
          {CHARACTER_ORDER.map((id) => {
            const rosterChar = CHARACTERS[id];
            const action = ACTION_FRAME[id];
            return (
              <div key={id} className="space-y-2">
                <h3 className="font-display text-lg text-amber-400">
                  {rosterChar.name}
                  <span className="ml-3 text-sm font-sans text-slate-400">{rosterChar.title}</span>
                </h3>
                <div className="flex flex-nowrap items-end gap-2 overflow-x-auto">
                  <figure className="space-y-1">
                    <img
                      src={rosterChar.portraitUrl}
                      alt={`${rosterChar.name} portrait`}
                      className="h-[132px] w-auto bg-black border border-slate-800 rounded-md"
                    />
                    <figcaption className="text-xs text-slate-500">Portrait</figcaption>
                  </figure>
                  <figure className="space-y-1">
                    <img
                      src={TARGET_URL[id]}
                      alt={`${rosterChar.name} sprite target`}
                      className="h-[132px] w-auto bg-black border border-slate-800 rounded-md"
                    />
                    <figcaption className="text-xs text-slate-500">Target</figcaption>
                  </figure>
                  <figure className="space-y-1">
                    <FrameCanvas charId={id} anim="idle" frame={0} />
                    <figcaption className="text-xs text-slate-500">Idle</figcaption>
                  </figure>
                  <figure className="space-y-1">
                    <FrameCanvas charId={id} anim="crouchIdle" frame={0} />
                    <figcaption className="text-xs text-slate-500">Crouch</figcaption>
                  </figure>
                  <figure className="space-y-1">
                    <FrameCanvas charId={id} anim={action.anim} frame={action.frame} />
                    <figcaption className="text-xs text-slate-500">{action.label}</figcaption>
                  </figure>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}

export function likenessBoardRequested(): boolean {
  if (!import.meta.env.DEV) return false;
  return new URLSearchParams(window.location.search).has('likeness');
}
