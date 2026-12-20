// Paint in world units at the projectile center. Simulation age freezes during hitstop.
export function drawFlyingDisc(ctx: CanvasRenderingContext2D, age: number, direction: number, radius: number) {
  const tau = Math.PI * 2;
  const spin = age * 0.49;
  const tilt = 0.365 + 0.052 * Math.cos(spin + 0.7);
  const ink = '#351b2b';
  ctx.save();
  ctx.scale(direction * radius / 20, radius / 20);
  ctx.rotate(-0.09 + 0.066 * Math.sin(spin));
  ctx.lineJoin = 'round';

  // The two fine streaks lengthen as the disc clears the palms.
  if (age > 0) {
    ctx.save();
    const length = Math.min(1, age / 5);
    ctx.scale(length, 1);
    const wash = ctx.createLinearGradient(-68, 0, -23, 0);
    wash.addColorStop(0, 'rgba(255,176,40,0)');
    wash.addColorStop(1, '#ffe8a1');
    ctx.fillStyle = wash;
    for (const [y, x] of [[-2, -69], [5, -54]]) {
      ctx.beginPath();
      ctx.moveTo(x, y + 1);
      ctx.lineTo(-17, y - 1.5);
      ctx.lineTo(-16, y + 1.3);
      ctx.fill();
    }
    ctx.restore();
  }

  // Gold injection-molded rim with a red-orange undercut.
  const ry = 31 * tilt;
  const band = ctx.createLinearGradient(-32, 0, 32, 0);
  for (const [offset, color] of [[0, '#ae431d'], [.12, '#ff9633'], [.32, '#e3511c'], [.7, '#b43119'], [1, '#73211d']] as const) {
    band.addColorStop(offset, color);
  }
  ctx.beginPath();
  ctx.ellipse(0, -2, 31, ry, 0, Math.PI, tau);
  ctx.lineTo(31, 2);
  ctx.ellipse(0, 2, 31, ry, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = band;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = ink;
  ctx.stroke();

  // Rotor graphics in the plane of the disc. A fixed highlight rides over the spinning face.
  ctx.translate(0, -2);
  ctx.scale(1, tilt);
  function circle(r: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.fill();
  }
  circle(30.7, '#ffb51c');
  circle(28.8, '#ffe377');
  circle(26.5, '#ec721e');
  circle(24.2, '#fff6cc');
  circle(21.8, '#26344a');
  ctx.save();
  ctx.rotate(spin);
  for (let i = 0; i < 3; i++) {
    ctx.rotate(tau / 3);
    ctx.fillStyle = i === 0 ? '#fff8de' : '#ffc326';
    ctx.beginPath();
    ctx.moveTo(1, 1);
    ctx.quadraticCurveTo(6, -17, 20, -4);
    ctx.quadraticCurveTo(10, -6, 1, 1);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 27.9, -.64, -.29);
    ctx.strokeStyle = '#b33519';
    ctx.lineWidth = 3.8;
    ctx.stroke();
  }
  circle(5.5, '#fff4ca');
  ctx.restore();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#fffde2';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 29, 3.42, 4.58);
  ctx.stroke();
  ctx.restore();
}

