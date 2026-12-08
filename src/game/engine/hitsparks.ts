import { HitsparkParticle, HitsparkTier, MatchState } from '../types';

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pushParticle(
  state: MatchState,
  partial: Omit<HitsparkParticle, 'id' | 'frame'>
): void {
  state.hitsparks.push({
    ...partial,
    id: state.nextEntityId++,
    frame: 0,
  });
}

export function spawnHitsparkBurst(
  state: MatchState,
  tier: HitsparkTier,
  x: number,
  y: number,
  facing: 1 | -1,
  accentColor = '#FDE047',
  isKO = false,
  secondaryColor = '#FACC15'
): void {
  const baseAngle = facing === 1 ? 0 : Math.PI;
  const scale = isKO ? 1.35 : 1;

  const paletteByTier: Record<HitsparkTier, { primary: string; secondary: string; core: string }> = {
    light: { primary: accentColor, secondary: secondaryColor, core: '#FFFFFF' },
    heavy: { primary: accentColor, secondary: secondaryColor, core: '#FFFFFF' },
    special: { primary: accentColor, secondary: secondaryColor, core: '#FFFFFF' },
    block: { primary: '#60A5FA', secondary: '#BFDBFE', core: '#EFF6FF' },
    armor: { primary: '#FBBF24', secondary: '#F97316', core: '#FEF3C7' },
  };
  const pal = paletteByTier[tier];

  // 1. Center cross-flare flash
  pushParticle(state, {
    kind: 'flare',
    tier,
    x,
    y,
    vx: 0,
    vy: 0,
    drag: 1,
    gravity: 0,
    angle: randRange(-0.22, 0.22),
    spin: tier === 'special' || isKO ? 0.06 * facing : 0.02 * facing,
    length: (tier === 'special' ? 54 : tier === 'heavy' ? 42 : tier === 'block' ? 24 : 28) * scale,
    size: (tier === 'special' ? 18 : tier === 'heavy' ? 14 : 9) * scale,
    color: pal.primary,
    coreColor: pal.core,
    maxFrames: tier === 'special' || isKO ? 11 : tier === 'heavy' ? 9 : 7,
  });

  // 2. Expanding shockwave rings
  pushParticle(state, {
    kind: 'ring',
    tier,
    x,
    y,
    vx: 0,
    vy: 0,
    drag: 1,
    gravity: 0,
    angle: 0,
    spin: 0,
    length: (tier === 'special' ? 68 : tier === 'heavy' ? 52 : tier === 'block' ? 36 : 34) * scale,
    size: tier === 'heavy' || tier === 'special' ? 4.2 : 2.8,
    color: pal.core,
    coreColor: pal.primary,
    maxFrames: tier === 'special' || isKO ? 14 : tier === 'heavy' ? 12 : 9,
  });

  if (tier === 'heavy' || tier === 'special' || isKO) {
    pushParticle(state, {
      kind: 'ring',
      tier,
      x,
      y,
      vx: 0,
      vy: 0,
      drag: 1,
      gravity: 0,
      angle: 0,
      spin: 0,
      length: (tier === 'special' ? 94 : 74) * scale,
      size: 2.6,
      color: pal.primary,
      coreColor: pal.secondary,
      maxFrames: tier === 'special' || isKO ? 17 : 14,
    });
  }

  // 3. Directional high-velocity streaks radiating from the point of impact
  const streakCount =
    tier === 'special' || isKO ? 18 : tier === 'heavy' ? 13 : tier === 'armor' ? 10 : tier === 'block' ? 8 : 9;
  for (let i = 0; i < streakCount; i++) {
    // Mix directional spray (along strike vector) and full radial bursts
    const isDirectional = i < Math.ceil(streakCount * 0.65);
    const spread = tier === 'block' ? Math.PI * 0.65 : isDirectional ? Math.PI * 0.48 : Math.PI;
    const ang =
      (tier === 'block' ? baseAngle + Math.PI : baseAngle) +
      randRange(-spread, spread);
    const speed =
      (tier === 'special' || isKO
        ? randRange(8.5, 18.5)
        : tier === 'heavy'
          ? randRange(7.0, 15.0)
          : randRange(5.5, 11.5)) * scale;

    pushParticle(state, {
      kind: 'streak',
      tier,
      x: x + Math.cos(ang) * randRange(2, 7),
      y: y + Math.sin(ang) * randRange(2, 7),
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      drag: 0.86,
      gravity: 0.08,
      angle: ang,
      spin: 0,
      length: randRange(16, tier === 'special' || isKO ? 42 : tier === 'heavy' ? 34 : 24) * scale,
      size: randRange(2.0, tier === 'heavy' || tier === 'special' ? 4.2 : 3.0),
      color: i % 3 === 0 ? pal.secondary : pal.primary,
      coreColor: pal.core,
      maxFrames: Math.round(randRange(8, tier === 'special' || isKO ? 17 : 13)),
    });
  }

  // 4. Angular diamond shards with spin & gravity
  const shardCount =
    tier === 'special' || isKO ? 10 : tier === 'heavy' ? 7 : tier === 'armor' ? 6 : tier === 'block' ? 4 : 4;
  for (let i = 0; i < shardCount; i++) {
    const ang = baseAngle + randRange(-Math.PI * 0.72, Math.PI * 0.72);
    const speed = randRange(3.5, tier === 'special' || isKO ? 11.5 : 8.8) * scale;
    pushParticle(state, {
      kind: 'shard',
      tier,
      x: x + randRange(-4, 4),
      y: y + randRange(-4, 4),
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - randRange(0.5, 2.8),
      drag: 0.91,
      gravity: 0.28,
      angle: randRange(0, Math.PI * 2),
      spin: randRange(-0.32, 0.32),
      length: randRange(5, tier === 'special' || isKO ? 11 : 8.5),
      size: randRange(2.6, 5.2),
      color: i % 2 === 0 ? pal.primary : pal.secondary,
      coreColor: pal.core,
      maxFrames: Math.round(randRange(11, tier === 'special' || isKO ? 22 : 16)),
    });
  }

  // 5. Lingering hot embers
  const emberCount =
    tier === 'special' || isKO ? 12 : tier === 'heavy' ? 7 : tier === 'armor' ? 6 : tier === 'block' ? 3 : 4;
  for (let i = 0; i < emberCount; i++) {
    const ang = randRange(0, Math.PI * 2);
    const speed = randRange(1.8, tier === 'special' || isKO ? 7.8 : 5.4) * scale;
    pushParticle(state, {
      kind: 'ember',
      tier,
      x: x + randRange(-5, 5),
      y: y + randRange(-5, 5),
      vx: Math.cos(ang) * speed + facing * 1.4,
      vy: Math.sin(ang) * speed - randRange(1.0, 3.2),
      drag: 0.93,
      gravity: 0.22,
      angle: 0,
      spin: 0,
      length: 0,
      size: randRange(1.8, tier === 'special' || isKO ? 4.2 : 3.2),
      color: i % 2 === 0 ? pal.primary : pal.core,
      coreColor: pal.core,
      maxFrames: Math.round(randRange(14, tier === 'special' || isKO ? 26 : 20)),
    });
  }
}

export function stepHitsparks(state: MatchState): void {
  if (state.hitsparks.length === 0) return;

  // Step particles slowly during hitstop so the core flare punches in before sparks fly outward
  const stepScale = state.hitstopFrames > 0 ? 0.45 : 1;

  for (const p of state.hitsparks) {
    p.frame += 1;
    if (p.kind === 'streak' || p.kind === 'shard' || p.kind === 'ember') {
      p.x += p.vx * stepScale;
      p.y += p.vy * stepScale;
      const dragPow = Math.pow(p.drag, stepScale);
      p.vx *= dragPow;
      p.vy = p.vy * dragPow + p.gravity * stepScale;
      if (p.kind === 'streak' && (Math.abs(p.vx) > 0.05 || Math.abs(p.vy) > 0.05)) {
        p.angle = Math.atan2(p.vy, p.vx);
      } else {
        p.angle += p.spin * stepScale;
      }
    } else {
      p.angle += p.spin * stepScale;
    }
  }

  state.hitsparks = state.hitsparks.filter((p) => p.frame < p.maxFrames);
}
