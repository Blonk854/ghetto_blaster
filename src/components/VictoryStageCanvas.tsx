import { useEffect, useRef } from 'react';
import { soundEngine } from '../game/audio/soundEngine';
import { CHARACTERS } from '../game/characters';
import { screenShake } from '../game/engine/screenShake';
import {
  createVictorySequence,
  renderVictorySequence,
  stepVictorySequence,
} from '../game/engine/victorySequences';
import { CharacterId } from '../game/types';

interface VictoryStageCanvasProps {
  charId: CharacterId;
}

const STAGE_W = 360;
const STAGE_H = 300;
const FIXED_DT = 1000 / 60;
const MAX_ACCUM_STEPS = 12;

export function VictoryStageCanvas({ charId }: VictoryStageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const seq = createVictorySequence(charId);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let paintedMotion: boolean | undefined;

    const tick = (now: number) => {
      const elapsed = Math.min(now - lastTime, MAX_ACCUM_STEPS * FIXED_DT);
      lastTime = now;
      accumulator += elapsed;

      let steps = 0;
      while (accumulator >= FIXED_DT && steps < MAX_ACCUM_STEPS) {
        const cues = stepVictorySequence(seq, STAGE_W, STAGE_H);
        for (const cue of cues) {
          if (cue !== 'victory') soundEngine.playVictoryPose(cue, charId);
        }
        accumulator -= FIXED_DT;
        steps += 1;
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx && (steps > 0 || paintedMotion !== motion.matches)) {
        const dpr = 2;
        const targetW = Math.round(STAGE_W * dpr);
        const targetH = Math.round(STAGE_H * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        renderVictorySequence(ctx, STAGE_W, STAGE_H, seq, motion.matches);
        paintedMotion = motion.matches;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      screenShake.reset();
    };
  }, [charId]);

  const char = CHARACTERS[charId];

  return (
    <canvas
      ref={canvasRef}
      width={STAGE_W}
      height={STAGE_H}
      aria-label={`${char.name} victory pose animation`}
      className="result-celebration"
    />
  );
}
