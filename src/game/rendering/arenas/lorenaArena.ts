import { GROUND_Y, STAGE_HEIGHT, STAGE_WIDTH } from '../../engine/constants';
import { ArenaRenderer, countdownWindow, drawSkyGradient } from '../arenaHelpers';

export const lorenaArena: ArenaRenderer = {
  drawBackground(ctx, cam, t, remaining) {
    drawSkyGradient(ctx, '#0C142B', '#172554', '#1E3A8A');

    // Moon
    ctx.fillStyle = 'rgba(224, 242, 254, 0.8)';
    ctx.beginPath();
    ctx.arc(760 - cam * 0.08, 105, 34, 0, Math.PI * 2);
    ctx.fill();

    // Timer Event @ 50s-34s: Floating paper sky lanterns rising in the background
    const lanternLaunch = countdownWindow(remaining, 50, 34);
    if (lanternLaunch !== null) {
      for (let i = 0; i < 6; i++) {
        const lx = 110 + i * 150 + Math.sin(t * 0.03 + i * 1.4) * 16 - cam * 0.14;
        const ly = 260 - lanternLaunch * 210 - (i % 3) * 28;
        const alpha = Math.sin(lanternLaunch * Math.PI) * 0.85;
        ctx.fillStyle = `rgba(251, 146, 60, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.roundRect(lx - 7, ly - 10, 14, 18, 4);
        ctx.fill();
        ctx.fillStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(lx, ly + 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Timer Event @ 25s-0s: Distant courtyard festival spark bursts above the pagoda
    if (remaining <= 25) {
      const burstCycle = (t % 90) / 90;
      const bx = ((Math.floor(t / 90) * 193) % 620) + 170 - cam * 0.12;
      const by = 85 + ((Math.floor(t / 90) * 47) % 55);
      const alpha = Math.max(0, 1 - burstCycle) * 0.55;
      const col =
        Math.floor(t / 90) % 2 === 0
          ? `rgba(56, 189, 248, ${alpha})`
          : `rgba(250, 204, 21, ${alpha})`;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      for (let s = 0; s < 8; s++) {
        const a = (s / 8) * Math.PI * 2;
        const r1 = burstCycle * 10;
        const r2 = 8 + burstCycle * 34;
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(a) * r1, by + Math.sin(a) * r1);
        ctx.lineTo(bx + Math.cos(a) * r2, by + Math.sin(a) * r2);
        ctx.stroke();
      }
    }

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

    // Gentle floating lantern embers (more energetic in final 25s)
    const emberCount = remaining <= 25 ? 14 : 8;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
    for (let i = 0; i < emberCount; i++) {
      const ex = (i * 110 + Math.sin(t * 0.02 + i) * 28) % STAGE_WIDTH;
      const ey = GROUND_Y - ((t * (remaining <= 25 ? 0.75 : 0.45) + i * 44) % 260);
      ctx.beginPath();
      ctx.arc(ex, ey, 2, 0, Math.PI * 2);
      ctx.fill();
    }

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
