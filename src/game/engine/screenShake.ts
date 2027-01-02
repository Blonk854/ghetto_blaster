export type ShakePreset =
  | 'tap'
  | 'light'
  | 'clash'
  | 'grab'
  | 'heavyAttack'
  | 'special'
  | 'bodyFall'
  | 'groundSlam'
  | 'slamKO'
  | 'ko'
  | 'winningBlow';

export interface ScreenShakeTriggerOptions {
  intensity: number;
  durationFrames: number;
  kind?: ShakePreset | DamageShakeCategory;
  biasX?: number;
  biasY?: number;
}

export interface ScreenShakeState {
  intensity: number;
  framesLeft: number;
  totalFrames: number;
  biasX: number;
  biasY: number;
  tick: number;
  kind?: ShakePreset | DamageShakeCategory;
}

export interface ScreenShakeOffset {
  x: number;
  y: number;
}

const PRESET_CONFIGS: Record<ShakePreset, ScreenShakeTriggerOptions> = {
  tap: { intensity: 1.6, durationFrames: 5, biasX: 0.8, biasY: 0.12 },
  clash: { intensity: 6, durationFrames: 13, biasX: 0, biasY: 0.65 },
  grab: { intensity: 4.5, durationFrames: 8, biasX: 0.6, biasY: 0.3 },
  light: {
    intensity: 3.5,
    durationFrames: 7,
    biasX: 0.35,
    biasY: 0.15,
  },
  heavyAttack: {
    intensity: 8,
    durationFrames: 13,
    biasX: 0.85,
    biasY: 0.3,
  },
  special: {
    intensity: 9.5,
    durationFrames: 15,
    biasX: 0.9,
    biasY: 0.4,
  },
  bodyFall: { intensity: 6.5, durationFrames: 11, biasX: 0.2, biasY: 1 },
  groundSlam: {
    intensity: 10.5,
    durationFrames: 11,
    biasX: 0.2,
    biasY: 1.0,
  },
  slamKO: { intensity: 14, durationFrames: 20, biasX: 0.2, biasY: 1 },
  ko: {
    intensity: 13,
    durationFrames: 20,
    biasX: 0.95,
    biasY: 0.65,
  },
  winningBlow: {
    intensity: 16.5,
    durationFrames: 28,
    biasX: 1.0,
    biasY: 0.85,
  },
};

export function createScreenShakeState(): ScreenShakeState {
  return {
    intensity: 0,
    framesLeft: 0,
    totalFrames: 0,
    biasX: 0,
    biasY: 0,
    tick: 0,
  };
}

export function isFinishShake(kind: ScreenShakeState['kind']) {
  return kind === 'ko' || kind === 'winningBlow' || kind === 'slamKO';
}

export function isLandingShake(kind: ScreenShakeState['kind']) {
  return kind === 'groundSlam' || kind === 'bodyFall' || kind === 'slamKO';
}

export function triggerScreenShake(
  state: ScreenShakeState,
  options: ScreenShakeTriggerOptions
): void {
  const nextIntensity = Math.max(0, options.intensity);
  const nextDuration = Math.max(1, Math.round(options.durationFrames));
  const currentRatio =
    state.totalFrames > 0 ? state.framesLeft / state.totalFrames : 0;
  const currentEffective = state.intensity * currentRatio;

  const finish = isFinishShake(options.kind);
  if (finish || state.framesLeft <= 0 || nextIntensity >= currentEffective) {
    state.kind = options.kind;
    state.intensity = Math.max(currentEffective, nextIntensity);
    state.framesLeft = nextDuration;
    state.totalFrames = state.framesLeft;
    state.biasX = options.biasX ?? 0;
    state.biasY = options.biasY ?? 0;
  }
}

export function triggerScreenShakePreset(
  state: ScreenShakeState,
  preset: ShakePreset,
  directionX: number = 1
): void {
  const cfg = PRESET_CONFIGS[preset];
  const sign = directionX === 0 ? 1 : Math.sign(directionX);
  triggerScreenShake(state, {
    kind: preset,
    intensity: cfg.intensity,
    durationFrames: cfg.durationFrames,
    biasX: (cfg.biasX ?? 0) * sign,
    biasY: cfg.biasY ?? 0,
  });
}

export type DamageShakeCategory = 'heavy' | 'special' | 'block' | 'armor';

export interface DamageShakeParams {
  damage: number;
  category: DamageShakeCategory;
  directionX?: number;
  knockdown?: boolean;
  isCommandGrab?: boolean;
  isKO?: boolean;
}

export function computeDamageShakeOptions({
  damage,
  category,
  directionX = 1,
  knockdown = false,
  isCommandGrab = false,
  isKO = false,
}: DamageShakeParams): ScreenShakeTriggerOptions {
  const sign = directionX === 0 ? 1 : Math.sign(directionX);
  const clampedDamage = Math.max(30, Math.min(220, damage));
  const norm = Math.max(0, Math.min(1, (clampedDamage - 70) / 115));
  const shaped = Math.pow(norm, 0.92);

  let intensity: number;
  let durationFrames: number;
  let biasMagnitudeX: number;
  let biasY: number;

  if (category === 'special') {
    intensity = 6.6 + shaped * 8.6 + (isCommandGrab ? 1.2 : 0) + (knockdown ? 0.5 : 0);
    durationFrames = Math.round(11 + shaped * 8) + (isCommandGrab ? 2 : 0);
    biasMagnitudeX = 0.92;
    biasY = isCommandGrab ? 0.85 : knockdown ? 0.55 : 0.4;
  } else if (category === 'heavy') {
    intensity = 5.8 + shaped * 7.2 + (knockdown ? 0.5 : 0);
    durationFrames = Math.round(10 + shaped * 7);
    biasMagnitudeX = 0.85;
    biasY = knockdown ? 0.52 : 0.3;
  } else if (category === 'armor') {
    const armorNorm = Math.max(0, Math.min(1, (clampedDamage - 40) / 135));
    intensity = 3.0 + armorNorm * 3.2;
    durationFrames = Math.round(6 + armorNorm * 4);
    biasMagnitudeX = 0.45;
    biasY = 0.18;
  } else {
    // 'block' on heavy/special impacts
    const blockNorm = Math.max(0, Math.min(1, (clampedDamage - 60) / 115));
    intensity = 2.6 + blockNorm * 2.8;
    durationFrames = Math.round(6 + blockNorm * 3);
    biasMagnitudeX = 0.4;
    biasY = 0.14;
  }

  if (isKO && (category === 'heavy' || category === 'special')) {
    intensity += 2.4;
    durationFrames += 4;
    biasY = Math.max(biasY, 0.65);
  }

  return {
    kind: category,
    intensity: Math.round(Math.min(18.5, intensity) * 100) / 100,
    durationFrames,
    biasX: biasMagnitudeX * sign,
    biasY,
  };
}

export function triggerDamageScreenShake(
  state: ScreenShakeState,
  params: DamageShakeParams
): ScreenShakeTriggerOptions {
  const options = computeDamageShakeOptions(params);
  triggerScreenShake(state, options);
  return options;
}

export function stepScreenShake(state: ScreenShakeState): void {
  state.tick += 1;
  if (state.framesLeft > 0) {
    state.framesLeft -= 1;
    if (state.framesLeft === 0) {
      state.kind = undefined;
      state.intensity = 0;
      state.totalFrames = 0;
      state.biasX = 0;
      state.biasY = 0;
    }
  }
}

export function getScreenShakeOffset(
  state: ScreenShakeState,
  age = state.totalFrames - state.framesLeft
): ScreenShakeOffset {
  if (state.framesLeft <= 0 || state.intensity <= 0 || age >= state.totalFrames) {
    return { x: 0, y: 0 };
  }

  // Start at contact rather than at an arbitrary point on a global oscillator.
  // A strike recoils along its travel, a landing compresses the floor, and
  // a guard rings briefly at a higher frequency. Both axes settle to zero.
  const vertical = isLandingShake(state.kind) || state.kind === 'clash';
  const brace = state.kind === 'armor' || state.kind === 'block';
  const speed = vertical ? 1.08 : brace ? 1.82 : 1.32;
  const phase = speed * age;
  const envelope = (1 - age / state.totalFrames) ** 2 * Math.exp(-0.09 * age);
  const power = Math.min(14, state.intensity) * envelope;
  const forward = Math.cos(phase);
  const cross = Math.sin(phase * 1.24);
  const x = vertical ? cross * 0.23 : forward * Math.sign(state.biasX || 1) * (0.45 + 0.48 * Math.abs(state.biasX));
  const y = vertical ? forward * state.biasY : (0.52 * forward + 0.38 * cross) * state.biasY;
  return { x: x * power, y: y * power };
}

export function applyScreenShakeToContext(
  ctx: CanvasRenderingContext2D,
  state: ScreenShakeState
): ScreenShakeOffset {
  const offset = getScreenShakeOffset(state);
  if (offset.x !== 0 || offset.y !== 0) {
    ctx.translate(offset.x, offset.y);
  }
  return offset;
}

class GlobalScreenShake {
  private state: ScreenShakeState = createScreenShakeState();

  public getState(): ScreenShakeState {
    return { ...this.state };
  }

  public trigger(options: ScreenShakeTriggerOptions): void {
    triggerScreenShake(this.state, options);
  }

  public triggerPreset(preset: ShakePreset, directionX: number = 1): void {
    triggerScreenShakePreset(this.state, preset, directionX);
  }

  public step(): void {
    stepScreenShake(this.state);
  }

  public getOffset(): ScreenShakeOffset {
    return getScreenShakeOffset(this.state);
  }

  public applyToContext(ctx: CanvasRenderingContext2D): ScreenShakeOffset {
    return applyScreenShakeToContext(ctx, this.state);
  }

  public reset(): void {
    this.state = createScreenShakeState();
  }
}

export const screenShake = new GlobalScreenShake();
