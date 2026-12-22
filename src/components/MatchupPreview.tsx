import { useLayoutEffect, useRef } from 'react';
import { previewFrame } from '../game/characterSelect';
import { spriteRegistry } from '../game/sprites/spriteRegistry';
import type { CharacterId } from '../game/types';

interface MatchupPreviewProps {
  player: CharacterId;
  cpu: CharacterId;
  locked: boolean;
  paused: boolean;
}

// The transparent canvas covers the middle of the 1920 x 1080 painting.
const scale: Record<CharacterId, number> = { soy: 2.2, damian: 2.12, dylan: 2.27, lorena: 2.23 };

function drawFighter(
  ctx: CanvasRenderingContext2D, id: CharacterId, facing: 1 | -1, tick: number, locked: boolean,
) {
  const animation = locked ? 'intro' : 'idle';
  const frame = previewFrame(id, animation, tick);
  const color = facing === 1 ? '#ffbe24' : '#51dcff';
  const draw = () => spriteRegistry.drawSpriteFrame(ctx, id, animation, frame, 0, 0, facing, scale[id]);

  ctx.save();
  ctx.translate(facing === 1 ? 685 : 1225, 662);
  ctx.save();
  ctx.scale(1, 0.12);
  const shade = ctx.createRadialGradient(0, 0, 36, 0, 0, 174);
  shade.addColorStop(0, '#02040aac');
  shade.addColorStop(1, '#02040a00');
  ctx.fillStyle = shade;
  ctx.fillRect(-175, -175, 350, 350);
  ctx.restore();

  ctx.save();
  ctx.translate(0, 10);
  ctx.scale(1, -0.28);
  ctx.globalAlpha = 0.17;
  draw();
  ctx.restore();
  ctx.shadowColor = color + '73';
  ctx.shadowBlur = 17;
  draw();
  ctx.restore();
}

function atmosphere(ctx: CanvasRenderingContext2D, time: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x = 590 + i * 120 + 82 * Math.sin(time / 5 + i);
    const y = 380 + Math.cos(time / 3 + i * 2) * 120;
    const haze = ctx.createRadialGradient(x, y, 0, x, y, 174);
    haze.addColorStop(0, '#a2c8ec11');
    haze.addColorStop(1, '#a2c8ec00');
    ctx.fillStyle = haze;
    ctx.fillRect(x - 174, y - 174, 348, 348);
  }
  for (let i = 0; i < 54; i++) {
    const life = (i * 0.618 + time * (0.18 + (i % 5) * 0.045)) % 1;
    const x = 420 + i * 173 % 1060 + 52 * life + 11 * Math.sin(time + i);
    const y = 674 - life * 476;
    ctx.globalAlpha = Math.sin(life * Math.PI) * 0.88;
    ctx.strokeStyle = x < 960 ? '#ffc33c' : '#68e7ff';
    ctx.lineWidth = 1 + i % 3 * 0.35;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 1 + i % 4, y - 2 - i % 6);
    ctx.stroke();
  }
  ctx.restore();
}

export function MatchupPreview({ player, cpu, locked, paused }: MatchupPreviewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current!.getContext('2d');
    if (!ctx || paused) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let request = 0;
    let last = -1;
    let disposed = false;
    const paint = (now: number) => {
      if (!still) request = requestAnimationFrame(paint);
      const elapsed = Math.max(0, now - start);
      const step = Math.floor(elapsed * 0.03);
      if (step === last) return;
      last = step;
      // All four round intros plant their feet at tick 58. Sync that beat to the lock sound.
      const tick = Math.floor(elapsed * (locked ? 0.12 : 0.06));
      ctx.clearRect(0, 0, 1160, 640);
      ctx.save();
      ctx.translate(-380, -120);
      atmosphere(ctx, now / 1000);
      drawFighter(ctx, player, 1, tick, locked);
      drawFighter(ctx, cpu, -1, tick + (locked ? 0 : 9), locked);
      ctx.restore();
    };

    if (spriteRegistry.isReady()) paint(start);
    else spriteRegistry.ensureInitialized().then(() => {
      if (!disposed) paint(performance.now());
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(request);
    };
  }, [player, cpu, locked, paused]);

  return <canvas className="matchup-preview" width={1160} height={640} ref={canvas} aria-hidden="true" />;
}
