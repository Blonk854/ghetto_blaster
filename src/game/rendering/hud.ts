import { CHARACTERS } from '../characters';
import { COMBO_FRAMES, isCritical } from '../matchFeedback';
import { STAGE_WIDTH } from '../engine/constants';
import type { CharacterId, FighterRuntime, MatchState } from '../types';
import type { ArenaId } from '../venues';
import { versusPortrait } from '../versus';

// Raised fists and jump arcs are framed to stay below y = 90, so everything
// except the combo callout has to end above that line.
const INK = '#07090F';
const IVORY = '#F8F6EB';
const GOLD = '#FFC22E';
const CYAN = '#3DD5FF';
const DISPLAY = 'Impact, "Barlow Condensed", sans-serif';

// Left-side layout. The right side mirrors every x.
const FACE = { x: 8, y: 5, w: 80, h: 76 };
const BAR = { x: 96, y: 35, w: 340, h: 18 };
const BAR_SLANT = 6;

type Point = readonly [number, number];

/** Square crop around each head in the 754 x 941 Versus paintings. */
const FACE_CROP: Record<CharacterId, { x: number; y: number; size: number }> = {
  soy: { x: 120, y: 8, size: 430 },
  damian: { x: 88, y: 4, size: 460 },
  dylan: { x: 84, y: 24, size: 460 },
  lorena: { x: 76, y: 4, size: 480 },
};
const FACE_BAKE = 200;

const faces: Partial<Record<CharacterId, HTMLCanvasElement | null>> = {};

/** Scale each painting once instead of resampling it on every frame. */
function faceFor(id: CharacterId): HTMLCanvasElement | null {
  const known = faces[id];
  if (known !== undefined) return known;
  faces[id] = null;
  if (typeof Image === 'undefined') return null;
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = FACE_BAKE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y, size } = FACE_CROP[id];
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, x, y, size, size, 0, 0, FACE_BAKE, FACE_BAKE);
    faces[id] = canvas;
  };
  image.src = versusPortrait(id);
  return null;
}

function trace(ctx: CanvasRenderingContext2D, points: readonly Point[], isLeft = true) {
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    const px = isLeft ? x : STAGE_WIDTH - x;
    if (i === 0) ctx.moveTo(px, y);
    else ctx.lineTo(px, y);
  });
  ctx.closePath();
}

function steel(ctx: CanvasRenderingContext2D, y: number, h: number) {
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#E5E9EE');
  grad.addColorStop(0.3, '#7C8795');
  grad.addColorStop(0.55, '#3A434F');
  grad.addColorStop(1, '#9AA5B1');
  return grad;
}

function outlined(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

function drawFace(ctx: CanvasRenderingContext2D, id: CharacterId, isLeft: boolean) {
  const { x, y, w, h } = FACE;
  const frame: Point[] = [
    [x + 11, y], [x + w - 6, y], [x + w, y + 7], [x + w - 5, y + h - 11],
    [x + w - 15, y + h], [x + 5, y + h], [x, y + h - 8], [x + 4, y + 9],
  ];
  const accent = isLeft ? GOLD : CYAN;
  const back = ctx.createLinearGradient(0, y, 0, y + h);
  back.addColorStop(0, isLeft ? '#4A3014' : '#123F55');
  back.addColorStop(1, '#0B0F18');

  trace(ctx, frame, isLeft);
  ctx.fillStyle = back;
  ctx.fill();

  ctx.save();
  ctx.clip();
  const face = faceFor(id);
  if (face) {
    // All four paintings look right, so only the right-hand fighter is flipped.
    if (!isLeft) {
      ctx.translate(STAGE_WIDTH, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(face, x, y + 1, w, w);
  }
  ctx.restore();

  trace(ctx, frame, isLeft);
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

/** Gauge section from the clock outward. Its outer end is slanted. */
function gauge(ctx: CanvasRenderingContext2D, from: number, to: number, isLeft: boolean) {
  const inner = BAR.x + BAR.w;
  const at = (pct: number, slant: number) => Math.min(inner, Math.max(BAR.x, inner - BAR.w * pct + slant));
  const start = from > 0 ? BAR_SLANT : 0;
  trace(ctx, [
    [at(to, BAR_SLANT), BAR.y], [at(from, start), BAR.y],
    [at(from, 0), BAR.y + BAR.h], [at(to, 0), BAR.y + BAR.h],
  ], isLeft);
}

function drawLifeBar(ctx: CanvasRenderingContext2D, f: FighterRuntime, isLeft: boolean, frameCount: number) {
  const { x, y, w, h } = BAR;
  const hp = Math.max(0, f.health / f.maxHealth);
  const trail = Math.max(hp, f.trailingHealth / f.maxHealth);
  const critical = isCritical(f);
  const pulse = critical ? 0.5 + 0.5 * Math.sin(frameCount * 0.22) : 0;

  const housing: Point[] = [[x - 8, y - 4], [x + w + 12, y - 4], [x + w + 12, y + h + 4], [x - 8, y + h + 4]];
  ctx.save();
  if (critical) {
    ctx.shadowColor = `rgba(239, 68, 68, ${(0.55 + pulse * 0.4).toFixed(2)})`;
    ctx.shadowBlur = 8 + pulse * 12;
  }
  trace(ctx, housing, isLeft);
  ctx.fillStyle = steel(ctx, y - 4, h + 8);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  trace(ctx, [[x - 3, y - 1], [x + w + 6, y - 1], [x + w + 6, y + h + 1], [x - 3, y + h + 1]], isLeft);
  ctx.fillStyle = '#10141B';
  ctx.fill();

  if (trail > hp) {
    gauge(ctx, hp, trail, isLeft);
    ctx.fillStyle = critical ? '#8F1420' : '#DC2626';
    ctx.fill();
  }

  if (hp > 0) {
    const inner = isLeft ? x + w : STAGE_WIDTH - x - w;
    const outer = isLeft ? x : STAGE_WIDTH - x;
    const fill = ctx.createLinearGradient(outer, 0, inner, 0);
    if (critical) {
      fill.addColorStop(0, '#B91C1C');
      fill.addColorStop(1, pulse > 0.5 ? '#FF5A5A' : '#EF2B34');
    } else {
      fill.addColorStop(0, '#FFE04A');
      fill.addColorStop(1, '#FF8A1C');
    }
    gauge(ctx, 0, hp, isLeft);
    ctx.fillStyle = fill;
    ctx.fill();

    // Gloss along the top and shade below give the flat gradient a bevel.
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.fillRect(0, y + 1, STAGE_WIDTH, 4);
    ctx.fillStyle = 'rgba(80, 10, 0, 0.26)';
    ctx.fillRect(0, y + h - 5, STAGE_WIDTH, 5);
    ctx.restore();
  }
}

function drawNameplate(ctx: CanvasRenderingContext2D, f: FighterRuntime, isLeft: boolean, isDemo?: boolean) {
  const tag = isDemo ? (isLeft ? 'CPU 1' : 'CPU 2') : isLeft ? 'P1' : 'CPU';
  ctx.font = `italic 13px ${DISPLAY}`;
  const tagW = Math.ceil(ctx.measureText(tag).width) + 14;
  const x = BAR.x + 2;
  trace(ctx, [[x + 4, 11], [x + tagW, 11], [x + tagW - 4, 27], [x, 27]], isLeft);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = isLeft ? GOLD : CYAN;
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  const tagX = x + tagW / 2;
  ctx.fillText(tag, isLeft ? tagX : STAGE_WIDTH - tagX, 24);

  ctx.font = `italic 22px ${DISPLAY}`;
  ctx.textAlign = isLeft ? 'left' : 'right';
  ctx.fillStyle = IVORY;
  const nameX = x + tagW + 7;
  outlined(ctx, CHARACTERS[f.charId].name.toUpperCase(), isLeft ? nameX : STAGE_WIDTH - nameX, 27, 4);

  // Exact health, so the gauge never relies on color alone.
  const plate = BAR.y + BAR.h + 4;
  trace(ctx, [[BAR.x - 6, plate], [BAR.x + 92, plate], [BAR.x + 80, plate + 16], [BAR.x - 6, plate + 16]], isLeft);
  ctx.fillStyle = 'rgba(12, 16, 23, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#7C8795';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = `italic 13px ${DISPLAY}`;
  ctx.fillStyle = f.health > 0 && f.health / f.maxHealth < 0.2 ? '#FF9A9A' : IVORY;
  const hpX = BAR.x + 2;
  ctx.fillText(`${Math.ceil(Math.max(0, f.health))}/${f.maxHealth}`, isLeft ? hpX : STAGE_WIDTH - hpX, plate + 13);
}

function drawRoundStars(ctx: CanvasRenderingContext2D, won: number, isLeft: boolean) {
  for (let i = 0; i < 2; i++) {
    // Wins fill outward from the clock.
    const cx = 408 - i * 25;
    const points: Point[] = [];
    for (let p = 0; p < 10; p++) {
      const r = p % 2 ? 4.3 : 10;
      const angle = -Math.PI / 2 + (p * Math.PI) / 5;
      points.push([cx + Math.cos(angle) * r, 72 + Math.sin(angle) * r]);
    }
    ctx.save();
    trace(ctx, points, isLeft);
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();
    if (i < won) {
      ctx.shadowColor = 'rgba(255, 176, 32, 0.9)';
      ctx.shadowBlur = 8;
    }
    ctx.fillStyle = i < won ? '#FFD23C' : '#1B212B';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = i < won ? '#FFF0A8' : '#94A0AE';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawClock(ctx: CanvasRenderingContext2D, seconds: number, label: string) {
  const cx = STAGE_WIDTH / 2;
  for (const isLeft of [true, false]) {
    trace(ctx, [[410, 18], [444, 18], [444, 58], [434, 50]], isLeft);
    ctx.fillStyle = steel(ctx, 18, 40);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    trace(ctx, [[420, 23], [444, 23], [444, 48], [438, 45]], isLeft);
    ctx.fillStyle = '#1A2029';
    ctx.fill();
  }

  const shell: Point[] = [
    [cx - 32, 6], [cx + 32, 6], [cx + 41, 16], [cx + 36, 56],
    [cx + 28, 64], [cx - 28, 64], [cx - 36, 56], [cx - 41, 16],
  ];
  trace(ctx, shell);
  const face = ctx.createLinearGradient(0, 6, 0, 64);
  face.addColorStop(0, '#2B323D');
  face.addColorStop(1, '#0A0D13');
  ctx.fillStyle = face;
  ctx.fill();
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = steel(ctx, 6, 58);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `45px ${DISPLAY}`;
  ctx.fillStyle = seconds <= 15 ? '#FF4B4B' : IVORY;
  outlined(ctx, String(seconds).padStart(2, '0'), cx, 52, 5);

  // The longer demo label still has to clear the round stars.
  ctx.font = `italic ${label.length > 11 ? 11 : 14}px ${DISPLAY}`;
  const half = Math.max(44, ctx.measureText(label).width / 2 + 13);
  trace(ctx, [
    [cx - half + 6, 67], [cx + half - 6, 67], [cx + half, 75],
    [cx + half - 6, 84], [cx - half + 6, 84], [cx - half, 75],
  ]);
  ctx.fillStyle = '#0D1016';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = '#D79A22';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FFD65A';
  ctx.fillText(label, cx, label.length > 11 ? 79.5 : 80.5);
}

function drawCombo(ctx: CanvasRenderingContext2D, f: FighterRuntime, isLeft: boolean) {
  if (f.comboCount < 2) return;
  const age = COMBO_FRAMES - f.comboTimer;
  const pop = 1 + 0.35 * Math.max(0, 1 - age / 7) ** 2;
  const count = String(f.comboCount);

  ctx.save();
  ctx.globalAlpha = Math.min(1, f.comboTimer / 8);
  ctx.font = `italic 52px ${DISPLAY}`;
  const countW = ctx.measureText(count).width;
  ctx.font = `italic 25px ${DISPLAY}`;
  const width = countW + 10 + ctx.measureText('HIT COMBO!').width;
  ctx.translate(isLeft ? 24 : STAGE_WIDTH - 24 - width, 148);
  ctx.rotate(-0.085);
  ctx.scale(pop, pop);

  // Tapered paint strokes under the lettering.
  const paint = ctx.createLinearGradient(0, 0, width, 0);
  paint.addColorStop(0, isLeft ? '#FF6A1A' : '#0E7FD0');
  paint.addColorStop(1, isLeft ? '#FFC22E' : '#5CE4FF');
  for (const [color, grow] of [[INK, 3], [paint, 0]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-8 - grow, 11 + grow);
    ctx.lineTo(18, -1 - grow);
    ctx.lineTo(width + 16 + grow * 3, 0);
    ctx.lineTo(width - 22, 5 + grow);
    ctx.lineTo(width - 2 + grow, 7 + grow);
    ctx.lineTo(width * 0.45, 10 + grow);
    ctx.closePath();
    ctx.fill();
  }

  const metal = ctx.createLinearGradient(0, -42, 0, 2);
  metal.addColorStop(0, isLeft ? '#FFF08A' : '#E4FBFF');
  metal.addColorStop(0.5, isLeft ? '#FFC22E' : '#5CE4FF');
  metal.addColorStop(1, isLeft ? '#FF7A12' : '#1590E0');
  ctx.textAlign = 'left';
  ctx.font = `italic 52px ${DISPLAY}`;
  ctx.fillStyle = metal;
  outlined(ctx, count, 0, 0, 8);
  ctx.font = `italic 25px ${DISPLAY}`;
  ctx.fillStyle = IVORY;
  outlined(ctx, 'HIT COMBO!', countW + 10, -5, 6);
  ctx.restore();
}

/** `bannerBelow` keeps the strip under the clock free for the time-over result. */
export function drawHud(ctx: CanvasRenderingContext2D, state: MatchState, arena: ArenaId, bannerBelow: boolean): void {
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Keep names readable as bright signs, rooftops and moonlight pass behind them.
  if (arena !== 'dylan') {
    const shade = ctx.createLinearGradient(0, 0, 0, 116);
    shade.addColorStop(0, 'rgba(5, 12, 27, 0.5)');
    shade.addColorStop(0.55, 'rgba(5, 12, 27, 0.68)');
    shade.addColorStop(1, 'rgba(5, 12, 27, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, STAGE_WIDTH, 116);
  }

  for (const f of state.fighters) {
    const isLeft = f.slot === 0;
    drawLifeBar(ctx, f, isLeft, state.frameCount);
    drawNameplate(ctx, f, isLeft, state.isDemo);
    drawRoundStars(ctx, isLeft ? state.p1Rounds : state.p2Rounds, isLeft);
    drawFace(ctx, f.charId, isLeft);
  }

  const round = state.roundNumber >= 3 ? 'FINAL ROUND' : `ROUND ${state.roundNumber}`;
  drawClock(ctx, state.timerSeconds, state.isDemo ? `DEMO · ${round}` : round);

  // Round and match results announce themselves in the space combos use.
  if (!bannerBelow && state.phase === 'FIGHTING') {
    for (const f of state.fighters) drawCombo(ctx, f, f.slot === 0);
  }
  ctx.restore();
}
