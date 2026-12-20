import { GROUND_Y, STAGE_HEIGHT, STAGE_WIDTH } from '../../engine/constants';
import { ArenaRenderer, countdownWindow, drawSkyGradient } from '../arenaHelpers';
import { drawPaintedDamianArena } from './damianPaintedArena';

export const damianArena: ArenaRenderer = {
  drawBackground(ctx, cam, t, remaining, match) {
    if (drawPaintedDamianArena(ctx, cam, remaining, t, match)) return;

    const lateShift = remaining <= 25;
    drawSkyGradient(ctx, '#090D16', '#141E30', lateShift ? '#312A3E' : '#243B55');

    // Far bridge & cranes (0.2 parallax)
    const p1 = -cam * 0.2;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 240);
    ctx.lineTo(STAGE_WIDTH, 240);
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(220 + p1, 110, 18, 130);
    ctx.fillRect(680 + p1, 110, 18, 130);

    const beacon = 0.55 + Math.sin(t * (lateShift ? 0.22 : 0.08)) * 0.45;
    ctx.fillStyle = lateShift ? `rgba(239, 68, 68, ${beacon})` : `rgba(245, 158, 11, ${beacon})`;
    ctx.beginPath();
    ctx.arc(229 + p1, 108, 4, 0, Math.PI * 2);
    ctx.arc(689 + p1, 108, 4, 0, Math.PI * 2);
    ctx.fill();

    // Mid layer: Ironworks warehouse wall & loading bays (0.45 parallax)
    const p2 = -cam * 0.45;
    ctx.fillStyle = '#1F242D';
    ctx.fillRect(30 + p2, 165, 900, GROUND_Y - 165);

    // Timer Event @ 78s-64s: Overhead gantry crane trolley hauling suspended beam
    const craneProg = countdownWindow(remaining, 78, 64);
    ctx.fillStyle = '#11161F';
    ctx.fillRect(30 + p2, 174, 900, 8);
    if (craneProg !== null) {
      const trolleyX = 80 + craneProg * 760 + p2;
      const sway = Math.sin(t * 0.09) * 4;
      ctx.fillStyle = '#D97706';
      ctx.fillRect(trolleyX - 24, 166, 48, 18);
      // Amber crane warning cone
      const pulse = 0.16 + Math.sin(t * 0.25) * 0.08;
      ctx.fillStyle = `rgba(245, 158, 11, ${pulse})`;
      ctx.beginPath();
      ctx.moveTo(trolleyX, 184);
      ctx.lineTo(trolleyX - 55, 310);
      ctx.lineTo(trolleyX + 55, 310);
      ctx.closePath();
      ctx.fill();
      // Cables + steel beam
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(trolleyX - 10, 184);
      ctx.lineTo(trolleyX - 10 + sway, 224);
      ctx.moveTo(trolleyX + 10, 184);
      ctx.lineTo(trolleyX + 10 + sway, 224);
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.fillRect(trolleyX - 36 + sway, 224, 72, 10);
    }

    // Timer Event @ 50s-34s: Center loading bay door raises partially exposing furnace glow
    const steamSurge = countdownWindow(remaining, 50, 34);
    const centerShutterLift = steamSurge !== null ? Math.sin(steamSurge * Math.PI) * 78 : 0;

    // Corrugated steel bay doors
    const bayXs = [120, 410, 700];
    for (let bIdx = 0; bIdx < bayXs.length; bIdx++) {
      const dx = bayXs[bIdx];
      const lift = bIdx === 1 ? centerShutterLift : 0;
      if (lift > 2) {
        // Warm industrial furnace interior glow behind lifted bay
        const fGlow = ctx.createLinearGradient(0, GROUND_Y - lift, 0, GROUND_Y);
        fGlow.addColorStop(0, 'rgba(234, 88, 12, 0.35)');
        fGlow.addColorStop(1, 'rgba(251, 146, 60, 0.55)');
        ctx.fillStyle = fGlow;
        ctx.fillRect(dx + p2, GROUND_Y - lift, 150, lift);
      }

      ctx.fillStyle = '#2B3240';
      ctx.fillRect(dx + p2, 235, 150, Math.max(20, GROUND_Y - 235 - lift));
      ctx.strokeStyle = '#141820';
      ctx.lineWidth = 2;
      for (let ry = 250; ry < GROUND_Y - lift; ry += 16) {
        ctx.beginPath();
        ctx.moveTo(dx + p2, ry);
        ctx.lineTo(dx + 150 + p2, ry);
        ctx.stroke();
      }
      // Hazard stripes / Late-round warning beacons above door
      ctx.fillStyle = lateShift && Math.floor(t / 12) % 2 === 0 ? '#EF4444' : '#D97706';
      ctx.fillRect(dx + p2, 224, 150, 10);
    }

    // Rotating exhaust fan (spins faster during late shift)
    const fanX = 335 + p2;
    const fanY = 205;
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(fanX, fanY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(fanX, fanY);
    ctx.rotate(t * (lateShift ? 0.14 : 0.05));
    ctx.fillStyle = '#64748B';
    for (let b = 0; b < 4; b++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillRect(-3, -22, 6, 18);
    }
    ctx.restore();

    // Subtle rising steam vents (surging taller & denser @ 50s-34s)
    const steamBoost = steamSurge !== null ? Math.sin(steamSurge * Math.PI) : 0;
    const ventCount = steamBoost > 0.1 ? 7 : 4;
    const ventHeight = 140 + steamBoost * 90;
    for (let i = 0; i < ventCount; i++) {
      const sy = GROUND_Y - ((t * (0.7 + steamBoost * 0.9) + i * 45) % ventHeight);
      const alpha = Math.max(0, (0.14 + steamBoost * 0.12) * (1 - (GROUND_Y - sy) / ventHeight));
      ctx.fillStyle = `rgba(203, 213, 225, ${alpha})`;
      ctx.beginPath();
      const vx = (i % 2 === 0 ? 170 : 510) + p2 + Math.sin(t * 0.04 + i) * 12;
      ctx.arc(vx, sy, 18 + (i % 4) * 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground plane: concrete loading dock apron
    ctx.fillStyle = '#1E222A';
    ctx.fillRect(0, GROUND_Y, STAGE_WIDTH, STAGE_HEIGHT - GROUND_Y);
    ctx.fillStyle = lateShift ? '#EF4444' : '#F59E0B';
    ctx.fillRect(0, GROUND_Y, STAGE_WIDTH, 4);
    ctx.fillStyle = '#2B313C';
    for (let gx = 0; gx < STAGE_WIDTH; gx += 120) {
      ctx.fillRect(gx, GROUND_Y + 4, 2, STAGE_HEIGHT - GROUND_Y);
    }
  },

  drawForeground(ctx, _cam, t, remaining) {
    // @ 50s-34s & @ 25s-0s: Welding/forge sparks skittering across dock apron
    const steamWin = countdownWindow(remaining, 50, 34);
    const lateWin = countdownWindow(remaining, 25, 0);
    if (steamWin !== null || lateWin !== null) {
      const count = lateWin !== null ? 9 : 5;
      for (let i = 0; i < count; i++) {
        const sx = STAGE_WIDTH - ((t * (3.6 + (i % 3)) + i * 125) % (STAGE_WIDTH + 40));
        const sy = GROUND_Y + 18 + (i % 4) * 11 - Math.abs(Math.sin(t * 0.15 + i)) * 9;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.85)' : 'rgba(249, 115, 22, 0.8)';
        ctx.fillRect(sx, sy, 4, 2);
      }
    }
  },
};
