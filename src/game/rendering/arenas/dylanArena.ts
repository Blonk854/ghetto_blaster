import { GROUND_Y, STAGE_HEIGHT, STAGE_WIDTH } from '../../engine/constants';
import { ArenaRenderer, clamp01, countdownWindow, drawSkyGradient } from '../arenaHelpers';
import { drawPaintedDylanArena } from './dylanPaintedArena';

export const dylanArena: ArenaRenderer = {
  drawBackground(ctx, cam, t, remaining, match) {
    if (drawPaintedDylanArena(ctx, cam, remaining, t, match)) return;

    // Timer Event @ 25s-0s: Sunset deepens into twilight magenta-violet
    const sunsetShift = clamp01((26 - remaining) / 22);
    drawSkyGradient(
      ctx,
      sunsetShift > 0.4 ? '#14112B' : '#1F1B3A',
      sunsetShift > 0.4 ? '#63284A' : '#8A3B4C',
      sunsetShift > 0.4 ? '#B4533C' : '#E08E45'
    );

    // Sunset sun disc sinks slightly lower as round progresses
    const sunDrop = clamp01((99 - remaining) / 99) * 42;
    ctx.fillStyle = `rgba(253, 224, 71, ${(0.55 - sunsetShift * 0.18).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(480 - cam * 0.1, 210 + sunDrop, 68, 0, Math.PI * 2);
    ctx.fill();

    // Drifting sunset clouds
    ctx.fillStyle = 'rgba(255, 228, 196, 0.2)';
    for (let i = 0; i < 4; i++) {
      const cx = ((t * 0.25 + i * 260) % (STAGE_WIDTH + 180)) - 90;
      const cy = 95 + i * 32;
      ctx.beginPath();
      ctx.roundRect(cx, cy, 130, 22, 11);
      ctx.fill();
    }

    // Timer Event @ 82s-66s: Rooftop blimp / news chopper cruising across sunset sky
    const flybyProg = countdownWindow(remaining, 82, 66);
    if (flybyProg !== null) {
      const bx = STAGE_WIDTH + 90 - flybyProg * (STAGE_WIDTH + 200);
      const by = 112 + Math.sin(flybyProg * Math.PI * 2) * 8;
      ctx.save();
      ctx.translate(bx, by);
      ctx.fillStyle = '#1E1B2E';
      ctx.beginPath();
      ctx.ellipse(0, 0, 42, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-5, 13, 18, 6);
      ctx.beginPath();
      ctx.moveTo(35, -3);
      ctx.lineTo(48, -11);
      ctx.lineTo(48, 8);
      ctx.lineTo(35, 3);
      ctx.fill();
      // Blinking blimp strobe
      if (Math.floor(t / 10) % 2 === 0) {
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(-26, 2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Far city skyline (0.22 parallax)
    const p1 = -cam * 0.22;
    ctx.fillStyle = '#2B1F38';
    const towers = [
      [20, 210, 80, 260],
      [115, 175, 95, 295],
      [230, 230, 75, 240],
      [335, 160, 110, 310],
      [470, 200, 90, 270],
      [590, 150, 105, 320],
      [720, 190, 85, 280],
      [830, 170, 110, 300],
    ];
    for (const [tx, ty, tw, th] of towers) {
      ctx.fillRect(tx + p1, ty, tw, th);
      if (sunsetShift > 0.15) {
        ctx.fillStyle = `rgba(253, 224, 71, ${(sunsetShift * 0.35).toFixed(2)})`;
        for (let wy = ty + 18; wy < 350; wy += 24) {
          for (let wx = tx + 14; wx < tx + tw - 16; wx += 20) {
            if ((wx + wy) % 5 !== 0) {
              ctx.fillRect(wx + p1, wy, 7, 10);
            }
          }
        }
        ctx.fillStyle = '#2B1F38';
      }
    }

    // Mid layer: Mall Rooftop parapet & Neon Arcade Sign (0.45 parallax)
    const p2 = -cam * 0.45;
    ctx.fillStyle = '#362B3E';
    ctx.fillRect(0, 368, STAGE_WIDTH, GROUND_Y - 368);
    ctx.fillStyle = '#4A3C54';
    ctx.fillRect(0, 360, STAGE_WIDTH, 12);

    // Timer Event @ 52s-35s: Retro marquee overdrive chase lights
    const marqueeSurge = countdownWindow(remaining, 52, 35);
    const glow = 0.8 + Math.sin(t * (marqueeSurge !== null ? 0.35 : 0.08)) * 0.2;
    const borderCol =
      marqueeSurge !== null && Math.floor(t / 8) % 2 === 0
        ? `rgba(244, 114, 182, ${glow})`
        : `rgba(251, 191, 36, ${glow})`;

    ctx.fillStyle = '#1E1B2E';
    ctx.fillRect(320 + p2, 225, 320, 68);
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 4;
    ctx.strokeRect(320 + p2, 225, 320, 68);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(350 + p2, 293, 14, 70);
    ctx.fillRect(596 + p2, 293, 14, 70);

    if (marqueeSurge !== null) {
      // Chasing marquee bulbs along sign border
      for (let bx = 330; bx <= 630; bx += 20) {
        const lit = (Math.floor(bx / 20) + Math.floor(t / 4)) % 3 === 0;
        ctx.fillStyle = lit ? '#FEF08A' : '#92400E';
        ctx.beginPath();
        ctx.arc(bx + p2, 225, 3, 0, Math.PI * 2);
        ctx.arc(bx + p2, 293, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = `rgba(254, 240, 138, ${glow})`;
    ctx.font = '800 32px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WESTGATE ARCADE', 480 + p2, 270);

    // Ground plane: rooftop asphalt deck
    ctx.fillStyle = '#292530';
    ctx.fillRect(0, GROUND_Y, STAGE_WIDTH, STAGE_HEIGHT - GROUND_Y);
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(0, GROUND_Y, STAGE_WIDTH, 4);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
    for (let px = 60; px < STAGE_WIDTH; px += 140) {
      ctx.fillRect(px, GROUND_Y + 26, 60, 5);
    }
  },

  drawForeground(ctx, cam, t, remaining) {
    const fgShift = -cam * 1.15;

    // @ 52s-35s: A discarded drink rolls through the marquee reflections.
    const surgeProg = countdownWindow(remaining, 52, 35);
    if (surgeProg !== null) {
      const cupX = STAGE_WIDTH + 30 - surgeProg * (STAGE_WIDTH + 70) + fgShift * 0.2;
      const cupY = GROUND_Y + 38 - 2 * Math.abs(Math.sin(surgeProg * 55));
      ctx.save();
      ctx.translate(cupX, cupY);
      ctx.fillStyle = 'rgba(18, 14, 31, 0.35)';
      ctx.beginPath();
      ctx.ellipse(1, 6, 9, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(-surgeProg * 54);
      ctx.fillStyle = '#b84b34';
      ctx.strokeStyle = '#482634';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-6, -5);
      ctx.lineTo(6, -3.5);
      ctx.lineTo(6, 3.5);
      ctx.lineTo(-6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffdaaa';
      ctx.fillRect(-2, -4, 4, 8);
      ctx.fillRect(-7, -5, 2, 10);
      ctx.restore();
    }

    // A loose prize ticket skitters past every few seconds. More follow at twilight.
    const count = remaining <= 25 ? 4 : 1;
    for (let i = 0; i < count; i++) {
      const age = (t + i * 121) % 530;
      const x = STAGE_WIDTH + 30 - age * (2.8 + 0.4 * i);
      if (x < -20) continue;
      const flutter = age * 0.085 + i;
      const y = GROUND_Y + 32 + i * 8 - 11 * Math.sin(flutter * 0.7);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.6 * Math.sin(flutter) - age * 0.026);
      ctx.scale(1, Math.cos(flutter));
      ctx.fillStyle = i % 2 ? '#e19473' : '#e4b872';
      ctx.fillRect(-7, -3, 14, 6);
      ctx.fillStyle = '#844347';
      ctx.fillRect(-5, -3, 1, 6);
      ctx.fillRect(4, -3, 1, 6);
      ctx.fillRect(-2, -1, 4, 2);
      ctx.restore();
    }
  },
};
