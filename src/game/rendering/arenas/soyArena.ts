import { GROUND_Y, STAGE_HEIGHT, STAGE_WIDTH } from '../../engine/constants';
import { ArenaRenderer, clamp01, countdownWindow, drawSkyGradient } from '../arenaHelpers';

export const soyArena: ArenaRenderer = {
  drawBackground(ctx, cam, t, remaining) {
    // Subtle dusk deepening as timer drops below 30s
    const duskDepth = clamp01((30 - remaining) / 25);

    drawSkyGradient(
      ctx,
      duskDepth > 0.5 ? '#0C0F22' : '#13162D',
      duskDepth > 0.5 ? '#201D44' : '#2D2856',
      duskDepth > 0.5 ? '#412C53' : '#563D67'
    );

    // Far apartment silhouettes (0.18 parallax)
    const p1 = -cam * 0.18;
    ctx.fillStyle = '#191C33';
    const buildings = [
      [0, 170, 120, 300],
      [130, 140, 140, 330],
      [290, 185, 110, 285],
      [430, 130, 160, 340],
      [610, 165, 130, 305],
      [760, 145, 150, 325],
      [920, 175, 120, 295],
    ];
    for (const [bx, by, bw, bh] of buildings) {
      ctx.fillRect(bx + p1, by, bw, bh);
      // Warm lit windows intensify as dusk settles
      ctx.fillStyle = `rgba(253, 224, 71, ${(0.25 + duskDepth * 0.2).toFixed(2)})`;
      for (let wy = by + 18; wy < GROUND_Y - 70; wy += 28) {
        for (let wx = bx + 16; wx < bx + bw - 18; wx += 26) {
          if ((wx + wy) % 3 !== 0) {
            ctx.fillRect(wx + p1, wy, 10, 14);
          }
        }
      }
      ctx.fillStyle = '#191C33';
    }

    // Mid layer: Corner Bodega & Hoop (0.45 parallax)
    const p2 = -cam * 0.45;
    ctx.fillStyle = '#3B252C';
    ctx.fillRect(45 + p2, 220, 230, GROUND_Y - 220);
    ctx.fillStyle = '#047857';
    ctx.fillRect(40 + p2, 315, 240, 24);

    // Timer Event @ 55s-40s: Bodega neon sign power buzz & flicker
    const flickerWindow = countdownWindow(remaining, 55, 40);
    let pulse = 0.72 + Math.sin(t * 0.06) * 0.18;
    if (flickerWindow !== null) {
      const buzz = Math.sin(t * 0.7) * Math.cos(t * 1.13);
      if (buzz > 0.45) pulse = 0.25;
    }

    ctx.save();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(72 + p2, 246, 176, 44);
    ctx.strokeStyle = `rgba(52, 211, 153, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(72 + p2, 246, 176, 44);
    ctx.fillStyle = `rgba(167, 243, 208, ${pulse})`;
    ctx.font = 'bold 20px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CORNER BODEGA', 160 + p2, 275);
    ctx.restore();

    // Basketball hoop right
    ctx.fillStyle = '#334155';
    ctx.fillRect(790 + p2, 210, 14, GROUND_Y - 210);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(745 + p2, 200, 74, 52);
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3;
    ctx.strokeRect(755 + p2, 212, 54, 34);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(736 + p2, 246, 26, 5);

    // Timer Event @ 82s-68s: Cross-street passing headlights sweep behind fence
    const trafficProg = countdownWindow(remaining, 82, 68);
    if (trafficProg !== null) {
      const carX = -160 + trafficProg * (STAGE_WIDTH + 320);
      const beam = ctx.createLinearGradient(carX, 0, carX + 200, 0);
      beam.addColorStop(0, 'rgba(253, 224, 71, 0)');
      beam.addColorStop(0.55, 'rgba(253, 224, 71, 0.16)');
      beam.addColorStop(1, 'rgba(255, 255, 255, 0.28)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(carX, 395);
      ctx.lineTo(carX + 210, 355);
      ctx.lineTo(carX + 210, GROUND_Y);
      ctx.lineTo(carX, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Tail/headlight silhouettes behind chain-link fence
      ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
      ctx.beginPath();
      ctx.arc(carX + 190, 428, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Timer Event @ 55s-40s: Stray basketball bouncing across court behind fence
    if (flickerWindow !== null) {
      const bx = STAGE_WIDTH + 30 - flickerWindow * (STAGE_WIDTH + 90) + p2 * 0.3;
      const bounce = Math.abs(Math.sin(flickerWindow * Math.PI * 5.5)) * 78 * (1 - flickerWindow * 0.35);
      const by = GROUND_Y - 12 - bounce;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(-flickerWindow * 18);
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#431407';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
      ctx.moveTo(0, -11);
      ctx.lineTo(0, 11);
      ctx.stroke();
      ctx.restore();
    }

    // Chain-link fence across court back
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fillRect(0, 340, STAGE_WIDTH, GROUND_Y - 340);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.5;
    for (let fx = -40; fx < STAGE_WIDTH + 40; fx += 20) {
      ctx.beginPath();
      ctx.moveTo(fx + p2 * 0.6, 340);
      ctx.lineTo(fx + 20 + p2 * 0.6, GROUND_Y);
      ctx.moveTo(fx + 20 + p2 * 0.6, 340);
      ctx.lineTo(fx + p2 * 0.6, GROUND_Y);
      ctx.stroke();
    }

    // Timer Event @ 25s-0s: Corner streetlamps illuminate warmly behind fence
    if (duskDepth > 0.1) {
      for (const lampX of [340 + p2 * 0.8, 630 + p2 * 0.8]) {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(lampX - 3, 285, 6, GROUND_Y - 285);
        const glow = ctx.createRadialGradient(lampX, 285, 2, lampX, 285, 72);
        glow.addColorStop(0, `rgba(253, 224, 71, ${(0.55 * duskDepth).toFixed(2)})`);
        glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lampX, 285, 72, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Gentle drifting dusk leaves (speed up during late-round gust < 25s)
    const leafCount = remaining <= 25 ? 11 : 6;
    const leafSpeed = remaining <= 25 ? 2.1 : 1;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
    for (let i = 0; i < leafCount; i++) {
      const lx = ((t * leafSpeed * (0.8 + (i % 5) * 0.15) + i * 145) % (STAGE_WIDTH + 60)) - 30;
      const ly = 135 + (i % 6) * 42 + Math.sin(t * 0.04 + i) * 14;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 4, 2, t * 0.05 + i, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground plane: level blacktop court
    ctx.fillStyle = '#252A36';
    ctx.fillRect(0, GROUND_Y, STAGE_WIDTH, STAGE_HEIGHT - GROUND_Y);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, GROUND_Y, STAGE_WIDTH, 4);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 26);
    ctx.lineTo(STAGE_WIDTH, GROUND_Y + 26);
    ctx.stroke();
  },

  drawForeground(ctx, cam, t, remaining) {
    const fgShift = -cam * 1.15;

    // @ 82s-68s: Rolling crushed soda can tumbling across lower blacktop foreground
    const canProg = countdownWindow(remaining, 82, 68);
    if (canProg !== null) {
      const cx = -30 + canProg * (STAGE_WIDTH + 60) + fgShift * 0.25;
      const cy = GROUND_Y + 34 + Math.abs(Math.sin(canProg * Math.PI * 10)) * -4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(canProg * 28);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-6, -3.5, 12, 7);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(-6, -3.5, 2.5, 7);
      ctx.fillRect(3.5, -3.5, 2.5, 7);
      ctx.restore();
    }

    // @ 25s-0s: Wind-blown crumpled newspaper & street dust skimming foreground apron
    const gustProg = countdownWindow(remaining, 25, 0);
    if (gustProg !== null) {
      for (let i = 0; i < 3; i++) {
        const px = STAGE_WIDTH + 40 - ((t * (3.2 + i * 0.8) + i * 290) % (STAGE_WIDTH + 120));
        const py = GROUND_Y + 24 + i * 13 + Math.sin(t * 0.1 + i) * 5;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * 0.08 + i);
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.fillRect(-9, -6, 18, 12);
        ctx.fillStyle = 'rgba(100, 116, 139, 0.45)';
        ctx.fillRect(-6, -3, 12, 2);
        ctx.fillRect(-6, 1, 9, 2);
        ctx.restore();
      }
    }
  },
};
