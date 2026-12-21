import { CHARACTERS } from '../characters';
import { screenShake } from './screenShake';
import { animationFor, frameTicks } from '../sprites/spriteMetadata';
import { spriteRegistry } from '../sprites/spriteRegistry';
import { AnimationId, AudioCue, CharacterId } from '../types';

export type VictoryBurstKind = 'uppercut' | 'stomp' | 'crescent' | 'petals' | 'glint';

export interface VictorySequenceStep {
  stateId: string;
  animId: Extract<AnimationId, 'victoryIntro' | 'victoryAction' | 'victoryHold'>;
  /** Number of 60Hz ticks before advancing to next state, or null to loop indefinitely */
  durationFrames: number | null;
  audioTriggers?: Array<{ atFrame: number; cue: AudioCue }>;
  bursts?: Array<{
    atFrame: number;
    kind: VictoryBurstKind;
    shake?: number;
  }>;
}

export interface VictoryParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'spark' | 'ring' | 'petal' | 'star';
  rotation: number;
  vRot: number;
}

export interface VictorySequenceRuntime {
  charId: CharacterId;
  stepIndex: number;
  stateId: string;
  stepFrame: number;
  animId: AnimationId;
  animFrame: number;
  animTick: number;
  totalFrame: number;
  particles: VictoryParticle[];
}

export const VICTORY_SEQUENCES: Record<CharacterId, VictorySequenceStep[]> = {
  soy: [
    {
      stateId: 'VICTORY_DIP',
      animId: 'victoryIntro',
      durationFrames: 24,
    },
    {
      stateId: 'FIST_RAISE',
      animId: 'victoryAction',
      durationFrames: 10,
      audioTriggers: [{ atFrame: 5, cue: 'swingHeavy' }],
    },
    {
      stateId: 'CHAMPION_RAISE',
      animId: 'victoryHold',
      durationFrames: null,
      audioTriggers: [{ atFrame: 0, cue: 'victory' }],
      bursts: [{ atFrame: 2, kind: 'glint' }],
    },
  ],
  damian: [
    {
      stateId: 'SHOULDER_BRUSH',
      animId: 'victoryIntro',
      durationFrames: 36,
      audioTriggers: [{ atFrame: 16, cue: 'swingLight' }],
    },
    {
      stateId: 'POWER_STOMP',
      animId: 'victoryAction',
      durationFrames: 36,
      audioTriggers: [{ atFrame: 18, cue: 'hitHeavy' }],
      bursts: [{ atFrame: 18, kind: 'stomp', shake: 9 }],
    },
    {
      stateId: 'CROSS_ARM_FLEX',
      animId: 'victoryHold',
      durationFrames: null,
      audioTriggers: [{ atFrame: 0, cue: 'victory' }],
      bursts: [{ atFrame: 4, kind: 'glint' }],
    },
  ],
  dylan: [
    {
      stateId: 'CRESCENT_SHOWOFF',
      animId: 'victoryIntro',
      durationFrames: 36,
      audioTriggers: [{ atFrame: 14, cue: 'swingHeavy' }],
      bursts: [{ atFrame: 16, kind: 'crescent', shake: 3 }],
    },
    {
      stateId: 'HAIR_SWEEP',
      animId: 'victoryAction',
      durationFrames: 36,
      audioTriggers: [{ atFrame: 14, cue: 'swingLight' }],
      bursts: [{ atFrame: 22, kind: 'glint' }],
    },
    {
      stateId: 'BUCKLE_POINT',
      animId: 'victoryHold',
      durationFrames: null,
      audioTriggers: [{ atFrame: 0, cue: 'victory' }],
      bursts: [{ atFrame: 4, kind: 'glint' }],
    },
  ],
  lorena: [
    {
      stateId: 'FIRST_JUMP',
      animId: 'victoryIntro',
      durationFrames: 36,
      audioTriggers: [{ atFrame: 12, cue: 'wallJump' }],
      bursts: [{ atFrame: 19, kind: 'petals' }],
    },
    {
      stateId: 'SECOND_JUMP',
      animId: 'victoryAction',
      durationFrames: 36,
      audioTriggers: [{ atFrame: 4, cue: 'special' }],
      bursts: [{ atFrame: 10, kind: 'petals' }],
    },
    {
      stateId: 'MARTIAL_SALUTE',
      animId: 'victoryHold',
      durationFrames: null,
      audioTriggers: [{ atFrame: 0, cue: 'victory' }],
      bursts: [{ atFrame: 3, kind: 'glint' }],
    },
  ],
};

// Scale once for the tallest drawing so a dip or raised knee won't change the zoom.
function victoryScale(charId: CharacterId, groundY: number): number {
  const scale = CHARACTERS[charId].spriteScale * 1.13;
  if (charId === 'dylan') return scale;
  const tallest = charId === 'damian' ? 'victoryAction' : 'victory';
  return Math.min(scale, (groundY - 10) / animationFor(charId, tallest).footPivotY);
}

function spawnVictoryBurst(
  seq: VictorySequenceRuntime,
  kind: VictoryBurstKind,
  originX: number,
  groundY: number
): void {
  const cfg = CHARACTERS[seq.charId];
  const accent = cfg.accentColor;
  const secondary = cfg.fxSecondaryColor ?? '#FEF08A';

  if (kind === 'uppercut') {
    for (let i = 0; i < 14; i++) {
      const angle = -Math.PI * 0.72 + (i / 13) * Math.PI * 0.44;
      const speed = 2.4 + (i % 4) * 1.1;
      seq.particles.push({
        x: originX + 26,
        y: groundY - 145,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.4,
        size: 3 + (i % 3),
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? accent : secondary,
        alpha: 1,
        life: 0,
        maxLife: 24 + (i % 5) * 3,
        shape: 'spark',
        rotation: angle,
        vRot: 0.1,
      });
    }
  } else if (kind === 'stomp') {
    // The planted slide is 104 atlas pixels to the right of Damian's pivot at 2x.
    const footX = originX + 52 * victoryScale(seq.charId, groundY);
    seq.particles.push({
      x: footX,
      y: groundY - 2,
      vx: 0,
      vy: 0,
      size: 16,
      color: accent,
      alpha: 0.95,
      life: 0,
      maxLife: 22,
      shape: 'ring',
      rotation: 0,
      vRot: 0,
    });
    for (let i = 0; i < 16; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      seq.particles.push({
        x: footX + dir * (8 + (i % 4) * 6),
        y: groundY - 4,
        vx: dir * (2.2 + (i % 5) * 0.85),
        vy: -1.4 - (i % 3) * 0.9,
        size: 4 + (i % 3),
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? accent : secondary,
        alpha: 0.95,
        life: 0,
        maxLife: 24 + (i % 4) * 3,
        shape: 'spark',
        rotation: 0,
        vRot: 0.18 * dir,
      });
    }
  } else if (kind === 'crescent') {
    for (let i = 0; i < 14; i++) {
      const frac = i / 13;
      const arcAngle = -0.9 + frac * 1.4;
      seq.particles.push({
        x: originX + Math.cos(arcAngle) * 44,
        y: groundY - 92 + Math.sin(arcAngle) * 40,
        vx: Math.cos(arcAngle) * 1.8,
        vy: Math.sin(arcAngle) * 1.1 - 0.6,
        size: 4 + (i % 2) * 2,
        color: i % 2 === 0 ? secondary : accent,
        alpha: 1,
        life: 0,
        maxLife: 22 + (i % 3) * 4,
        shape: 'star',
        rotation: frac * Math.PI,
        vRot: 0.12,
      });
    }
  } else if (kind === 'petals') {
    const petalPalette = seq.charId === 'lorena'
      ? ['#ECC25C', '#EC2179', '#FCE7F3', '#F472B6']
      : [secondary, accent, '#FFFFFF', accent];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      seq.particles.push({
        x: originX + Math.cos(ang) * 24,
        y: groundY - 125 + Math.sin(ang) * 24,
        vx: Math.cos(ang) * 2.1,
        vy: Math.sin(ang) * 0.8 - 1.2,
        size: 5 + (i % 3),
        color: petalPalette[i % petalPalette.length],
        alpha: 0.95,
        life: 0,
        maxLife: 36 + (i % 4) * 5,
        shape: 'petal',
        rotation: ang,
        vRot: 0.14 * (i % 2 === 0 ? 1 : -1),
      });
    }
  } else {
    // glint
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      seq.particles.push({
        x: originX + Math.cos(ang) * 28,
        y: groundY - 118 + Math.sin(ang) * 34,
        vx: Math.cos(ang) * 0.9,
        vy: -0.9 - (i % 2) * 0.5,
        size: 4 + (i % 2) * 2,
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? secondary : accent,
        alpha: 0.95,
        life: 0,
        maxLife: 26,
        shape: 'star',
        rotation: 0,
        vRot: 0.08,
      });
    }
  }
}

export function createVictorySequence(charId: CharacterId): VictorySequenceRuntime {
  screenShake.reset();
  const steps = VICTORY_SEQUENCES[charId];
  const first = steps[0];
  return {
    charId,
    stepIndex: 0,
    stateId: first.stateId,
    stepFrame: 0,
    animId: first.animId,
    animFrame: 0,
    animTick: 0,
    totalFrame: 0,
    particles: [],
  };
}

export function stepVictorySequence(
  seq: VictorySequenceRuntime,
  stageWidth = 360,
  stageHeight = 320
): AudioCue[] {
  const cues: AudioCue[] = [];
  const steps = VICTORY_SEQUENCES[seq.charId];
  const currentStep = steps[seq.stepIndex];

  const originX = stageWidth * 0.5;
  const groundY = stageHeight - 36;

  // Trigger audio cues and particle bursts scheduled on current frame
  if (currentStep.audioTriggers) {
    for (const trig of currentStep.audioTriggers) {
      if (trig.atFrame === seq.stepFrame) {
        cues.push(trig.cue);
      }
    }
  }

  if (currentStep.bursts) {
    for (const b of currentStep.bursts) {
      if (b.atFrame === seq.stepFrame) {
        spawnVictoryBurst(seq, b.kind, originX, groundY);
        if (b.shake) {
          if (b.kind === 'stomp') {
            screenShake.triggerPreset('groundSlam', 1);
          } else {
            screenShake.trigger({
              intensity: b.shake,
              durationFrames: 8,
              biasX: 0.4,
              biasY: 0.4,
            });
          }
        }
      }
    }
  }

  // Ambient rising celebration particles once settled into final champion hold
  if (currentStep.durationFrames === null && seq.stepFrame % 16 === 0) {
    const cfg = CHARACTERS[seq.charId];
    const accent = cfg.accentColor;
    const secondary = cfg.fxSecondaryColor ?? '#FFFFFF';
    const offset = ((seq.totalFrame * 37) % 120) - 60;
    seq.particles.push({
      x: originX + offset,
      y: groundY - 18,
      vx: Math.sin(seq.totalFrame * 0.1) * 0.35,
      vy: -1.1 - ((seq.totalFrame % 3) * 0.25),
      size: 2.5 + (seq.totalFrame % 2),
      color: seq.totalFrame % 32 === 0 ? '#FFFFFF' : seq.totalFrame % 48 === 0 ? secondary : accent,
      alpha: 0.78,
      life: 0,
      maxLife: 48,
      shape: seq.charId === 'lorena' ? 'petal' : 'star',
      rotation: 0,
      vRot: 0.06,
    });
  }

  // Update particles & global screen shake
  screenShake.step();
  for (const p of seq.particles) {
    p.life += 1;
    p.x += p.vx;
    p.y += p.vy;
    p.rotation += p.vRot;
    if (p.shape === 'ring') {
      p.size += 4.2;
    } else if (p.shape === 'petal') {
      p.vx += Math.sin(p.life * 0.18) * 0.04;
      p.vy += 0.025;
    }
  }
  seq.particles = seq.particles.filter((p) => p.life < p.maxLife);

  // Advance sprite frame according to metadata
  const meta = animationFor(seq.charId, seq.animId);
  seq.animTick += 1;
  if (seq.animTick >= frameTicks(meta, seq.animFrame)) {
    seq.animTick = 0;
    if (seq.animFrame < meta.frameCount - 1) {
      seq.animFrame += 1;
    } else if (meta.loop) {
      seq.animFrame = 0;
    }
  }

  seq.stepFrame += 1;
  seq.totalFrame += 1;

  // Transition to next state in sequence when duration expires
  if (currentStep.durationFrames !== null && seq.stepFrame >= currentStep.durationFrames) {
    const nextIdx = Math.min(steps.length - 1, seq.stepIndex + 1);
    if (nextIdx !== seq.stepIndex) {
      const nextStep = steps[nextIdx];
      seq.stepIndex = nextIdx;
      seq.stateId = nextStep.stateId;
      seq.stepFrame = 0;
      seq.animId = nextStep.animId;
      seq.animFrame = 0;
      seq.animTick = 0;
    }
  }

  return cues;
}

export function renderVictorySequence(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  seq: VictorySequenceRuntime
): void {
  const cfg = CHARACTERS[seq.charId];
  const groundY = height - 36;
  const centerX = width * 0.5;

  ctx.clearRect(0, 0, width, height);

  // Stage background & radial spotlight
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#0B0F17');
  bgGrad.addColorStop(0.75, '#121826');
  bgGrad.addColorStop(1, '#090C12');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  screenShake.applyToContext(ctx);

  // Spotlight cone & floor glow
  const spotGrad = ctx.createRadialGradient(centerX, groundY - 95, 16, centerX, groundY - 70, 170);
  spotGrad.addColorStop(0, `${cfg.accentColor}38`);
  spotGrad.addColorStop(0.55, `${cfg.accentColor}12`);
  spotGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, 0, width, height);

  // Floor stage plinth
  ctx.fillStyle = '#0D1119';
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.strokeStyle = `${cfg.accentColor}88`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, groundY);
  ctx.lineTo(width - 28, groundY);
  ctx.stroke();

  // Floor contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.beginPath();
  ctx.ellipse(centerX, groundY + 4, 52, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Whole-character sprite animated frame
  const poseScale = victoryScale(seq.charId, groundY);
  spriteRegistry.drawSpriteFrame(
    ctx,
    seq.charId,
    seq.animId,
    seq.animFrame,
    centerX,
    groundY,
    1,
    poseScale
  );

  // Celebration particles
  for (const p of seq.particles) {
    const t = p.life / p.maxLife;
    const alpha = p.alpha * (1 - t);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (p.shape === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1.5, 4 * (1 - t));
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.shape === 'petal') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'star') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.28, -p.size * 0.28);
      ctx.lineTo(p.size, 0);
      ctx.lineTo(p.size * 0.28, p.size * 0.28);
      ctx.lineTo(0, p.size);
      ctx.lineTo(-p.size * 0.28, p.size * 0.28);
      ctx.lineTo(-p.size, 0);
      ctx.lineTo(-p.size * 0.28, -p.size * 0.28);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}
