import { CHARACTERS } from '../characters';
import { COMBO_FRAMES, COUNTER_FRAMES, comboMilestone, criticalPulse, isCritical } from '../matchFeedback';
import { GRAB_ESCAPE_ADVANTAGE, RISE, STAGE_WIDTH } from '../engine/constants';
import { COUNTERS } from '../engine/counters';
import type { CharacterId, FighterRuntime, MatchState } from '../types';
import type { ArenaId } from '../venues';
import { versusPortrait } from '../versus';

// Raised fists and jump arcs are framed to stay below y = 90, so everything
// except combat callouts has to end above that line.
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

function drawFace(ctx: CanvasRenderingContext2D, id: CharacterId, isLeft: boolean, pulse: number) {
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
  if (pulse > 0) {
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#FF5A50';
    ctx.shadowColor = '#FF142C';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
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

// Keep the warning inside the depleted part of the gauge. The HP number,
// trailing damage and the last sliver of life all remain visible.
function drawCriticalWarning(ctx: CanvasRenderingContext2D, isLeft: boolean, trail: number, pulse: number) {
  const { x, y, w, h } = BAR;
  ctx.save();
  if (!isLeft) {
    ctx.translate(STAGE_WIDTH, 0);
    ctx.scale(-1, 1);
  }
  // A large trailing damage segment can briefly leave too little room
  // for the label. Use the free strip next to the numeric readout then.
  const empty = w * (1 - trail);
  const space = empty < 100 ? 93 : empty;
  ctx.translate(empty < 100 ? x + 93 : x, empty < 100 ? y + h + 5 : y);
  ctx.beginPath();
  ctx.rect(0, 0, space, h);
  ctx.clip();

  const wash = ctx.createLinearGradient(0, 0, space, 0);
  wash.addColorStop(0, '#791125');
  wash.addColorStop(0.55, '#320E1E');
  wash.addColorStop(1, '#110F19');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, space, h);
  // A dark break separates the indicator from the red remaining life.
  const end = space - 10;
  if (end > 160) {
    const mid = (end + 94) / 2;
    ctx.beginPath();
    ctx.moveTo(94, 9);
    for (const [dx, dy] of [[-29, 0], [-22, -3], [-17, 0], [-9, 0], [-5, 5],
      [1, -8], [6, 6], [10, 0], [15, 0], [21, -3], [26, 0]]) {
      ctx.lineTo(mid + dx, 9 + dy * (0.72 + pulse * 0.28));
    }
    ctx.lineTo(end, 9);
    ctx.strokeStyle = pulse > 0.5 ? '#FFE2D6' : '#FF5863';
    ctx.lineWidth = 1.5 + pulse;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  trace(ctx, [[0, 0], [93, 0], [85, h], [0, h]]);
  ctx.fillStyle = pulse > 0.5 ? '#F32B32' : '#B70F27';
  ctx.fill();
  // Warning triangle and text still read when the red hue is hard to see.
  trace(ctx, [[9, 15], [16, 2], [23, 15]]);
  ctx.fillStyle = '#FFF7E2';
  ctx.fill();
  ctx.fillStyle = '#7A0D1C';
  ctx.fillRect(15, 6, 2, 5);
  ctx.fillRect(15, 12, 2, 2);
  ctx.translate(55, 0);
  if (!isLeft) ctx.scale(-1, 1);
  ctx.textAlign = 'center';
  ctx.font = `italic 14px ${DISPLAY}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('CRITICAL', 0, 14.5, 55);
  ctx.restore();
}

function drawLifeBar(ctx: CanvasRenderingContext2D, f: FighterRuntime, isLeft: boolean, warning: boolean, pulse: number) {
  const { x, y, w, h } = BAR;
  const hp = Math.max(0, f.health / f.maxHealth);
  const trail = Math.max(hp, f.trailingHealth / f.maxHealth);
  const critical = isCritical(f);

  const housing: Point[] = [[x - 8, y - 4], [x + w + 12, y - 4], [x + w + 12, y + h + 4], [x - 8, y + h + 4]];
  ctx.save();
  if (warning) {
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

  if (warning) drawCriticalWarning(ctx, isLeft, trail, pulse);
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

function drawNameplate(ctx: CanvasRenderingContext2D, f: FighterRuntime, isLeft: boolean, state: MatchState) {
  const tag = state.isDemo ? (isLeft ? 'CPU 1' : 'CPU 2') : isLeft ? 'P1' : state.isLocal ? 'P2' : 'CPU';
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
  ctx.fillStyle = isCritical(f) ? '#FF9A9A' : IVORY;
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

const notices = {
  counter: [COUNTERS.counter.label.toUpperCase(), `+${COUNTERS.counter.damagePercent}%`, 198, '#FFE576', '#FF9C13'],
  punish: [COUNTERS.punish.label.toUpperCase(), `+${COUNTERS.punish.damagePercent}%`, 232, '#FF7949', '#FA3051'],
  perfectBlock: ['PERFECT BLOCK', '0 CHIP', 238, '#95FFF2', '#10DEAE'],
  throwTech: ['THROW TECH', '0 DMG', 207, '#C0F8FF', '#32B6FF'],
  grabEscape: ['GRAB ESCAPE', `+${GRAB_ESCAPE_ADVANTAGE}F`, 214, '#FFE19D', '#FF952E'],
  quickRise: ['QUICK RISE', `-${RISE.quickFrames}F`, 193, '#AFFFF3', '#26D9BC'],
  delayedRise: ['DELAYED RISE', `+${RISE.delayFrames}F`, 221, '#F0CCFF', '#B18CFF'],
  backRise: ['BACK RISE', '', 149, '#C0F8FF', '#32B6FF'],
  reversal: ['REVERSAL', '', 150, '#FFF3A1', '#FF973D'],
  chain: ['CHAIN', '', 155, '#F9FF8F', '#FFBD36'],
  link: ['LINK', '', 142, '#DEFF9D', '#77DE69'],
  specialCancel: ['SPECIAL CANCEL', '', 247, '#FFE28A', '#FF8836'],
  launcher: ['LAUNCHER', '', 199, '#CCF7FF', '#58C0FF'],
  juggle: ['JUGGLE', '', 174, '#F3D7FF', '#B992FF'],
} as const;

function drawCombatNotice(ctx: CanvasRenderingContext2D, f: FighterRuntime, frame: number, reducedMotion: boolean) {
  const prior = (f.defenseFeedback?.hitFrame ?? -1) > (f.counterFeedback?.hitFrame ?? -1)
    ? f.defenseFeedback : f.counterFeedback;
  const hit = f.comboFeedback;
  const notice = hit?.technique && hit.hitFrame > (prior?.hitFrame ?? -1)
    ? { kind: hit.technique, hitFrame: hit.hitFrame, scale: hit.scale } : prior;
  if (!notice) return;
  const age = frame - notice.hitFrame;
  if (age < 0 || age >= COUNTER_FRAMES) return;
  const [label, fixed, width, from, to] = notices[notice.kind];
  const detail = 'scale' in notice ? `${notice.scale}%` : fixed;
  const left = f.slot === 0;
  const combo = f.comboTimer > 0 && comboMilestone(f.comboCount) > 0;
  const slide = reducedMotion ? 0 : 30 * Math.max(0, 1 - age / 6) ** 2;
  ctx.save();
  ctx.translate(left ? 19 - slide : STAGE_WIDTH - width - 19 + slide, combo ? 173 : 95);
  ctx.globalAlpha = Math.min(1, (COUNTER_FRAMES - age) / 10, 'scale' in notice ? f.comboTimer / 8 : 1);
  ctx.transform(1, 0, -0.18, 1, 0, 0);
  ctx.fillStyle = INK;
  ctx.fillRect(-3, -3, width + 6, 39);
  const paint = ctx.createLinearGradient(0, 0, width, 0);
  paint.addColorStop(0, from);
  paint.addColorStop(1, to);
  ctx.fillStyle = paint;
  ctx.fillRect(0, 0, width, 33);
  ctx.fillStyle = INK;
  ctx.fillRect(4, 3, 3, 27);
  ctx.fillRect(10, 3, 2, 27);
  ctx.textAlign = 'center';
  ctx.font = `24px ${DISPLAY}`;
  const body = detail ? width - 61 : width;
  ctx.fillText(label, (body + 14) / 2, 25, body - 21);
  if (detail) {
    ctx.fillRect(width - 61, 2, 59, 29);
    ctx.font = `20px ${DISPLAY}`;
    ctx.fillStyle = IVORY;
    ctx.fillText(detail, width - 32, 24, 50);
  }
  ctx.restore();
}

function drawCombo(ctx: CanvasRenderingContext2D, f: FighterRuntime, frame: number) {
  const level = comboMilestone(f.comboCount);
  if (!level || !f.comboTimer) return;
  const left = f.slot === 0;
  const age = frame - (f.comboFeedback?.hitFrame ?? frame);
  const fresh = Math.max(0, 1 - age / 10);
  const milestone = f.comboCount === level;
  const burst = milestone ? fresh : fresh * 0.38;
  const accent = left ? GOLD : CYAN;
  const hot = left ? '#FF6815' : '#008CF4';
  const tip = level >= 8 ? '#FF374D' : level >= 5 ? '#FF8622' : hot;
  const count = String(f.comboCount);
  const damage = Math.round(f.comboFeedback?.damage ?? 0);

  ctx.save();
  ctx.globalAlpha = Math.min(1, f.comboTimer / 8);
  // Reserve space for the largest pop on both sides. Only the number
  // scales, so the damage and timer stay still during rapid chains.
  const fontSize = level >= 8 ? 68 : level >= 5 ? 63 : level >= 3 ? 58 : 54;
  const countFont = `italic ${fontSize}px ${DISPLAY}`;
  ctx.font = countFont;
  const countWidth = Math.min(95, Math.ceil(ctx.measureText('8'.repeat(count.length)).width)) + 26;
  const width = countWidth + 135;
  ctx.translate(left ? 22 : STAGE_WIDTH - 22 - width, 131);
  ctx.rotate(-0.04);

  // Layered speed lines and torn ink silhouette.
  trace(ctx, [[-9, 19], [9, -24], [width - 28, -25], [width + 10, -31],
    [width - 4, -14], [width + 3, -15], [width - 19, 18], [width, 17],
    [width - 42, 25], [-3, 28], [5, 18]]);
  ctx.fillStyle = INK;
  ctx.fill();
  const paint = ctx.createLinearGradient(0, 0, width, 0);
  paint.addColorStop(0, hot);
  paint.addColorStop(0.6, accent);
  paint.addColorStop(1, tip);
  trace(ctx, [[6, -19], [width - 37, -23], [width + 6, -28], [width - 7, -23], [0, -15]]);
  ctx.fillStyle = paint;
  ctx.fill();
  for (let i = 0; i < (level >= 8 ? 3 : level >= 5 ? 2 : 1); i++) {
    const x = width - 16 + 7 * i;
    trace(ctx, [[x, -17], [x + 5, -19], [x - 14, 9], [x - 18, 10]]);
    ctx.fillStyle = i === 0 ? accent : tip;
    ctx.fill();
  }

  const cx = (countWidth - 8) * 0.47;
  if (burst > 0) {
    ctx.save();
    ctx.translate(cx, 0);
    ctx.globalAlpha *= burst;
    const rays = level >= 5 ? 13 : 9;
    for (let i = 0; i < rays; i++) {
      ctx.rotate(2 * Math.PI / rays);
      const r = (i % 2 ? 28 : 35) + (1 - fresh) * 12;
      trace(ctx, [[8, -6], [r, -2], [9, 5]]);
      ctx.fillStyle = i % 2 ? accent : tip;
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.textAlign = 'left';
  ctx.font = `italic 24px ${DISPLAY}`;
  ctx.fillStyle = IVORY;
  ctx.fillText('HIT COMBO!', countWidth, 1, 105);
  ctx.font = `italic 15px ${DISPLAY}`;
  ctx.fillStyle = accent;
  ctx.fillText(`${damage} DMG`, countWidth, 18, 92);

  // The line counts down in active ticks. A fresh hit refills it.
  const track = width - countWidth - 35;
  ctx.fillStyle = '#414350';
  ctx.fillRect(countWidth, 21, track, 3);
  ctx.fillStyle = paint;
  ctx.fillRect(countWidth, 21, track * f.comboTimer / COMBO_FRAMES, 3);

  ctx.translate(cx, 2);
  const pop = 1 + (0.13 + (milestone ? 0.10 : 0)) * fresh ** 2;
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.font = countFont;
  const metal = ctx.createLinearGradient(0, -30, 0, 28);
  metal.addColorStop(0, '#FFFFFF');
  metal.addColorStop(0.48, accent);
  metal.addColorStop(1, tip);
  ctx.fillStyle = metal;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  const maxWidth = countWidth - 23;
  const baseline = fontSize * 0.37;
  ctx.strokeText(count, 0, baseline, maxWidth);
  ctx.fillText(count, 0, baseline, maxWidth);
  ctx.restore();
}

function drawInstruments(ctx: CanvasRenderingContext2D, state: MatchState, leftPulse = 0, rightPulse = 0) {
  for (const f of state.fighters) {
    const isLeft = f.slot === 0;
    drawNameplate(ctx, f, isLeft, state);
    drawRoundStars(ctx, isLeft ? state.p1Rounds : state.p2Rounds, isLeft);
    drawFace(ctx, f.charId, isLeft, isLeft ? leftPulse : rightPulse);
  }
  const round = state.roundNumber >= 3 ? 'FINAL ROUND' : `ROUND ${state.roundNumber}`;
  drawClock(ctx, state.timerSeconds, state.isDemo ? `DEMO · ${round}` : round);
}

// One shallow, device-resolution strip per match canvas. Leave the draining
// gauges, combo timers and critical pulses on the live rendering path.
const strips = new WeakMap<CanvasRenderingContext2D, { layer: CanvasRenderingContext2D; key: string }>();

function drawCachedInstruments(ctx: CanvasRenderingContext2D, state: MatchState) {
  const doc = ctx.canvas?.ownerDocument;
  const [a, b] = state.fighters;
  if (!doc || doc.fonts.status === 'loading') {
    drawInstruments(ctx, state);
    return;
  }
  const scale = ctx.getTransform().a;
  const width = ctx.canvas.width;
  const height = Math.ceil(90 * scale);
  let strip = strips.get(ctx);
  if (!strip || strip.layer.canvas.width !== width || strip.layer.canvas.height !== height) {
    const surface = doc.createElement('canvas');
    surface.width = width;
    surface.height = height;
    const layer = surface.getContext('2d');
    if (!layer) {
      drawInstruments(ctx, state);
      return;
    }
    strip = { layer, key: '' };
    strips.set(ctx, strip);
  }
  // Include the readiness of each asynchronously loaded portrait.
  const key = [scale, a.charId, !!faceFor(a.charId), a.health, a.maxHealth,
    b.charId, !!faceFor(b.charId), b.health, b.maxHealth,
    state.p1Rounds, state.p2Rounds, state.roundNumber, state.timerSeconds, state.isDemo, state.isLocal].join('|');
  if (strip.key !== key) {
    const { layer } = strip;
    layer.resetTransform();
    layer.clearRect(0, 0, width, height);
    layer.scale(scale, scale);
    layer.imageSmoothingQuality = 'high';
    drawInstruments(layer, state);
    strip.key = key;
  }
  ctx.save();
  ctx.resetTransform();
  ctx.drawImage(strip.layer.canvas, 0, 0);
  ctx.restore();
}

/** `bannerBelow` keeps the strip under the clock free for the time-over result. */
export function drawHud(ctx: CanvasRenderingContext2D, state: MatchState, arena: ArenaId, bannerBelow: boolean, reducedMotion = false): void {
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

  const [left, right] = state.fighters;
  const warnLeft = state.phase === 'FIGHTING' && isCritical(left);
  const warnRight = state.phase === 'FIGHTING' && isCritical(right);
  const leftPulse = warnLeft ? criticalPulse(left, state.frameCount) : 0;
  const rightPulse = warnRight ? criticalPulse(right, state.frameCount) : 0;
  drawLifeBar(ctx, left, true, warnLeft, leftPulse);
  drawLifeBar(ctx, right, false, warnRight, rightPulse);
  if (leftPulse || rightPulse) drawInstruments(ctx, state, leftPulse, rightPulse);
  else drawCachedInstruments(ctx, state);

  // Round and match results announce themselves in the space combos use.
  if (!bannerBelow && state.phase === 'FIGHTING') {
    for (const f of state.fighters) {
      drawCombo(ctx, f, state.frameCount);
      drawCombatNotice(ctx, f, state.frameCount, reducedMotion);
    }
  }
  ctx.restore();
}
