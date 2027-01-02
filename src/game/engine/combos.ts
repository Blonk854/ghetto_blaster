import type { ComboTechnique, FighterRuntime, MoveData, Projectile } from '../types';
import { COMBO_RULES, GROUND_Y } from './constants';

export function canStrike(f: FighterRuntime, move?: MoveData) {
  if (f.invulnFrames > 0 || f.state === 'WAKEUP') return false;
  if (f.state !== 'KNOCKDOWN') return true;
  // Only a designated launch opens a falling hurtbox. Never hit a grounded
  // body, a carried opponent or a completed juggle.
  return !move?.isCommandGrab && !f.bodyToss && f.health > 0 &&
    f.y < GROUND_Y && !!f.recovery?.airHitsLeft;
}

/** Determine continuity before the collision replaces the defender's state. */
export function comboStrike(a: FighterRuntime, b: FighterRuntime, move: MoveData, shot?: Projectile) {
  const juggle = b.state === 'KNOCKDOWN';
  const linked = !move.isCommandGrab && !b.bodyToss && (juggle || b.state === 'HITSTUN') && a.comboCount > 0;
  // Scale once per distinct attack, including a projectile on arrival. A
  // flurry keeps the same multiplier across all its connected hits.
  const repeat = !shot && a.moveConnected;
  const previous = a.comboFeedback?.scale ?? 100;
  const scale = !linked ? 100 : repeat ? previous : Math.max(COMBO_RULES.minimumScale, previous - COMBO_RULES.scaleStep);
  const launcher = !!move.launcher && !juggle && (linked || b.y < GROUND_Y);
  const finisher = move.knockdown || move.isSpecial || move.id === 'a1H' || move.id === 'a2H';
  const airHitsLeft = launcher ? COMBO_RULES.juggleHits :
    juggle && !finisher ? Math.max(0, (b.recovery?.airHitsLeft ?? 0) - 1) : 0;
  let technique: ComboTechnique | undefined;
  if (launcher) technique = 'launcher';
  else if (juggle) technique = 'juggle';
  else if (linked) {
    if (shot) technique = shot.canceled ? 'specialCancel' : 'link';
    else if (repeat) technique = a.comboFeedback?.technique;
    else technique = a.canceledInto ?? 'link';
  }
  return { linked, scale, technique, launcher, juggle, airHitsLeft };
}

export function cancelAvailable(f: FighterRuntime) {
  const window = f.cancelWindow;
  if (f.state !== 'ATTACK' || !window || !f.moveHasHit) return false;
  const elapsed = f.stateFrame - window.contact;
  return elapsed >= 0 && elapsed <= (window.kind === 'block' ? COMBO_RULES.blockCancel : COMBO_RULES.hitCancel);
}
