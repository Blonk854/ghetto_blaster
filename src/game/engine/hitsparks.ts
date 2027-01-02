import { STRIKE_STYLES } from '../strikeStyles';
import type { CharacterId, CollisionVisual, HitsparkParticle, HitsparkTier, MatchState } from '../types';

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
  secondaryColor = '#FACC15',
  contact?: { kind: 'punch' | 'kick'; attacker: CharacterId } | CollisionVisual
): void {
  const strike = contact && 'attacker' in contact ? contact : undefined;
  const collision = contact && !('attacker' in contact) ? contact : undefined;
  const clash = collision?.kind === 'clash' ? collision : undefined;
  const armor = collision?.kind === 'armor' ? collision : undefined;
  const shotAt = (angle: number) => collision?.kind === 'clash'
    ? (Math.cos(angle) < 0 ? collision.left : collision.right) : collision?.shot;
  const attacker = strike?.attacker;
  const style = attacker && STRIKE_STYLES[attacker];
  const baseAngle = facing === 1 ? 0 : Math.PI;
  const guard = tier === 'block';
  const light = strike && tier === 'light';
  const medium = tier === 'medium';
  const scale = (isKO ? 1.35 : 1) * (light ? 0.72 : medium ? 0.94 : 1);
  const pal = guard ? { primary: accentColor, secondary: secondaryColor, core: '#EFF6FF' }
    : tier === 'armor' ? { primary: '#FBBF24', secondary: '#F97316', core: '#FEF3C7' }
    : style ?? { primary: accentColor, secondary: secondaryColor, core: '#FFFFFF' };

  const flareLength = (tier === 'special' ? 54 : tier === 'heavy' ? 42 : guard ? 24 : 28) * scale;
  const baseFrames = tier === 'special' || isKO ? 11 : tier === 'heavy' ? 10 : light ? 5 : 7;
  const flare = () => pushParticle(state, {
    kind: 'flare', collision,
    strike: strike?.kind,
    attacker,
    tier,
    x,
    y,
    vx: 0,
    vy: 0,
    drag: 1,
    gravity: 0,
    angle: strike ? baseAngle : randRange(-0.22, 0.22),
    spin: strike ? 0 : tier === 'special' || isKO ? 0.06 * facing : 0.02 * facing,
    length: flareLength,
    size: (tier === 'special' ? 18 : tier === 'heavy' ? 14 : 9) * scale,
    color: pal.primary,
    coreColor: pal.core,
    maxFrames: collision ? (clash ? 15 : armor?.heavy ? 12 : 10) : baseFrames,
  });
  if (!strike && !guard && !collision) flare();

  // The shield and the smaller strike silhouettes need clear space.
  if (!guard && !light && !medium) pushParticle(state, {
    kind: 'ring', collision,
    tier,
    x,
    y,
    vx: 0,
    vy: 0,
    drag: 1,
    gravity: 0,
    angle: 0,
    spin: 0,
    length: (tier === 'special' ? 68 : tier === 'heavy' ? 52 : 34) * scale,
    size: strike ? 2.8 : tier === 'heavy' || tier === 'special' ? 4.2 : 2.8,
    color: style?.primary ?? pal.core,
    coreColor: style?.secondary ?? pal.primary,
    maxFrames: tier === 'special' || isKO ? 14 : tier === 'heavy' ? 12 : 9,
  });

  if ((!strike && tier === 'heavy') || tier === 'special' || isKO) {
    pushParticle(state, {
      kind: 'ring', collision,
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

  // Directional high-velocity streaks radiating from the point of impact
  const streakCount = light ? 4 : medium ? 7 :
    tier === 'special' || isKO ? 18 : tier === 'heavy' ? 13 : tier === 'armor' ? 10 : tier === 'block' ? 8 : 9;
  const fan = strike ? Math.ceil(streakCount * 0.8) : guard ? streakCount : 0;
  const spread = guard ? 1.23 : style?.spread ?? 1.42;
  // Clear the contact silhouette before friction slows the spray.
  const launch = armor ? (armor.heavy ? 30 : 16) : clash ? 25 : collision ? 17 : 0;
  const speedScale = scale * (style?.speed ?? 1) * (armor ? 1.95 : collision ? 1.42 : 1);
  const streakScale = scale * (armor ? (armor.heavy ? 2.5 : 1.65) : 1);
  for (let i = 0; i < streakCount; i++) {
    // Distribute normal strikes across the fan even when only four sparks fly.
    const offset = i < fan
      ? ((i + randRange(0.15, 0.85)) / fan * 2 - 1) * spread
      : randRange(-Math.PI, Math.PI) * (i < streakCount * 0.65 ? 0.48 : 1);
    // Cancelled shots split around the seam. Armour sends the fan back
    // towards the incoming blow while a clean hit carries it through.
    // Even the outer armour streak stays below 90° (1.26 + 0.09π radians).
    const ang = clash ? ((i + 0.5) * Math.PI * 2 / streakCount + offset * 0.075)
      : armor ? baseAngle + Math.PI + ((i + 0.5) / streakCount - 0.5) * 2.8 + offset * 0.09
      : baseAngle + (guard ? Math.PI : 0) + offset * (strike || guard ? facing : 1);
    const shot = shotAt(ang);
    const velocity =
      (tier === 'special' || isKO
        ? randRange(8.5, 18.5)
        : tier === 'heavy'
          ? randRange(7.0, 15.0)
          : randRange(5.5, 11.5)) * speedScale;

    const reach = strike ? randRange(15, 29) * scale : guard ? randRange(8, 15) : 0;
    const tint = (guard || armor) && i % 2 ? undefined : shot;
    pushParticle(state, {
      kind: 'streak', collision,
      attacker,
      tier,
      x: x + Math.cos(ang) * (launch + (reach || randRange(2, 7))),
      y: y + Math.sin(ang) * (launch + (reach || randRange(2, 7))),
      vx: Math.cos(ang) * velocity,
      vy: Math.sin(ang) * velocity,
      drag: 0.86,
      gravity: 0.08,
      angle: ang,
      spin: 0,
      length: randRange(16, tier === 'special' || isKO ? 42 : tier === 'heavy' ? 34 : 24) * streakScale,
      size: randRange(2.0, tier === 'heavy' || tier === 'special' ? 4.2 : 3.0),
      color: tint?.color ?? (i % 3 === 0 ? pal.secondary : pal.primary),
      coreColor: tint?.coreColor ?? pal.core,
      maxFrames: Math.round(randRange(8, tier === 'special' || isKO ? 17 : 13)),
    });
  }

  // Start fighter debris near the rim, clear of the white core during hitstop.
  const shardCount = light ? 2 : medium ? 4 :
    tier === 'special' || isKO ? 10 : tier === 'heavy' ? 7 : tier === 'armor' ? 6 : 4;
  const origin = (axis: number) => strike
    ? axis * flareLength * randRange(0.72, 1.15)
    : (collision ? 23 * axis : 0) + randRange(-4, 4);
  for (let i = 0; i < shardCount; i++) {
    const ang = clash ? (i + randRange(0.15, 0.85)) * Math.PI * 2 / shardCount
      : armor ? baseAngle + Math.PI + randRange(-1.4, 1.4)
      : guard ? baseAngle + Math.PI + randRange(-1.25, 1.25)
      : strike ? baseAngle + facing * ((i + randRange(0.2, 0.8)) / shardCount - 0.5) * Math.PI * 1.6
      : baseAngle + randRange(-Math.PI * 0.72, Math.PI * 0.72);
    const shot = shotAt(ang);
    const discFragment = shot?.kind === 'disc';
    const speed = randRange(3.5, tier === 'special' || isKO ? 11.5 : 8.8) * scale * (discFragment ? 1.8 : collision ? 1.48 : 1);
    const primary = shot?.color ?? pal.primary;
    const secondary = shot ? shot.secondaryColor ?? shot.color : pal.secondary;
    pushParticle(state, {
      kind: 'shard', discFragment,
      attacker,
      tier,
      x: x + origin(Math.cos(ang)),
      y: y + origin(Math.sin(ang)),
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - randRange(0.5, 2.8),
      drag: 0.91,
      gravity: discFragment ? 0.64 : style?.shardGravity ?? 0.28,
      angle: randRange(0, Math.PI * 2),
      spin: randRange(-0.32, 0.32),
      length: randRange(5, tier === 'special' || isKO ? 11 : 8.5),
      size: randRange(2.6, 5.2),
      color: i % 2 ? secondary : primary,
      coreColor: shot?.coreColor ?? pal.core,
      maxFrames: Math.round(randRange(11, tier === 'special' || isKO ? 22 : 16)),
    });
  }

  // Lingering hot embers
  const emberCount = guard || light ? 0 : medium ? 3 :
    tier === 'special' || isKO ? 12 : tier === 'heavy' ? 7 : tier === 'armor' ? 6 : 4;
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

  // Keep the core of the strike legible over the debris.
  if (strike || guard || collision) flare();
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
