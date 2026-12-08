import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { soundEngine } from '../game/audio/soundEngine';
import { CHARACTERS } from '../game/characters';
import { screenShake } from '../game/engine/screenShake';
import {
  createVictorySequence,
  renderVictorySequence,
  stepVictorySequence,
  VictorySequenceRuntime,
} from '../game/engine/victorySequences';
import { CharacterId } from '../game/types';
import { FighterPortrait } from './FighterPortrait';

interface VictoryStageCanvasProps {
  charId: CharacterId;
}

const STAGE_W = 360;
const STAGE_H = 300;
const FIXED_DT = 1000 / 60;
const MAX_ACCUM_STEPS = 5;

export function VictoryStageCanvas({ charId }: VictoryStageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const seqRef = useRef<VictorySequenceRuntime>(createVictorySequence(charId));
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    const seq = createVictorySequence(charId);
    seqRef.current = seq;

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(now - lastTime, MAX_ACCUM_STEPS * FIXED_DT);
      lastTime = now;
      accumulator += elapsed;

      let steps = 0;
      while (accumulator >= FIXED_DT && steps < MAX_ACCUM_STEPS) {
        const cues = stepVictorySequence(seqRef.current, STAGE_W, STAGE_H);
        for (const cue of cues) {
          soundEngine.playCue(cue);
        }
        accumulator -= FIXED_DT;
        steps += 1;
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(STAGE_W * dpr);
        const targetH = Math.round(STAGE_H * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        renderVictorySequence(ctx, STAGE_W, STAGE_H, seqRef.current);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      screenShake.reset();
    };
  }, [charId, replayKey]);

  const char = CHARACTERS[charId];

  return (
    <div className="relative w-full aspect-[6/5] rounded-xl overflow-hidden border border-slate-800 bg-[#0B0F17] shadow-inner">
      <canvas
        ref={canvasRef}
        width={STAGE_W}
        height={STAGE_H}
        aria-label={`${char.name} victory pose animation`}
        className="w-full h-full block"
      />
      {/* Framed miniature of original character portrait */}
      <div
        className="absolute top-3 left-3 w-14 h-14 rounded-lg bg-[#0E1219]/90 border p-1 flex items-center justify-center shadow-lg"
        style={{
          borderColor: `${char.accentColor}66`,
          backgroundImage: `radial-gradient(circle at 50% 45%, ${char.accentColor}22 0%, transparent 74%)`,
        }}
      >
        <FighterPortrait charId={charId} className="h-full w-auto object-contain" />
      </div>
      <button
        type="button"
        onClick={() => {
          soundEngine.unlock();
          soundEngine.playMenuMove();
          setReplayKey((k) => k + 1);
        }}
        title="Replay victory sequence"
        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/85 hover:bg-slate-800 border border-slate-700/80 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
      >
        <RotateCcw className="w-3 h-3" />
        Replay
      </button>
    </div>
  );
}
