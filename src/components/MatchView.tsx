import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { soundEngine } from '../game/audio/soundEngine';
import { CHARACTERS } from '../game/characters';
import {
  createMatchCamera,
  MatchCameraState,
  resetMatchCamera,
  stepMatchCamera,
} from '../game/engine/camera';
import { MATCH_OVER_WINNER_FRAMES } from '../game/engine/constants';
import { CpuController } from '../game/engine/cpu';
import { KeyboardInputManager } from '../game/engine/inputs';
import { screenShake } from '../game/engine/screenShake';
import {
  createMatchState,
  getMatchTimeScale,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  stepMatch,
  tickMatchSlowMo,
} from '../game/engine/simulation';
import { renderMatchScene } from '../game/rendering/matchRenderer';
import { CharacterId, Difficulty, MatchResultSummary, MatchState } from '../game/types';
import { arenaInfo, isBonusArena, type ArenaId } from '../game/venues';
import { ControlsReference } from './ControlsReference';
import { VolumeControls } from './VolumeControls';

interface MatchViewProps {
  playerChar: CharacterId;
  cpuChar: CharacterId;
  arena: ArenaId;
  difficulty: Difficulty;
  mode?: 'versus' | 'demo' | 'attract';
  onMatchComplete: (summary: MatchResultSummary) => void;
  onExitToSelect: () => void;
  onSkipDemoMatch?: () => void;
  onExitDemoToTitle?: () => void;
}

const FIXED_DT = 1000 / 60;
const MAX_ACCUM_STEPS = 5;

export function MatchView({
  playerChar,
  cpuChar,
  arena,
  difficulty,
  mode = 'versus',
  onMatchComplete,
  onExitToSelect,
  onSkipDemoMatch,
  onExitDemoToTitle,
}: MatchViewProps) {
  const isDemo = mode !== 'versus';
  const attract = mode === 'attract';
  const musicStage = isBonusArena(arena) ? cpuChar : arena;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputMgrRef = useRef<KeyboardInputManager | null>(null);
  const cpu1Ref = useRef<CpuController>(new CpuController(0));
  const cpuRef = useRef<CpuController>(new CpuController(1));
  const matchRef = useRef<MatchState>(createMatchState(playerChar, cpuChar, difficulty, isDemo));
  const cameraRef = useRef<MatchCameraState>(createMatchCamera(matchRef.current));
  const pausedRef = useRef(false);
  const completedRef = useRef(false);
  const winTransitionedRef = useRef(false);

  const [paused, setPaused] = useState(false);

  const setPauseState = useCallback(
    (nextPaused: boolean) => {
      pausedRef.current = nextPaused;
      setPaused(nextPaused);
      inputMgrRef.current?.setGameplayFocus(!nextPaused && !isDemo);
      if (nextPaused) {
        inputMgrRef.current?.clearAll();
        soundEngine.pauseBattleMusic();
        soundEngine.stopAnnouncer();
        soundEngine.playMenuAction('pause');
      } else {
        soundEngine.unlock();
        soundEngine.playMenuAction('resume');
        if (!winTransitionedRef.current) {
          soundEngine.resumeBattleMusic(musicStage);
        }
      }
    },
    [musicStage, isDemo]
  );

  const handleRestartMatch = useCallback(() => {
    soundEngine.unlock();
    soundEngine.stopAnnouncer();
    soundEngine.playMenuAction('restart');
    const seed = Date.now() & 0xffff;
    matchRef.current = createMatchState(playerChar, cpuChar, difficulty, isDemo);
    resetMatchCamera(cameraRef.current, matchRef.current);
    cpu1Ref.current.reset(seed ^ 0x517cc1b7);
    cpuRef.current.reset(seed);
    completedRef.current = false;
    winTransitionedRef.current = false;
    pausedRef.current = false;
    setPaused(false);
    inputMgrRef.current?.setGameplayFocus(!isDemo);
    soundEngine.startBattleMusic(musicStage, { forceNewTrack: true });
    soundEngine.startStageAmbience(arena);
  }, [arena, cpuChar, difficulty, isDemo, musicStage, playerChar]);

  useEffect(() => {
    if (attract && onExitDemoToTitle) {
      // The first input belongs to the cabinet, never to the incoming menu.
      function dismiss(event: Event) {
        if (event.cancelable) event.preventDefault();
        event.stopPropagation();
        onExitDemoToTitle?.();
      }
      const events = ['keydown', 'pointerdown', 'pointermove', 'wheel'];
      for (const type of events) window.addEventListener(type, dismiss, { capture: true, passive: false });
      document.addEventListener('visibilitychange', onExitDemoToTitle);
      const timer = window.setTimeout(onExitDemoToTitle, 24000);
      return () => {
        for (const type of events) window.removeEventListener(type, dismiss, true);
        document.removeEventListener('visibilitychange', onExitDemoToTitle);
        window.clearTimeout(timer);
      };
    }
    if (!isDemo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' && !pausedRef.current && !completedRef.current) {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playMenuConfirm();
        soundEngine.stopAllMusic();
        soundEngine.stopAnnouncer();
        onExitToSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [attract, isDemo, onExitDemoToTitle, onExitToSelect]);

  useEffect(() => {
    const seed = Date.now() & 0xffff;
    matchRef.current = createMatchState(playerChar, cpuChar, difficulty, isDemo);
    resetMatchCamera(cameraRef.current, matchRef.current);
    cpu1Ref.current.reset(seed ^ 0x517cc1b7);
    cpuRef.current.reset(seed);
    completedRef.current = false;
    winTransitionedRef.current = false;

    const mgr = new KeyboardInputManager();
    inputMgrRef.current = mgr;
    const detach = mgr.attach(() => {
      if (!attract && !completedRef.current) {
        setPauseState(!pausedRef.current);
      }
    });
    mgr.setGameplayFocus(!isDemo);

    // Before the first user gesture, avoid queuing a whole demo's cues on
    // a suspended AudioContext that could resume when the user returns.
    const audible = !attract || navigator.userActivation?.hasBeenActive;
    if (audible) {
      soundEngine.unlock();
      soundEngine.startBattleMusic(musicStage, { forceNewTrack: true });
      soundEngine.startStageAmbience(arena);
    }

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d');
    let paintedMatch: MatchState | undefined;
    let paintedMotion: boolean;
    const invalidate = () => { paintedMatch = undefined; };
    canvas.addEventListener('contextrestored', invalidate);
    let cameraAccumulator = 0;
    let postMatchTicks = 0;

    const frame = (now: number) => {
      const elapsed = Math.min(now - lastTime, MAX_ACCUM_STEPS * FIXED_DT);
      lastTime = now;
      let advanced = false;

      if (!pausedRef.current) {
        const timeScale = getMatchTimeScale(matchRef.current);

        // During slow-motion final blows, keep camera zoom/pan updating smoothly at 60Hz
        if (timeScale < 1) {
          cameraAccumulator += elapsed;
          let camSteps = 0;
          while (cameraAccumulator >= FIXED_DT && camSteps < MAX_ACCUM_STEPS) {
            tickMatchSlowMo(matchRef.current);
            stepMatchCamera(cameraRef.current, matchRef.current);
            advanced = true;
            cameraAccumulator -= FIXED_DT;
            camSteps += 1;
          }
        } else {
          cameraAccumulator = 0;
        }

        accumulator += elapsed * timeScale;
        let steps = 0;
        while (accumulator >= FIXED_DT && steps < MAX_ACCUM_STEPS) {
          const p1In = isDemo
            ? cpu1Ref.current.sampleInput(matchRef.current)
            : mgr.sample();
          const p2In = cpuRef.current.sampleInput(matchRef.current);
          stepMatch(matchRef.current, p1In, p2In);
          advanced = true;
          if (timeScale >= 1) {
            stepMatchCamera(cameraRef.current, matchRef.current);
          }

          if (audible) {
            soundEngine.playMatchCues(matchRef.current, cameraRef.current);
            soundEngine.updateStageAmbience(matchRef.current);
          }

          if (matchRef.current.phase === 'MATCH_OVER' && !completedRef.current) {
            if (audible && !winTransitionedRef.current) {
              winTransitionedRef.current = true;
              soundEngine.transitionToVictoryMusic(
                cpuChar,
                matchRef.current.winnerSlot ?? 'DRAW'
              );
            }
            postMatchTicks += 1;
            if (postMatchTicks >= MATCH_OVER_WINNER_FRAMES) {
              completedRef.current = true;
              const st = matchRef.current;
              mgr.setGameplayFocus(false);
              onMatchComplete({
                winner: st.winnerSlot ?? 'DRAW',
                p1Char: playerChar,
                p2Char: cpuChar,
                p1Rounds: st.p1Rounds,
                p2Rounds: st.p2Rounds,
                difficulty,
                roundHistory: [...st.roundHistory],
                isDemo,
              });
              return;
            }
          } else if (matchRef.current.phase !== 'MATCH_OVER') {
            postMatchTicks = 0;
          }

          accumulator -= FIXED_DT;
          steps += 1;
        }
      }

      if (ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(STAGE_WIDTH * dpr);
        const targetH = Math.round(STAGE_HEIGHT * dpr);
        const resized = canvas.width !== targetW || canvas.height !== targetH;
        if (resized) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        // A display refresh can fall between ticks. Slow motion still has its own camera ticks.
        if (advanced || resized || paintedMatch !== matchRef.current || paintedMotion !== motion.matches) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          renderMatchScene(ctx, matchRef.current, cameraRef.current, arena, motion.matches);
          paintedMatch = matchRef.current;
          paintedMotion = motion.matches;
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('contextrestored', invalidate);
      detach();
      if (audible) soundEngine.stopStageAmbience();
      if (!completedRef.current || attract) soundEngine.stopAnnouncer();
      if (attract || !completedRef.current) {
        soundEngine.stopAllMusic();
      }
      screenShake.reset();
    };
  }, [arena, attract, cpuChar, difficulty, isDemo, musicStage, onMatchComplete, playerChar, setPauseState]);

  const p1Info = CHARACTERS[playerChar];
  const cpuInfo = CHARACTERS[cpuChar];

  if (attract) {
    return (
      <main className="arcade-select" aria-label="Attract mode">
        <div className="arcade-board title-attract">
          <canvas ref={canvasRef} width={STAGE_WIDTH} height={STAGE_HEIGHT} className="w-full h-full" />
          <p>Demo <span>·</span> Press any key or tap to return</p>
        </div>
      </main>
    );
  }

  return (
    <div className="h-screen w-screen bg-[#07080C] flex flex-col items-center justify-center overflow-hidden select-none p-2 sm:p-4">
      {/* Top Compact Bezel */}
      <div className="w-full max-w-[1120px] flex items-center justify-between gap-2 px-2 pb-2 text-xs text-slate-400">
        <div className="flex items-center gap-3 truncate">
          <span className="font-display font-bold text-sm text-amber-400 tracking-wide">
            GHETTOBRAWLER II
          </span>
          {isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-sky-300 uppercase tracking-wider">
                Demo: {p1Info.name} vs {cpuInfo.name}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="truncate">{arenaInfo(arena).arenaName}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isDemo && onSkipDemoMatch && (
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playMenuConfirm();
                soundEngine.stopAllMusic();
                soundEngine.stopAnnouncer();
                onSkipDemoMatch();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#19202D] hover:bg-[#232D3F] border border-sky-500/40 rounded-md text-sky-200 font-medium cursor-pointer whitespace-nowrap shrink-0"
            >
              <SkipForward className="w-3.5 h-3.5" />
              Next Match
            </button>
          )}
          {isDemo && (
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playMenuConfirm();
                soundEngine.stopAllMusic();
                soundEngine.stopAnnouncer();
                onExitToSelect();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 rounded-md text-slate-950 font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              Play Now (Enter)
            </button>
          )}
          <button
            type="button"
            onClick={() => setPauseState(!paused)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#141821] hover:bg-[#1C2230] border border-slate-800 rounded-md text-slate-200 font-medium cursor-pointer whitespace-nowrap shrink-0"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {paused ? 'Resume (Esc)' : 'Pause (Esc)'}
          </button>
        </div>
      </div>

      {/* Letterboxed 16:9 Logical 960x540 Canvas Container */}
      <div className="relative w-full max-w-[1120px] flex-1 min-h-0 flex items-center justify-center">
        <div className="relative w-full h-full flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={STAGE_WIDTH}
            height={STAGE_HEIGHT}
            className="max-w-full max-h-full aspect-video bg-black rounded-lg border border-slate-800 shadow-2xl"
          />

          {/* Pause Overlay */}
          {paused && (
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-20 rounded-lg">
              <div className="pause-panel w-full max-w-2xl max-h-full overflow-y-auto bg-[#141821] border border-slate-700 rounded-xl p-6 space-y-6 shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <h2 className="font-display font-extrabold text-3xl text-white leading-none">
                      {isDemo ? 'DEMO PAUSED' : 'MATCH PAUSED'}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      {isDemo
                        ? `${p1Info.name} vs ${cpuInfo.name} · Press Esc or click Resume to continue`
                        : 'Inputs cleared · Press Esc or click Resume to continue'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPauseState(false)}
                      className="inline-flex items-center gap-2 px-5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Play className="w-4 h-4" />
                      Resume
                    </button>
                    {isDemo && onSkipDemoMatch ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuConfirm();
                          soundEngine.stopAllMusic();
                          soundEngine.stopAnnouncer();
                          onSkipDemoMatch();
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-[#1C2230] hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-sm rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <SkipForward className="w-4 h-4" />
                        Next Match
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRestartMatch}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-[#1C2230] hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-sm rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Restart
                      </button>
                    )}
                  </div>
                </div>

                {!isDemo && <ControlsReference characterId={playerChar} />}

                <div className={isDemo ? '' : 'border-t border-slate-800 pt-4'}>
                  <VolumeControls compact />
                </div>

                <div className="border-t border-slate-800 pt-4 flex flex-wrap items-center justify-end gap-3">
                  {isDemo && onExitDemoToTitle && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuBack();
                        soundEngine.stopAllMusic();
                        soundEngine.stopAnnouncer();
                        onExitDemoToTitle();
                      }}
                      className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Return to Title
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuBack();
                      soundEngine.stopAllMusic();
                      soundEngine.stopAnnouncer();
                      onExitToSelect();
                    }}
                    className="px-4 py-2 text-sm font-medium text-rose-300 hover:text-rose-200 hover:bg-rose-950/40 border border-rose-900/50 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isDemo ? 'Play Character Select' : 'Return to Character Select'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compact Control Strip below Canvas */}
      <div className="w-full max-w-[1120px] pt-2 px-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        {isDemo ? (
          <>
            <span>Demo Mode (CPU vs CPU) · Random Matchups & Stages</span>
            <span>Press Enter to Play · Esc to Pause</span>
          </>
        ) : (
          <>
            <span>Move: A/D · Jump: W · Crouch: S · Guard: Hold Back</span>
            <span>Punches: J / K / L · Kicks: U / I / O · Pause: Esc</span>
          </>
        )}
      </div>
    </div>
  );
}
