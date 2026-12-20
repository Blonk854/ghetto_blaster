import { GROUND_Y, STAGE_WIDTH } from '../../engine/constants';
import { countdownWindow } from '../arenaHelpers';

export function drawFestivalSky(ctx: CanvasRenderingContext2D, offsetX: number, t: number, remaining: number) {
  const launch = countdownWindow(remaining, 50, 34);
  if (launch === null && remaining > 25) return;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  if (launch !== null) {
    // A staggered release from the opposite bank. Small lanterns climb
    // more slowly so the procession has depth as the camera tracks.
    for (let i = 0; i < 20; i++) {
      const age = (launch - (i * 7 % 20) / 50) / 0.62;
      if (age <= 0 || age >= 1) continue;
      const x = 222 + i * 113 % 520 + 10 * Math.sin(i + t / 60) + offsetX;
      const y = 237 - age * (164 + i % 4 * 21) - i % 3 * 14;
      const size = 2 + i % 4;
      const pulse = Math.sin(Math.PI * age);
      const light = ctx.createRadialGradient(x, y, 0, x, y, size * 3);
      light.addColorStop(0, '#ff963c');
      light.addColorStop(1, 'transparent');
      ctx.globalAlpha = pulse * 0.55;
      ctx.fillStyle = light;
      ctx.fillRect(x - size * 3, y - size * 3, size * 6, size * 6);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ff9230';
      ctx.beginPath();
      ctx.roundRect(x - size, y - size * 1.4, size * 2, size * 2.8, size * 0.6);
      ctx.fill();
      ctx.fillStyle = '#fff1b3';
      ctx.beginPath();
      ctx.arc(x, y + size * 0.7, size * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Gold and blue bursts above the pagoda in the last 25 seconds.
    const burst = Math.floor(t / 82);
    const age = t % 82 / 82;
    const x = 310 + burst * 193 % 346 + offsetX;
    const y = 116 + burst * 23 % 37 + 29 * age * age;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const angle = i * 2.4 + burst;
      const radius = (28 + i % 5 * 6) * (1 - (1 - age) ** 3);
      const dx = Math.cos(angle) * radius;
      const dy = Math.sin(angle) * radius;
      ctx.globalAlpha = (1 - age) * (0.68 + 0.24 * Math.sin(i + age * 19));
      ctx.strokeStyle = i % 3 === 0 ? '#fff2d0' : burst % 2 ? '#ffc559' : '#67d6ff';
      ctx.beginPath();
      ctx.moveTo(x + dx * 0.82, y + dy * 0.82 - 5 * age);
      ctx.lineTo(x + dx, y + dy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawLanternEmbers(ctx: CanvasRenderingContext2D, t: number, remaining: number) {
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
}
