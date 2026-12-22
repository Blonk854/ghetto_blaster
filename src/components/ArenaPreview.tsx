import { useLayoutEffect, useRef } from 'react';
import { STAGE_WIDTH } from '../game/engine/constants';
import { drawArenaBackground, drawArenaForeground } from '../game/rendering/arenas';
import type { ArenaId } from '../game/venues';

// Start on the landmarks and tilt down toward each crowd in game coordinates.
const previewCrop: Record<ArenaId, [top: number, travel: number]> = {
  soy: [76, 36], damian: [62, 44], dylan: [113, 48], lorena: [65, 25],
  lantern: [38, 58], roller: [69, 43], detroit: [78, 28],
};

export function ArenaPreview({ arena, full = false }: { arena: ArenaId; full?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const surface = canvas.current!;
    const ctx = surface.getContext('2d');
    if (!ctx) return;
    const start = performance.now();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
      const crop = full ? 9 : top + travel * (1 - Math.cos(tick / 95)) / 2;
      const remaining = 75 - (tick / 30) % 45;
      ctx.save();
      ctx.setTransform(scale, 0, 0, scale, surface.width / 2 - (STAGE_WIDTH / 2 + pan) * scale, -crop * scale);
      drawArenaBackground(ctx, arena, pan, frame, remaining, 0, undefined, zoom);
      drawArenaForeground(ctx, arena, pan, frame, remaining);
      ctx.restore();
    };
    draw(start);
    return () => cancelAnimationFrame(request);
  }, [arena, full]);

  return <canvas ref={canvas} width={full ? 1536 : 1256} height={full ? 864 : 414} aria-hidden="true" />;
}
