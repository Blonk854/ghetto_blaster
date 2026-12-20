import { GROUND_Y, STAGE_HEIGHT, STAGE_WIDTH } from '../../engine/constants';
import { ArenaRenderer, countdownWindow, drawSkyGradient } from '../arenaHelpers';
import { drawFestivalSky, drawLanternEmbers } from './lanternFestival';
import { drawPaintedLorenaArena } from './lorenaPaintedArena';

export const lorenaArena: ArenaRenderer = {
  drawBackground(ctx, cam, t, remaining, match) {
    if (drawPaintedLorenaArena(ctx, cam, t, remaining, match)) return;

    drawSkyGradient(ctx, '#0C142B', '#172554', '#1E3A8A');

    // Moon
    ctx.fillStyle = 'rgba(224, 242, 254, 0.8)';
    ctx.beginPath();
    ctx.arc(760 - cam * 0.08, 105, 34, 0, Math.PI * 2);
    ctx.fill();

    drawFestivalSky(ctx, -cam * (remaining <= 25 ? 0.12 : 0.14), t, remaining);

    // Mid-far pagoda/courtyard roof eaves (0.35 parallax)
    const p1 = -cam * 0.35;
    ctx.fillStyle = '#17203B';
    ctx.fillRect(60 + p1, 210, 840, GROUND_Y - 210);
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(20 + p1, 215);
    ctx.lineTo(480 + p1, 160);
    ctx.lineTo(940 + p1, 215);
    ctx.closePath();
    ctx.fill();

    // Market stall arches
    for (const sx of [130, 390, 650]) {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(sx + p1, 285, 160, GROUND_Y - 285);
      ctx.fillStyle = '#B45309';
      ctx.fillRect(sx - 8 + p1, 272, 176, 18);
    }

    // Timer Event @ 80s-65s: Night breeze gust increases lantern sway & swirls petals
    const gustActive = countdownWindow(remaining, 80, 65) !== null;
    const swayAmp = gustActive ? 13 : remaining <= 25 ? 8 : 4;
    const swaySpeed = gustActive ? 0.08 : 0.03;

    // Swaying hanging lanterns (0.55 parallax)
    const p2 = -cam * 0.55;
    const lanternXs = [150, 310, 480, 650, 810];
    for (let i = 0; i < lanternXs.length; i++) {
      const lx = lanternXs[i] + p2 + Math.sin(t * swaySpeed + i) * swayAmp;
      const ly = 212 + (i % 2) * 18;
      const isBlue = i % 2 === 0;
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lanternXs[i] + p2, 180);
      ctx.lineTo(lx, ly);
      ctx.stroke();

      ctx.fillStyle = isBlue ? '#38BDF8' : '#FACC15';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 16, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(lx - 7, ly - 1, 14, 4);
      ctx.fillRect(lx - 7, ly + 31, 14, 4);
    }

    drawLanternEmbers(ctx, t, remaining);

    // Ground plane: stone courtyard tiles
    ctx.fillStyle = '#1E2534';
    ctx.fillRect(0, GROUND_Y, STAGE_WIDTH, STAGE_HEIGHT - GROUND_Y);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(0, GROUND_Y, STAGE_WIDTH, 3);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 2;
    for (let tx = 0; tx < STAGE_WIDTH; tx += 80) {
      ctx.beginPath();
      ctx.moveTo(tx, GROUND_Y + 4);
      ctx.lineTo(tx - 24, STAGE_HEIGHT);
      ctx.stroke();
    }
  },

  drawForeground(ctx, _cam, t, remaining) {
    // @ 80s-65s & @ 25s-0s: Courtyard cherry petals sweeping across foreground tiles
    const gustWin = countdownWindow(remaining, 80, 65);
    if (gustWin !== null || remaining <= 25) {
      const count = remaining <= 25 ? 10 : 7;
      for (let i = 0; i < count; i++) {
        const px = STAGE_WIDTH + 30 - ((t * (3.0 + (i % 4) * 0.7) + i * 140) % (STAGE_WIDTH + 80));
        const py = GROUND_Y + 18 + (i % 5) * 10 + Math.sin(t * 0.08 + i) * 5;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * 0.07 + i);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(186, 230, 253, 0.72)' : 'rgba(249, 168, 212, 0.78)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  },
};
