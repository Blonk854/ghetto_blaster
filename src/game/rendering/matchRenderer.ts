import { drawBannerPlate, drawBannerTitle, type BannerPlate } from './finishBanner';
import { celebratingFighter, drawKnockout, drawVictoryLight, knockoutBeat } from './finishEffects';
import { drawProjectileWake, drawSpecialFocus } from './specialEnergy';
import { drawSpecialMotion } from './specialMotion';
import { drawFootwork } from './footwork';
import { drawCollisionFlare, drawCollisionRing, drawDiscFragment } from './collisionEffects';
import { drawGuard, drawStrike, drawStrikeShard, drawSwingWake } from './strikeEffects';
import { drawGroundDebris, drawGroundWaves } from './groundEffects';
import { drawLimbTrails, drawSpinEchoes } from './attackTrails';
import { CHARACTERS } from '../characters';
import {
  airTossPose, airTossTurn, bellyUp, chestHold, chestPhase, DOUBLE_SUPLEX, doubleSuplexPose, downedFrames, faceGrabLift, isAirToss, isChestGrab, isDoubleSuplex, isGrounder, isGroundedThrow, isPiledriver, PILEDRIVER, standingBelt, suplexDrop,
  tippedPose, waitingForThrowImpact,
} from '../damianThrows';
import { applyCameraToContext, isOverheadVictory, MatchCameraState } from '../engine/camera';
import { impactView } from '../engine/impactCamera';
import { drawImpactEdges } from './impactCamera';
import { GROUND_Y, STAGE_HEIGHT, STAGE_WIDTH } from '../engine/simulation';
import { spriteRegistry } from '../sprites/spriteRegistry';
import { DOCKSIDE_SLAM } from '../sprites/spriteMetadata';
import { FighterRuntime, MatchState } from '../types';
import { arenaInfo, type ArenaId } from '../venues';
import { arenaReaction } from './arenas/arenaReaction';
import { drawArenaBackground, drawArenaForeground } from './arenas';
import { drawFlyingDisc } from './flyingDisc';
import { drawHud } from './hud';

function fighterDrawX(f: FighterRuntime): number {
  if (f.charId === 'damian' && (f.animId === 'victory' || f.animId === 'victory2' || f.animId === 'defeat')) {
    // The slides span 258 atlas pixels in the front-facing stance.
    const margin = Math.ceil(66 * CHARACTERS.damian.spriteScale);
    return Math.max(margin, Math.min(STAGE_WIDTH - margin, f.x));
  }
  if (f.animId === 'knockout') {
    // The final pose spans 404 atlas pixels. Keep the whole bounce inside either wall.
    const margin = Math.ceil(103 * CHARACTERS[f.charId].spriteScale);
    return Math.max(margin, Math.min(STAGE_WIDTH - margin, f.x));
  }
  if (f.charId === 'damian' && (f.animId === 'knockdown' || f.animId === 'wakeup')) {
    // Keep the head and soles visible at the wall without moving the hurtbox.
    const cell = f.animId === 'wakeup' ? 4 + f.animFrame : f.animFrame;
    const reach = [74, 77, 103, 103, 80, 68, 74][cell];
    const margin = Math.ceil(reach * CHARACTERS.damian.spriteScale);
    return Math.max(margin, Math.min(STAGE_WIDTH - margin, f.x));
  }
  if (f.charId === 'dylan' && f.animId === 'defeat') {
    // The trailing sneaker extends 122 atlas pixels behind the kneeling pose.
    const margin = Math.ceil(62 * CHARACTERS.dylan.spriteScale);
    return Math.max(margin, Math.min(STAGE_WIDTH - margin, f.x));
  }
  if (f.charId === 'dylan' && f.animId === 'victory') {
    // Leave room for the raised fist and both sneakers after a corner finish.
    const margin = Math.ceil(53 * CHARACTERS.dylan.spriteScale);
    return Math.max(margin, Math.min(STAGE_WIDTH - margin, f.x));
  }
  if (f.charId === 'dylan' && (f.animId === 'knockdown' || f.animId === 'wakeup')) {
    // Widen the wall margin as he falls flat, then release it as he rolls upright.
    const reach = f.animId === 'knockdown'
      ? [65, 69, 81, 87, 87, 87, 95][f.animFrame]
      : [84, 57, 55, 65, 65, 41, 42, 53][f.animFrame];
    const margin = Math.ceil(reach * CHARACTERS.dylan.spriteScale);
    return Math.max(margin, Math.min(STAGE_WIDTH - margin, f.x));
  }
  if (f.charId !== 'lorena') return f.x;
  if (f.animId === 'knockdown') {
    // The resting pose spans 328 atlas pixels. Keep her head and shoes inside either wall.
    const reach = Math.ceil(83 * CHARACTERS.lorena.spriteScale);
    return Math.max(reach, Math.min(STAGE_WIDTH - reach, f.x));
  }
  if (f.state !== 'VICTORY') return f.x;
  // The open hands on landing reach 140 atlas pixels from center.
  const reach = Math.ceil(70 * CHARACTERS.lorena.spriteScale) + 3;
  return Math.max(reach, Math.min(STAGE_WIDTH - reach, f.x));
}

function drawFighterShadow(ctx: CanvasRenderingContext2D, f: FighterRuntime) {
  const heightAboveGround = Math.max(0, GROUND_Y - f.y);
  const scale = Math.max(0.45, 1 - heightAboveGround / 280);
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${(0.42 * scale).toFixed(2)})`;
  ctx.beginPath();
  const flat = (f.animId === 'knockout' && f.animFrame !== 0 && f.animFrame !== 2) ||
    (f.charId === 'lorena' && f.animId === 'knockdown' && f.animFrame >= 5) ||
    (f.charId === 'damian' && ((f.animId === 'knockdown' && f.animFrame === 3) ||
      (f.animId === 'wakeup' && f.animFrame === 0))) ||
    (f.charId === 'dylan' && ((f.animId === 'knockdown' && f.animFrame >= 3) ||
      (f.animId === 'wakeup' && f.animFrame === 0)));
  ctx.ellipse(fighterDrawX(f), GROUND_Y + 4, (flat ? 94 : 40) * scale, 9.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEffects(ctx: CanvasRenderingContext2D, state: MatchState) {
  for (const fx of state.effects) {
    if (fx.contact) continue;
    const p = fx.frame / fx.maxFrames;
    const alpha = 1 - p;
    ctx.save();
    ctx.translate(fx.x, fx.y);
    ctx.globalAlpha = alpha;

    if (fx.kind === 'dust') {
      ctx.fillStyle = fx.color;
      const spread = 18 * p;
      ctx.beginPath();
      ctx.arc(-8 - spread, -4 * p, 6 * (1 - p * 0.5), 0, Math.PI * 2);
      ctx.arc(8 + spread, -4 * p, 6 * (1 - p * 0.5), 0, Math.PI * 2);
      ctx.fill();
    } else if (fx.kind === 'block') {
      drawGuard(ctx, fx);
    } else if (fx.kind === 'throwBreak') {
      // Two mirrored wedges peel away from the broken grip.
      const spread = 10 + 58 * (1 - (1 - p) ** 2);
      ctx.lineJoin = 'round';
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.translate(spread, 0);
        ctx.beginPath();
        ctx.moveTo(-14, -27);
        ctx.lineTo(12, 0);
        ctx.lineTo(-14, 27);
        ctx.lineTo(-4, 0);
        ctx.closePath();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#10203E';
        ctx.stroke();
        ctx.fillStyle = fx.color;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#FFFFFF';
      drawCrossStar(ctx, 36 * (1 - p), 6 * (1 - p));
      ctx.fill();
    } else if (fx.kind === 'punchWake' || fx.kind === 'kickWake') {
      drawSwingWake(ctx, fx);
    } else {
      const rays = fx.kind === 'heavyHit' ? 10 : 6;
      const maxR = fx.kind === 'heavyHit' ? 46 : 30;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = fx.kind === 'heavyHit' ? 4 : 3;
      for (let i = 0; i < rays; i++) {
        const ang = (i / rays) * Math.PI * 2 + p * 0.5;
        const r1 = 6 + p * 10;
        const r2 = 14 + p * maxR;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, (1 - p) * (fx.kind === 'heavyHit' ? 16 : 10), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawCrossStar(ctx: CanvasRenderingContext2D, armLen: number, armWidth: number) {
  ctx.beginPath();
  ctx.moveTo(0, -armLen);
  ctx.lineTo(armWidth, -armWidth);
  ctx.lineTo(armLen, 0);
  ctx.lineTo(armWidth, armWidth);
  ctx.lineTo(0, armLen);
  ctx.lineTo(-armWidth, armWidth);
  ctx.lineTo(-armLen, 0);
  ctx.lineTo(-armWidth, -armWidth);
  ctx.closePath();
}

function drawHitsparks(ctx: CanvasRenderingContext2D, state: MatchState) {
  if (state.hitsparks.length === 0) return;

  for (const sp of state.hitsparks) {
    const p = Math.min(1, sp.frame / sp.maxFrames);
    const fade = Math.max(0, 1 - p);

    ctx.save();
    ctx.translate(sp.x, sp.y);

    if (sp.kind === 'flare' && sp.collision) {
      drawCollisionFlare(ctx, sp, sp.collision);
    } else if (sp.kind === 'ring' && sp.collision) {
      drawCollisionRing(ctx, sp, sp.collision);
    } else if (sp.kind === 'ring') {
      const easeOut = 1 - Math.pow(1 - p, 2.2);
      const radius = 6 + sp.length * easeOut;
      ctx.globalAlpha = fade * 0.92;
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = Math.max(0.8, sp.size * (1 - p * 0.65));
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade * 0.65;
      ctx.strokeStyle = sp.coreColor;
      ctx.lineWidth = Math.max(0.6, sp.size * 0.48 * (1 - p * 0.7));
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, radius - 1.5), 0, Math.PI * 2);
      ctx.stroke();
    } else if (sp.strike && sp.attacker) {
      drawStrike(ctx, sp, sp.attacker);
    } else if (sp.kind === 'flare') {
      const popScale = p < 0.25 ? 0.65 + (p / 0.25) * 0.45 : 1.1 - ((p - 0.25) / 0.75) * 0.55;
      const armLen = sp.length * popScale;
      const armW = sp.size * popScale * 0.5;

      ctx.rotate(sp.angle);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade;

      // Outer tinted glow flare
      ctx.fillStyle = sp.color;
      drawCrossStar(ctx, armLen, armW);
      ctx.fill();

      // Secondary diagonal rays for heavy / special hits
      if (sp.tier === 'heavy' || sp.tier === 'special') {
        ctx.save();
        ctx.rotate(Math.PI * 0.25);
        ctx.globalAlpha = fade * 0.72;
        drawCrossStar(ctx, armLen * 0.62, armW * 0.65);
        ctx.fill();
        ctx.restore();
      }

      // Crisp white-hot core
      ctx.globalAlpha = Math.min(1, fade * 1.15);
      ctx.fillStyle = sp.coreColor;
      drawCrossStar(ctx, armLen * 0.58, armW * 0.48);
      ctx.fill();
    } else if (sp.kind === 'streak') {
      const len = Math.max(4, sp.length * (1 - p * 0.42));
      const halfW = Math.max(0.8, sp.size * (1 - p * 0.52));

      ctx.rotate(sp.angle);

      // Subtle dark backing edge so light colors stay legible on bright stages
      ctx.globalAlpha = fade * 0.45;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.beginPath();
      ctx.moveTo(len * 0.5 + 1.5, 0);
      ctx.lineTo(-len * 0.25, halfW + 0.9);
      ctx.lineTo(-len * 0.85, 0);
      ctx.lineTo(-len * 0.25, -halfW - 0.9);
      ctx.closePath();
      ctx.fill();

      // Keep saturated fighter colours readable over a pale hit flash.
      if (!sp.attacker && !sp.collision) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade * 0.95;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.moveTo(len * 0.5, 0);
      ctx.lineTo(-len * 0.25, halfW);
      ctx.lineTo(-len * 0.82, 0);
      ctx.lineTo(-len * 0.25, -halfW);
      ctx.closePath();
      ctx.fill();

      // Bright core filament
      ctx.globalAlpha = fade;
      ctx.fillStyle = sp.coreColor;
      ctx.beginPath();
      ctx.moveTo(len * 0.42, 0);
      ctx.lineTo(-len * 0.15, halfW * 0.45);
      ctx.lineTo(-len * 0.55, 0);
      ctx.lineTo(-len * 0.15, -halfW * 0.45);
      ctx.closePath();
      ctx.fill();
    } else if (sp.kind === 'shard' && sp.discFragment) {
      drawDiscFragment(ctx, sp);
    } else if (sp.kind === 'shard' && sp.attacker) {
      drawStrikeShard(ctx, sp, sp.attacker);
    } else if (sp.kind === 'shard') {
      const len = sp.length * (1 - p * 0.35);
      const w = sp.size * (1 - p * 0.45);

      ctx.rotate(sp.angle);
      ctx.globalAlpha = fade;
      ctx.fillStyle = sp.color;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(len, 0);
      ctx.lineTo(0, w);
      ctx.lineTo(-len * 0.7, 0);
      ctx.lineTo(0, -w);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade * 0.8;
      ctx.fillStyle = sp.coreColor;
      ctx.beginPath();
      ctx.moveTo(len * 0.55, 0);
      ctx.lineTo(0, w * 0.45);
      ctx.lineTo(-len * 0.35, 0);
      ctx.lineTo(0, -w * 0.45);
      ctx.closePath();
      ctx.fill();
    } else {
      // Ember
      const radius = Math.max(0.8, sp.size * (1 - p * 0.55));
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade * 0.85;
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = radius * 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-sp.vx * 1.1, -sp.vy * 1.1);
      ctx.stroke();

      ctx.globalAlpha = fade;
      ctx.fillStyle = sp.coreColor;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawProjectiles(ctx: CanvasRenderingContext2D, state: MatchState, reducedMotion: boolean) {
  for (const pr of state.projectiles) {
    const secondary = pr.secondaryColor ?? pr.color;
    ctx.save();
    ctx.translate(pr.x, pr.y);
    if (!reducedMotion) drawProjectileWake(ctx, pr, state.fighters[pr.ownerSlot]);
    const dir = Math.sign(pr.vx) || 1;
    if (state.fighters[pr.ownerSlot].charId === 'dylan') {
      // Collision advances the shot once on its release tick.
      const lifetime = CHARACTERS.dylan.moves.special1.projectile!.lifetime;
      drawFlyingDisc(ctx, lifetime - 1 - pr.framesLeft, dir, pr.radius);
      ctx.restore();
      continue;
    }
    ctx.scale(dir, 1);

    // Outer energy aura
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.radius * 1.55);
    grad.addColorStop(0, pr.coreColor);
    grad.addColorStop(0.42, secondary);
    grad.addColorStop(0.72, pr.color);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius * 1.55, 0, Math.PI * 2);
    ctx.fill();

    // Trailing speed wisps inside bounding wake
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.moveTo(-pr.radius * 0.2, -pr.radius * 0.56);
    ctx.quadraticCurveTo(-pr.radius * 1.3, -pr.radius * 0.35, -pr.radius * 1.65, 0);
    ctx.quadraticCurveTo(-pr.radius * 1.3, pr.radius * 0.35, -pr.radius * 0.2, pr.radius * 0.56);
    ctx.closePath();
    ctx.fill();

    // Crisp outer sonic crescent
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.arc(2, 0, pr.radius * 0.96, -Math.PI * 0.68, Math.PI * 0.68);
    ctx.quadraticCurveTo(-pr.radius * 0.12, 0, 2 + Math.cos(-Math.PI * 0.68) * pr.radius * 0.96, Math.sin(-Math.PI * 0.68) * pr.radius * 0.96);
    ctx.closePath();
    ctx.fill();

    // Bright crescent wave core
    ctx.globalAlpha = 1;
    ctx.fillStyle = pr.coreColor;
    ctx.beginPath();
    ctx.arc(3.5, 0, pr.radius * 0.68, -Math.PI * 0.72, Math.PI * 0.72);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

interface BannerOptions {
  plate?: BannerPlate;
  belowHud?: boolean;
  alpha?: number;
  scale?: number;
  yOffset?: number;
  insetY?: number;
  eyebrow?: string;
  glowColor?: string;
  beside?: FighterRuntime;
  aboveKO?: FighterRuntime;
}

function drawBanner(
  ctx: CanvasRenderingContext2D,
  mainText: string,
  subText?: string,
  accent = '#FACC15',
  options: BannerOptions = {}
) {
  const { alpha = 1, scale = 1, yOffset = 0, eyebrow, glowColor, belowHud } = options;
  if (alpha <= 0.01) return;

  // Leave the floor clear for Damian's bounce and the winner's overhead pose.
  const fallen = options.aboveKO?.animId === 'knockout' ? options.aboveKO : undefined;
  const side = !belowHud && (options.beside?.charId === 'lorena' || options.beside?.charId === 'damian')
    ? options.beside : undefined;
  const width = fallen || side ? 350 : STAGE_WIDTH;
  const cy = fallen ? 158 : side ? (options.plate ? 150 : 202) : STAGE_HEIGHT * 0.43 + yOffset;
  const inset = options.insetY ?? 0;
  const top = belowHud ? 88 : cy - (eyebrow ? 54 : 48) + inset;
  const height = belowHud ? 36 : (subText ? (eyebrow ? 116 : 106) : 86) - inset * 2;

  ctx.save();
  // During a finishing throw the winner can still be upside down.
  // Keep the side panel above the downed fighter until the pose starts.
  const throwing = options.plate && side?.state === 'ATTACK' && options.aboveKO;
  const right = throwing ? throwing.x > STAGE_WIDTH / 2
    : fallen ? fallen.x > STAGE_WIDTH / 2 : side && side.x < STAGE_WIDTH / 2;
  if (right) {
    ctx.translate(STAGE_WIDTH - width, 0);
  }
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  if (options.plate) {
    drawBannerPlate(ctx, width, top, height, accent, options.plate);
  } else {
    // Tapered arcade banner backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, width, 0);
    bgGrad.addColorStop(0, 'rgba(11, 13, 18, 0.25)');
    bgGrad.addColorStop(0.18, 'rgba(11, 13, 18, 0.86)');
    bgGrad.addColorStop(0.82, 'rgba(11, 13, 18, 0.86)');
    bgGrad.addColorStop(1, 'rgba(11, 13, 18, 0.25)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, top, width, height);

    // Glowing top and bottom accent rails
    const railGrad = ctx.createLinearGradient(0, 0, width, 0);
    railGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    railGrad.addColorStop(0.2, accent);
    railGrad.addColorStop(0.8, accent);
    railGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = railGrad;
    ctx.fillRect(0, top, width, 3);
    ctx.fillRect(0, top + height - 3, width, 3);
  }

  ctx.textAlign = 'center';

  // Keep both full-length poses visible when the winner and loser are standing.
  if (belowHud) {
    const title = [eyebrow, mainText].filter(Boolean).join('  ·  ');
    ctx.font = 'italic 800 24px "Barlow Condensed", sans-serif';
    const titleWidth = Math.min(ctx.measureText(title).width, 470);
    ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
    const detailWidth = subText ? Math.min(ctx.measureText(subText).width, 380) : 0;
    const x = (width - titleWidth - detailWidth - 24) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    if (subText) ctx.fillText(subText, x + titleWidth + 24, top + 24, detailWidth);
    ctx.font = 'italic 800 24px "Barlow Condensed", sans-serif';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(title, x, top + 26, titleWidth);
    ctx.restore();
    return;
  }

  if (eyebrow) {
    ctx.font = '800 13px "Barlow Condensed", sans-serif';
    ctx.fillStyle = accent;
    ctx.fillText(eyebrow, width * 0.5, cy - 30, width - 24);
  }

  // Scaled headline with arcade drop-shadow & optional glow
  ctx.save();
  ctx.translate(width * 0.5, cy + (eyebrow ? 14 : 12));
  ctx.scale(scale, scale);
  if (!options.plate && glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 18;
  } else if (!options.plate) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
    ctx.shadowBlur = 8;
  }
  ctx.font = 'italic 800 56px "Barlow Condensed", sans-serif';
  ctx.fillStyle = '#F8FAFC';
  if (options.plate) {
    ctx.shadowBlur = 0;
    drawBannerTitle(ctx, mainText, (Math.min(width, options.plate.width ?? 560) - 48) / scale, options.plate);
  } else {
    ctx.fillText(mainText, 0, 0);
  }
  ctx.restore();

  if (subText) {
    ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = accent;
    ctx.fillText(subText, width * 0.5, cy + 43, width - 24);
  }

  ctx.restore();
}

function drawCinematicFinishOverlay(ctx: CanvasRenderingContext2D, state: MatchState) {
  if (!state.isMatchWinningFinish) return;
  if (state.phase !== 'ROUND_END' && state.phase !== 'MATCH_OVER') return;

  const intensity =
    state.phase === 'MATCH_OVER'
      ? Math.min(1, 0.65 + state.phaseFrame / 28)
      : Math.min(1, state.phaseFrame / 18);

  ctx.save();
  // Radial spotlight vignette framing the zoomed winner
  const cx = STAGE_WIDTH * 0.5;
  const cy = STAGE_HEIGHT * 0.48;
  const grad = ctx.createRadialGradient(cx, cy, STAGE_HEIGHT * 0.24, cx, cy, STAGE_WIDTH * 0.62);
  grad.addColorStop(0, 'rgba(5, 7, 11, 0)');
  grad.addColorStop(0.65, `rgba(5, 7, 11, ${(0.22 * intensity).toFixed(3)})`);
  grad.addColorStop(1, `rgba(5, 7, 11, ${(0.56 * intensity).toFixed(3)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  ctx.restore();
}

// On the front-facing turn the opponent crosses in front of Damian's torso,
// but the clasped hands still cover the waist. Trace cell 8 from its 2x pivot.
function drawPiledriverGrip(ctx: CanvasRenderingContext2D, f: FighterRuntime): void {
  const scale = CHARACTERS.damian.spriteScale;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing * scale / 2, scale / 2);
  ctx.beginPath();
  ctx.moveTo(-87, -223);
  for (const [x, y] of [
    [-62, -232], [-23, -229], [-15, -239], [0, -241], [16, -240], [25, -229],
    [62, -232], [86, -218], [87, -188], [54, -182], [29, -183], [17, -194],
    [-21, -194], [-37, -182], [-65, -183], [-87, -190],
  ]) ctx.lineTo(x, y);
  ctx.clip();
  spriteRegistry.drawSpriteFrame(ctx, 'damian', 'special3', 7, 0, 0, 1, 2);
  ctx.restore();
}

export function renderMatchScene(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  camera?: MatchCameraState,
  arena: ArenaId = state.fighters[1].charId,
  reducedMotion = false
): void {
  ctx.clearRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  ctx.fillStyle = '#05070B';
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  ctx.save();
  const impact = camera && impactView(camera, state, reducedMotion);
  if (impact) {
    ctx.translate(impact.x, impact.y);
    ctx.scale(impact.scale, impact.scale);
  }

  if (camera) {
    applyCameraToContext(ctx, camera);
  }

  const cameraPan = (camera?.x ?? STAGE_WIDTH / 2) - STAGE_WIDTH / 2;
  // At the top of a wall jump the view can be wider than the painted arena.
  // Keep the backdrop at its native width, anchored to the ground plane.
  ctx.save();
  if (camera && camera.zoom < 1) {
    ctx.translate(STAGE_WIDTH / 2, GROUND_Y);
    ctx.scale(1 / camera.zoom, 1 / camera.zoom);
    ctx.translate(-STAGE_WIDTH / 2, -GROUND_Y);
  }
  arenaReaction(state, state.frameCount, reducedMotion);
  drawArenaBackground(
    ctx,
    arena,
    cameraPan,
    state.frameCount,
    state.timerSeconds,
    state.timerSubFrame,
    state,
    camera?.zoom
  );
  ctx.restore();

  const beat = reducedMotion ? undefined : knockoutBeat(state, camera?.impact);
  if (beat) drawKnockout(ctx, state, beat);
  const champion = !reducedMotion && celebratingFighter(state);
  if (champion) {
    const power = state.phase === 'MATCH_OVER' ? 1
      : Math.min(1, state.phaseFrame / 18) * (state.isMatchWinningFinish ? 0.85 : 0.54);
    drawVictoryLight(ctx, champion.charId, fighterDrawX(champion), champion.y, state.frameCount, power);
  }

  // Shadows on ground plane
  const [f1, f2] = state.fighters;
  drawFighterShadow(ctx, f1);
  drawFighterShadow(ctx, f2);
  drawGroundWaves(ctx, state);
  if (!reducedMotion) drawFootwork(ctx, state, arena);
  if (!reducedMotion) {
    drawSpecialMotion(ctx, f1, f2);
    drawSpecialMotion(ctx, f2, f1);
  }
  drawSpinEchoes(ctx, state);

  // Render defending/idle fighter first, attacking fighter on top
  const drawOrder: [FighterRuntime, FighterRuntime] =
    f2.state === 'ATTACK' && f1.state !== 'ATTACK' ? [f1, f2] : [f2, f1];
  if (isPiledriver(drawOrder[1]) && drawOrder[1].animFrame === 7 && drawOrder[0].bodyToss) {
    drawOrder.reverse();
  }

  for (const f of drawOrder) {
    drawLimbTrails(ctx, state, f);
    const cfg = CHARACTERS[f.charId];
    // The painted throw turns back. Mirror the pivot for forward throws without reversing inputs.
    const forwardThrow = f.charId === 'soy' && (f.animId === 'shoulderThrow' || f.animId === 'hipThrow') &&
      f.animFrame >= 2 && f.currentMove && f.currentMove.knockbackX > 0;
    // The windup reaches behind his back. Mirror it so both hands hold the opponent in front.
    const windup = isGrounder(f) && f.animId === 'grounder' && f.animFrame === 0;
    // The toss was painted reaching left, toward an opponent on that side.
    const tossing = f.animId === 'aerialShoulderToss';
    const spriteFacing = forwardThrow || windup || tossing ? (f.facing === 1 ? -1 : 1) : f.facing;
    const shakeX =
      f.hitShakeFrames > 0
        ? (f.hitShakeFrames % 2 === 0 ? 1 : -1) * Math.min(5, Math.ceil(f.hitShakeFrames * 0.6))
        : 0;
    const flash =
      f.hitFlashFrames > 0
        ? {
            color: f.hitFlashColor,
            alpha: Math.min(0.85, 0.25 + f.hitFlashFrames * 0.08),
          }
        : undefined;

    // Rotate the caught fighter around the waist, behind Damian's clasped hands.
    const thrower = state.fighters[1 - f.slot];
    const spinning = isPiledriver(thrower);
    if (f.bodyToss?.slamImpactTick !== undefined && (thrower.animId === 'special2' || spinning)) {
      const { scoop, lift } = spinning ? PILEDRIVER : DOCKSIDE_SLAM;
      const turn = Math.max(0, Math.min(1, (thrower.stateFrame - scoop + 1) / (lift - scoop + 1)));
      const center = { soy: 113, lorena: 97, dylan: 103, damian: 121 }[f.charId];
      ctx.save();
      const seated = spinning && thrower.stateFrame >= PILEDRIVER.impact;
      ctx.translate(f.x, f.y - center + (seated && f.charId === 'soy' ? 8 : 0));
      ctx.rotate(thrower.facing * Math.PI * turn);
      if (spinning && (thrower.animFrame === 5 || thrower.animFrame === 7)) ctx.scale(0.68, 1);
      const reversed = spinning && thrower.animFrame === 6;
      spriteRegistry.drawSpriteFrame(ctx, f.charId, f.charId === 'soy' ? 'hitstun' : 'idle',
        0, 0, center, reversed ? thrower.facing : thrower.facing === 1 ? -1 : 1, cfg.spriteScale);
      ctx.restore();
      if (spinning && thrower.animFrame === 7) drawPiledriverGrip(ctx, thrower);
      continue;
    }

    // Hang from the belt through an air catch, then turn over in flight after the release.
    if (f.bodyToss && (f.bodyToss.flight !== undefined || isAirToss(thrower))) {
      const flying = f.bodyToss.flight !== undefined;
      const hold = bellyUp[f.charId];
      const belt = flying ? hold.belt : standingBelt[f.charId];
      const degrees = flying ? airTossTurn(f) + hold.tilt
        : airTossPose(thrower.stateFrame).degrees * Math.min(1, f.stateFrame / 3);
      ctx.save();
      ctx.translate(f.x + shakeX, f.y - belt);
      ctx.rotate(f.facing * degrees * Math.PI / 180);
      spriteRegistry.drawSpriteFrame(ctx, f.charId, flying ? 'knockdown' : 'hitstun', flying ? hold.frame : 0,
        flying ? -hold.x * f.facing : 0, belt, f.facing, cfg.spriteScale, flash);
      ctx.restore();
      continue;
    }

    // Turn the opponent at the belt while Damian lifts or slams him. He is upright until then.
    const pose = f.bodyToss && tippedPose(thrower);
    if (pose) {
      const hold = bellyUp[f.charId];
      ctx.save();
      ctx.translate(f.x, GROUND_Y - pose.height);
      ctx.rotate(pose.facing * (pose.degrees + hold.tilt) * Math.PI / 180);
      spriteRegistry.drawSpriteFrame(ctx, f.charId, 'knockdown', hold.frame,
        -hold.x * pose.facing, hold.belt, pose.facing, cfg.spriteScale);
      ctx.restore();
      continue;
    }
    if (f.bodyToss && isDoubleSuplex(thrower) && thrower.stateFrame >= DOUBLE_SUPLEX.turn) {
      const hold = doubleSuplexPose(thrower.stateFrame, thrower.facing);
      ctx.save();
      ctx.translate(f.x, GROUND_Y);
      if (hold.kind === 'down') {
        const [impact, flat] = downedFrames[f.charId];
        spriteRegistry.drawSpriteFrame(ctx, f.charId, 'knockdown',
          thrower.stateFrame < DOUBLE_SUPLEX.slam + 6 ? impact : flat, 0, 0, f.facing, cfg.spriteScale);
      } else {
        // Lean over Damian's shoulder from the waist on the way up.
        const belt = standingBelt[f.charId];
        ctx.translate(0, -hold.height - belt);
        ctx.rotate(f.facing * hold.degrees * Math.PI / 180);
        spriteRegistry.drawSpriteFrame(ctx, f.charId, 'hitstun', 0, 0, belt, f.facing, cfg.spriteScale);
      }
      ctx.restore();
      continue;
    }
    if (f.bodyToss && isGroundedThrow(thrower)) {
      const recoil = isChestGrab(thrower) && thrower.stateFrame >= 6;
      spriteRegistry.drawSpriteFrame(ctx, f.charId, recoil ? 'closeHeadHit' : 'hitstun',
        recoil ? chestHold[f.charId][chestPhase(thrower.stateFrame)].frame : 0,
        f.x + shakeX, f.y, f.facing, cfg.spriteScale, flash);
      continue;
    }

    // Rotate the caught fighter around the belt until Dylan's throw hits the floor.
    if (f.bodyToss?.dylanRotation !== undefined) {
      const hips = 64 * cfg.spriteScale;
      ctx.save();
      ctx.translate(f.x, f.y - hips);
      ctx.rotate(f.bodyToss.dylanRotation * Math.PI / 180);
      spriteRegistry.drawSpriteFrame(ctx, f.charId, 'hitstun', Math.min(2, Math.floor(f.stateFrame / 5)),
        0, hips, thrower.facing === 1 ? -1 : 1, cfg.spriteScale, flash);
      ctx.restore();
      continue;
    }

    // Subtle invulnerability blink during wakeup/invuln
    if (f.invulnFrames > 0 && Math.floor(f.invulnFrames / 2) % 2 === 1) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      spriteRegistry.drawSpriteFrame(
        ctx,
        f.charId,
        f.animId,
        f.animFrame,
        fighterDrawX(f) + shakeX,
        f.y,
        spriteFacing,
        cfg.spriteScale,
        flash
      );
      ctx.restore();
    } else {
      spriteRegistry.drawSpriteFrame(
        ctx,
        f.charId,
        f.animId,
        f.animFrame,
        fighterDrawX(f) + shakeX,
        f.y + suplexDrop(f) - faceGrabLift(thrower, f),
        spriteFacing,
        cfg.spriteScale,
        flash
      );
    }
    if (!reducedMotion) drawSpecialFocus(ctx, f);
  }

  drawProjectiles(ctx, state, reducedMotion);
  drawEffects(ctx, state);
  drawGroundDebris(ctx, state, arena);
  drawHitsparks(ctx, state);
  drawArenaForeground(
    ctx,
    arena,
    state.cameraX,
    state.frameCount,
    state.timerSeconds,
    state.timerSubFrame
  );

  ctx.restore();

  drawImpactEdges(ctx, impact);
  drawCinematicFinishOverlay(ctx, state);

  // HUD sits stably above screen shake
  const damianTimeout = state.fighters.some(f => f.charId === 'damian' && f.state === 'DEFEAT');
  drawHud(ctx, state, arena, damianTimeout, reducedMotion);

  // Phase banners
  if (state.phase === 'INTRO') {
    // Keep the countdown above both fighters, including Damian mirror matches.
    if (state.phaseFrame < 58) {
      const isFinalRound = state.roundNumber >= 3;
      const title = isFinalRound ? 'FINAL ROUND' : `ROUND ${state.roundNumber}`;
      const fadeInT = Math.min(1, state.phaseFrame / 18);
      const easeOut = 1 - Math.pow(1 - fadeInT, 3);
      const fadeOutT = Math.min(1, Math.max(0, (58 - state.phaseFrame) / 10));
      const alpha = easeOut * fadeOutT;
      const scale = 1 + (1 - easeOut) * 0.14;
      const yOffset = -96;
      ctx.save();
      if (state.fighters.some(f => f.charId === 'damian')) {
        // Leave clearance between the round title and Damian's upright curls.
        ctx.translate(STAGE_WIDTH / 2, 128);
        ctx.scale(0.8, 0.8);
        ctx.translate(-STAGE_WIDTH / 2, -(STAGE_HEIGHT * 0.43 + yOffset));
      }
      drawBanner(
        ctx,
        title,
        arenaInfo(arena).arenaName.toUpperCase(),
        isFinalRound ? '#FB7185' : '#FACC15',
        {
          alpha,
          scale,
          yOffset,
          insetY: 7,
          plate: reducedMotion ? undefined : {
            age: state.phaseFrame, tone: isFinalRound ? 'red' : 'gold', width: 484,
          },
          eyebrow: isFinalRound ? 'DECIDING BOUT · MATCH POINT' : 'GET READY',
          glowColor: isFinalRound
            ? 'rgba(251, 113, 133, 0.55)'
            : 'rgba(250, 204, 21, 0.45)',
        }
      );
      ctx.restore();
    } else {
      const fightFrame = state.phaseFrame - 58;
      const popInT = Math.min(1, fightFrame / 8);
      const easePop = 1 - Math.pow(1 - popInT, 3);
      const fadeOutT = Math.min(1, Math.max(0, (96 - state.phaseFrame) / 8));
      drawBanner(ctx, 'FIGHT!', undefined, '#34D399', {
        plate: reducedMotion ? undefined : { age: fightFrame, tone: 'mint', width: 318 },
        alpha: easePop * fadeOutT,
        scale: 1 + (1 - easePop) * 0.22,
        yOffset: -96,
        glowColor: 'rgba(52, 211, 153, 0.55)',
      });
    }
  } else if (state.phase === 'ROUND_END' && state.lastRoundOutcome) {
    const o = state.lastRoundOutcome;
    const plate: BannerPlate | undefined = reducedMotion ? undefined : {
      age: state.phaseFrame,
      tone: o.kind === 'DOUBLE_KO' || o.kind === 'TIME_DRAW' ? 'ice' : 'gold',
    };
    // Leave the raised hands and face visible above the banner.
    const overheadVictory = state.fighters.some(isOverheadVictory);
    const standingTimeOver = state.fighters.some(f => f.charId !== 'dylan' && f.state === 'DEFEAT');
    const kneeling = state.fighters.some(f => f.charId === 'dylan' && f.state === 'DEFEAT');
    const yOffset = overheadVictory ? 210 : kneeling ? -96 : standingTimeOver ? 210 : 0;
    if (o.kind === 'KO') {
      const winner = state.fighters[o.winner];
      const loser = state.fighters[1 - o.winner];
      // Keep the inverted fighter visible through both spins before announcing the slam.
      if (waitingForThrowImpact(winner, loser)) return;
      const winName = CHARACTERS[winner.charId].name.toUpperCase();
      ctx.save();
      if (overheadVictory && loser.charId === 'lorena' && winner.charId !== 'lorena' && winner.charId !== 'damian') {
        // Keep the low banner under the raised fist, clear of Lorena's back impact.
        const center = STAGE_WIDTH * (winner.x > loser.x ? 0.73 : 0.27);
        ctx.translate(center, STAGE_HEIGHT * 0.81);
        ctx.scale(0.62, 0.62);
        ctx.translate(-STAGE_WIDTH / 2, -(STAGE_HEIGHT * 0.43 + yOffset));
      }
      if (state.isMatchWinningFinish) {
        // A delayed throw can land during the normal banner fade.
        const age = beat ? Math.min(state.phaseFrame, beat.age) : state.phaseFrame;
        const popT = Math.min(1, age / 10);
        const easePop = 1 - Math.pow(1 - popT, 3);
        const fadeOutT = Math.min(1, Math.max(0, (54 - age) / 8));
        drawBanner(ctx, 'K.O.!', `${winName} DELIVERS THE FINAL BLOW`, '#FACC15', {
          plate: plate && { ...plate, age }, yOffset, beside: winner, aboveKO: loser,
          alpha: Math.max(0.15, fadeOutT),
          scale: overheadVictory ? 0.9 + easePop * 0.1 : 1 + (1 - easePop) * 0.28,
          eyebrow: 'DECISIVE FINISH',
          glowColor: 'rgba(250, 204, 21, 0.6)',
        });
      } else {
        drawBanner(ctx, 'K.O.!', `${winName} TAKES THE ROUND`, '#F59E0B', { plate, yOffset, beside: winner, aboveKO: loser });
      }
      ctx.restore();
    } else if (o.kind === 'DOUBLE_KO') {
      drawBanner(ctx, 'DOUBLE K.O.!', 'SIMULTANEOUS KNOCKOUT — DRAW ROUND', '#38BDF8', {
        plate, yOffset: (plate || state.fighters.some(f => f.animId === 'knockout')) ? -80 : 0,
      });
    } else if (o.kind === 'TIME_OVER') {
      const winName = CHARACTERS[state.fighters[o.winner].charId].name.toUpperCase();
      drawBanner(ctx, 'TIME OVER', `${winName} WINS BY HEALTH ADVANTAGE`, '#F59E0B', {
        plate, yOffset, beside: state.fighters[o.winner], belowHud: damianTimeout,
      });
    } else {
      drawBanner(ctx, 'TIME OVER · DRAW', 'EQUAL REMAINING HEALTH', '#38BDF8', { plate, yOffset, belowHud: damianTimeout });
    }
  } else if (state.phase === 'MATCH_OVER') {
    const plate: BannerPlate | undefined = reducedMotion ? undefined : { age: state.phaseFrame, tone: state.winnerSlot === 'DRAW' ? 'ice' : 'gold' };
    const popInT = Math.min(1, state.phaseFrame / 12);
    const easePop = 1 - Math.pow(1 - popInT, 3);
    const alpha = Math.min(1, state.phaseFrame / 6);

    if (state.winnerSlot === 0 || state.winnerSlot === 1) {
      const winner = state.fighters[state.winnerSlot];
      const winnerCfg = CHARACTERS[winner.charId];
      const overheadVictory = isOverheadVictory(winner);
      const subText = state.isDemo
        ? 'CPU SHOWCASE VICTORY'
        : state.winnerSlot === 0
          ? 'PLAYER 1 WINS THE MATCH'
          : state.isLocal ? 'PLAYER 2 WINS THE MATCH' : 'CPU WINS THE MATCH';
      drawBanner(ctx, 'WINNER', subText, winnerCfg.accentColor, {
        plate, alpha, beside: winner, aboveKO: state.fighters[1 - state.winnerSlot], belowHud: damianTimeout,
        scale: overheadVictory ? 0.9 + easePop * 0.1 : 1 + (1 - easePop) * 0.28,
        yOffset: overheadVictory ? 210 : 138,
        eyebrow: `${winnerCfg.name.toUpperCase()} · ${winnerCfg.title.toUpperCase()}`,
        glowColor: 'rgba(250, 204, 21, 0.65)',
      });
    } else {
      drawBanner(ctx, 'MATCH DRAW', 'NO CONTEST · EVEN SCORE', '#38BDF8', {
        plate, alpha, belowHud: damianTimeout,
        scale: 1 + (1 - easePop) * 0.2,
        yOffset: 120,
        glowColor: 'rgba(56, 189, 248, 0.5)',
      });
    }
  }
}
