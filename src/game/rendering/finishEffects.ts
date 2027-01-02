import { CHARACTERS } from '../characters';
import { waitingForThrowImpact } from '../damianThrows';
import { GROUND_Y, STAGE_HEIGHT, STAGE_WIDTH } from '../engine/constants';
import type { CameraImpact } from '../engine/impactCamera';
import { isFinishShake } from '../engine/screenShake';
import type { CharacterId, MatchState } from '../types';

type Context = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const gold = '#FFD35A';

// The round clock can be frozen by hitstop or already near its end when
// a throw lands. The finish shake starts on the actual knockout contact.
export function knockoutBeat(state: MatchState, impact?: CameraImpact) {
  const { lastRoundOutcome: outcome, shake } = state;
  if (state.phase !== 'ROUND_END' || !outcome || !isFinishShake(shake.kind) || !shake.framesLeft) return;
  if (outcome.kind !== 'KO' && outcome.kind !== 'DOUBLE_KO') return;
  const elapsed = shake.totalFrames - shake.framesLeft;
  const focus = impact?.start === shake.tick - elapsed ? impact : undefined;
  const age = focus?.age ?? elapsed;
  if (age >= shake.totalFrames) return;
  if (outcome.kind === 'DOUBLE_KO') {
    return { age, centers: state.fighters.map(f => ({ x: f.x, y: f.y - 116 })) };
  }
  const loser = state.fighters[1 - outcome.winner];
  if (waitingForThrowImpact(state.fighters[outcome.winner], loser)) return;
  if (shake.kind === 'slamKO') {
    const ground = state.groundImpacts.find(fx => fx.age === elapsed);
    return { age, centers: [{ x: focus?.x ?? ground?.x ?? loser.x, y: GROUND_Y }] };
  }
  const flare = focus ?? state.hitsparks.find(p => p.kind === 'flare' && p.frame === elapsed);
  return { age, centers: [{ x: flare?.x ?? loser.x, y: flare?.y ?? loser.y - 116 }] };
}

export function celebratingFighter(state: MatchState) {
  const outcome = state.lastRoundOutcome;
  const slot = state.phase === 'MATCH_OVER' ? state.winnerSlot
    : state.phase === 'ROUND_END' && outcome && 'winner' in outcome ? outcome.winner : null;
  if (slot !== 0 && slot !== 1) return;
  const f = state.fighters[slot];
  if (f.state === 'VICTORY' && f.y >= GROUND_Y) return f;
}

// Broken shock front and ink rays on the arena plane. The fighters,
// sparks, HUD and text are painted afterwards and keep their contrast.
export function drawKnockout(ctx: Context, state: MatchState, beat: NonNullable<ReturnType<typeof knockoutBeat>>) {
  const t = (beat.age + 1) / state.shake.totalFrames;
  const double = beat.centers.length === 2;
  const reach = double ? 194 : state.isMatchWinningFinish ? 355 : 278;
  const bright = double ? '#95F7FF' : '#FFEE9B';
  const rim = double ? '#009EEB' : '#FF6921';
  const spread = 1 - (1 - t) ** 3;
  const fade = Math.min(1, (1 - t) * 1.65) ** 2;
  ctx.save();
  ctx.globalAlpha = fade * (double ? 0.35 : 0.48);
  ctx.fillStyle = '#080D22';
  ctx.fillRect(0, -STAGE_HEIGHT, STAGE_WIDTH, STAGE_HEIGHT * 2);
  for (const point of beat.centers) {
    ctx.save();
    ctx.translate(point.x, point.y);
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
    halo.addColorStop(0, bright);
    halo.addColorStop(0.46, rim + 'AA');
    halo.addColorStop(1, rim + '00');
    ctx.globalAlpha = fade;
    ctx.fillStyle = halo;
    ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
    for (let i = 0; i < 34; i++) {
      ctx.rotate(TAU / 34);
      const length = reach * (0.61 + (i * 17 % 29) / 35) * (0.45 + spread * 0.6);
      const width = i % 4 ? 4 : 15;
      ctx.globalAlpha = fade * (i % 3 ? 0.86 : 0.54);
      ctx.fillStyle = i % 3 === 0 ? '#160D2B' : i % 2 ? bright : rim;
      ctx.beginPath();
      ctx.moveTo(length * 0.64 * spread, 0);
      ctx.lineTo(length * 0.61, -width);
      ctx.lineTo(length, 0);
      ctx.lineTo(length * 0.53, width * 0.35);
      ctx.fill();
    }
    ctx.lineWidth = 6 * (1 - t);
    ctx.strokeStyle = bright;
    ctx.globalAlpha = fade;
    for (let i = 0; i < 7; i++) {
      const a = i * TAU / 7 + t * 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, reach * (0.21 + spread * 0.62), a, a + 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

// Shared by the live winner and the smaller results canvas. The origin is
// under the planted feet. Paper paths use the frame clock, never random().
export function drawVictoryLight(
  ctx: Context, id: CharacterId, x: number, y: number, clock: number, strength: number, scale = 1,
) {
  if (strength <= 0) return;
  const accent = CHARACTERS[id].accentColor;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const halo = ctx.createRadialGradient(0, -139, 12, 0, -139, 214);
  halo.addColorStop(0, '#FFF4BA');
  halo.addColorStop(0.46, accent + 'B0');
  halo.addColorStop(1, accent + '00');
  ctx.globalAlpha = 0.84 * strength;
  ctx.fillStyle = halo;
  ctx.fillRect(-214, -353, 428, 428);

  const rays = ctx.createLinearGradient(0, -6, 0, -394);
  rays.addColorStop(0, accent + '00');
  rays.addColorStop(0.4, '#FFE9A4');
  rays.addColorStop(1, gold + '00');
  ctx.fillStyle = rays;
  for (let i = -4; i <= 4; i++) {
    const angle = i * 64 + 24 * Math.sin(clock / 32 + i);
    ctx.globalAlpha = strength * (i % 2 ? 0.22 : 0.37);
    ctx.beginPath();
    ctx.moveTo(i * 8, -4);
    ctx.lineTo(angle - 14, -394);
    ctx.lineTo(angle + 14, -394);
    ctx.fill();
  }
  for (let i = 0; i < 2; i++) {
    ctx.globalAlpha = strength * (i ? 0.84 : 0.66);
    ctx.strokeStyle = i ? gold : accent;
    ctx.lineWidth = i ? 2 : 5;
    const start = clock * 0.036 + Math.PI * i;
    for (const half of [0, Math.PI]) {
      ctx.beginPath();
      ctx.ellipse(0, 1, 105 + 13 * i, 14 + 5 * i, 0, start + half, start + half + 2.54);
      ctx.stroke();
    }
  }

  for (let i = 0; i < 48; i++) {
    const t = (clock + i * 53) % 131 / 131;
    const spin = t * 14 + i;
    const px = (i % 2 ? 1 : -1) * (52 + (i * i * 11 + i * 17) % 143) + 21 * Math.sin(spin * 0.6);
    const py = 19 - 382 * t;
    ctx.globalAlpha = strength * Math.min(1, t * 6, (1 - t) * 6);
    ctx.fillStyle = i % 5 === 0 ? '#FFFEED' : i % 3 ? gold : accent;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(spin);
    const w = 1 + 3 * Math.abs(Math.cos(spin));
    if (id === 'lorena') {
      ctx.beginPath();
      ctx.ellipse(0, 0, w, 6, 0, 0, TAU);
      ctx.fill();
    } else if (id === 'dylan') {
      ctx.fillRect(-w, -6, w * 2, 12);
      ctx.fillRect(-6, -1, 12, 2);
    } else {
      ctx.fillRect(-w, -5, 2 * w, 10);
    }
    ctx.restore();
  }
  ctx.restore();
}
