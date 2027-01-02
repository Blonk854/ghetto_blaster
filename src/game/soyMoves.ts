import { CharacterConfig, MoveButton, MoveData, RyuNormalContext } from './types';

export const SOY_CLOSE_RANGE = 85;

// Gravity is applied before movement. After n ticks the height offset is
// n * (velocityY + gravity * (n + 1) / 2). Include the tick that lands.
export function shoryukenFlightTicks(move: MoveData, gravity: number): number {
  return Math.ceil(-2 * move.velocityY! / gravity - 1);
}

// GIF frames 4–12. The first two drawings repeat at different heights,
// and the last two differ only in Ryu's headband and belt tails.
const shoryukenAir = [3, 3, 4, 4, 5, 6, 7, 8, 8];
export function shoryukenFrame(tick: number, move: MoveData, gravity: number): number {
  if (tick < move.startup) return tick;
  const airborne = shoryukenFlightTicks(move, gravity) - 1;
  const index = Math.floor((tick - move.startup) * shoryukenAir.length / airborne);
  return shoryukenAir[Math.min(index, shoryukenAir.length - 1)];
}

export function shoryukenHitbox(tick: number, move: MoveData, gravity: number) {
  // The first extension sweeps from the chamber to overhead. After the
  // turn the fist is above the crown and only the raised arm can connect.
  return shoryukenFrame(tick, move, gravity) === 3
    ? move.hitbox
    : { x: -17, y: -253, w: 53, h: 82 };
}

// Zero-based GIF frames 1–5 (3 and 4 coincide), 6–9 repeated, then 22–24.
// Collisions precede animation advancement, so both must sample the same tick.
const hurricaneStartup = [0, 0, 1, 2, 2, 3, 3];
export function hurricaneFrame(tick: number, move: MoveData): number {
  const spin = tick - move.startup;
  if (spin < 0) return hurricaneStartup[tick];
  if (spin < move.active) return 4 + Math.floor(spin / 2) % 4;
  return 8 + Math.min(2, Math.floor((spin - move.active) / 3));
}

export function hurricaneHitbox(tick: number, move: MoveData) {
  const frame = hurricaneFrame(tick, move);
  const box = move.hitbox;
  if (frame === 5) return box;
  if (frame === 7) return { ...box, x: -box.x - box.w };
  // On the intervening quarter turns the kick points into or out of the screen.
  return null;
}

// World Warrior move vocabulary, with timings/damage tuned to this engine's units.
export function configureSoy(cfg: CharacterConfig): void {
  cfg.description = 'Classic karate all-rounder: fireballs, rising uppercuts, hurricane kicks, and a full six-button normal game.';
  cfg.walkForwardSpeed = 3.2;
  cfg.walkBackwardSpeed = 2.5;
  cfg.jumpVelocityX = 3.7;
  cfg.specialGuides = [
    { name: 'Hadouken', input: '↓ ↘ → + Punch (J/K/L)', summary: 'Two-palm fireball. Strength controls projectile speed.' },
    { name: 'Tatsumaki Senpukyaku', input: '↓ ↙ ← + Kick (U/I/O)', summary: 'Traveling hurricane kick. Ground start; strength controls travel duration.' },
    { name: 'Shoryuken', input: '→ ↓ ↘ + Punch (J/K/L)', summary: 'Invulnerable rising uppercut with vulnerable descent.' },
    { name: 'Throws', input: 'Near opponent: ← or → + K/L', summary: 'Medium punch shoulder throw or heavy punch hip throw. Back reverses the throw.' },
  ];
  cfg.moves.special1 = { ...cfg.moves.special1, name: 'Hadouken', startup: 12, active: 1, recovery: 28 };
  cfg.moves.special2 = { ...cfg.moves.special2, name: 'Tatsumaki Senpukyaku', startup: hurricaneStartup.length, active: 24, recovery: 12,
    velocityX: 3.7, velocityY: -8.4, launchOnActive: true, hoverFrames: 24, landRecovery: 12,
    damage: 105, knockbackY: -6, hitbox: { x: 16, y: -134, w: 88, h: 40 } };
  cfg.moves.special3 = { ...cfg.moves.special2, id: 'special3', anim: 'special3', name: 'Shoryuken',
    startup: 3, active: 11, recovery: 24, damage: 125, velocityX: 2.4, velocityY: -12,
    hoverFrames: undefined, invulnFrames: 12, landRecovery: 18,
    knockbackX: 7, knockbackY: -12, hitbox: { x: 17, y: -256, w: 38, h: 164 } };
  // Standing jab spans the extended arm to the knuckles at x=374 in the 2x cell.
  cfg.moves.a1L.hitbox = { x: 37, y: -161, w: 62, h: 35 };
  // Both standing straights use the same extended forearm. The lower edge
  // overlaps the standing head hurtbox even for the shortest fighter.
  const straightBox = { x: 58, y: -166, w: 58, h: 40 };
  cfg.moves.a1M.hitbox = straightBox;
  Object.assign(cfg.moves.a1H, { name: 'Fierce Straight', hitbox: { ...straightBox } });
  const highKickBox = { x: 30, y: -198, w: 58, h: 78 };
  Object.assign(cfg.moves.a2L, { name: 'Standing Short', hitLevel: 'mid', hitbox: highKickBox });
  cfg.moves.a2M.hitbox = { ...highKickBox };
  Object.assign(cfg.moves.a2H, { name: 'Standing Roundhouse', hitLevel: 'mid', knockdown: false,
    knockbackY: 0, hitbox: { x: 59, y: -202, w: 61, h: 90 } });
  cfg.winQuotes = cfg.winQuotes.map(q => q.replace('Street Press', 'Shoryuken'));
}

export function soySpecial(move: MoveData, button: MoveButton): MoveData {
  const strength = button.endsWith('L') ? 0 : button.endsWith('M') ? 1 : 2;
  if (move.id === 'special1') return { ...move, projectile: { ...move.projectile!, speed: [5.2, 7.4, 9.6][strength] } };
  if (move.id === 'special2') return { ...move, active: [16, 24, 32][strength], hoverFrames: [16, 24, 32][strength], velocityX: [3.2, 3.7, 4.2][strength] };
  return { ...move, velocityY: [-9, -12, -14][strength], velocityX: [1.6, 2.4, 3][strength], active: [8, 11, 14][strength], invulnFrames: [9, 12, 15][strength] };
}

export function soyNormal(cfg: CharacterConfig, button: MoveButton, context: RyuNormalContext): MoveData {
  const base = cfg.moves[button];
  const tier = button.endsWith('L') ? 0 : button.endsWith('M') ? 1 : 2;
  const punch = button.startsWith('a1');
  const air = context === 'jump' || context === 'neutral';
  const sweep = context === 'crouch' && !punch && tier === 2;
  const uppercut = context === 'crouch' && punch && tier === 2;
  const crouchStraight = context === 'crouch' && punch && tier < 2;
  const closeJab = context === 'close' && button === 'a1L';
  const closeStrong = context === 'close' && button === 'a1M';
  const closeFierce = context === 'close' && button === 'a1H';
  const closeShort = context === 'close' && button === 'a2L';
  const closeForward = context === 'close' && button === 'a2M';
  const closeRoundhouse = context === 'close' && button === 'a2H';
  const names = punch ? ['Jab', 'Strong', 'Fierce'] : ['Short', 'Forward', 'Roundhouse'];
  return { ...base, name: `${context} ${names[tier]}`, anim: `ryu_${context}_${button}`,
    startup: [4, 6, 9][tier], active: air ? 10 : [3, 4, 5][tier], recovery: [7, 12, 19][tier],
    damage: [40, 70, 105][tier], hitLevel: air ? 'overhead' : context === 'crouch' && !punch ? 'low' : 'mid',
    knockdown: sweep, launcher: uppercut, knockbackY: sweep ? -6 : 0, cancelable: !air && !sweep,
    // The raised elbow reaches x=282 in the 2x cell. Include the upper arm down to the sleeve.
    hitbox: closeJab ? { x: 20, y: -186, w: 29, h: 60 }
      // Sweep up to the bent arm at x=298, y=20 in the 2x cell.
      : closeStrong ? { x: 14, y: -232, w: 44, h: 142 }
      // The close fierce sweeps from chest level to the fist at y=12, elbow at x=322 (2x).
      : closeFierce ? { x: 37, y: -241, w: 34, h: 140 }
      // The close short runs from the bent knee to the toe at x=459 in the 2x cell.
      : closeShort ? { x: 67, y: -119, w: 78, h: 63 }
      // The folded leg reaches x=441 at the knee, with the tucked shoe below it.
      : closeForward ? { x: 55, y: -147, w: 80, h: 69 }
      // The descending leg reaches the heel at x=537 in the 2x cell.
      : closeRoundhouse ? { x: 58, y: -190, w: 129, h: 95 }
      // The kneeling jab reaches from the lead shoulder to the extended knuckles.
      : crouchStraight ? { x: 58, y: -103, w: 78, h: 24 }
      // Follow the rising arm over the planted lead foot, up to the knuckles.
      : uppercut ? { x: 55, y: -239, w: 30, h: 136 }
      : context === 'crouch' && button === 'a2L' ? { x: 44, y: -30, w: 65, h: 32 }
      : context === 'crouch' && button === 'a2M' ? { x: 42, y: -32, w: 129, h: 32 }
      : sweep ? { x: 42, y: -38, w: 96, h: 40 }
      : air && punch ? { x: 52, y: -124, w: 42, h: 31 }
      : context === 'jump' && button === 'a2L' ? { x: 14, y: -82, w: 23, h: 30 }
      : context === 'jump' && !punch ? { x: 62, y: -104, w: 68, h: 42 }
      : context === 'neutral' && !punch ? { x: 40, y: -122, w: 58, h: 36 }
      : { x: 18, y: context === 'crouch' ? (punch ? -72 : -36) : air ? -96 : -120,
      w: context === 'close' ? 42 : [45, 62, 76][tier], h: air ? 45 : 30 } };
}

export function soyThrow(cfg: CharacterConfig, button: MoveButton, backward: boolean): MoveData {
  return { ...cfg.moves[button], name: button === 'a1M' ? 'Shoulder Throw' : 'Hip Throw',
    anim: button === 'a1M' ? 'shoulderThrow' : 'hipThrow', startup: 2, active: 2, recovery: 24,
    isCommandGrab: true, cancelable: false, damage: 120, knockdown: true,
    knockbackX: backward ? -10 : 10, knockbackY: -10,
    // Cover each grip from the reaching forearms down to a low guard.
    hitbox: button === 'a1M' ? { x: 43, y: -157, w: 51, h: 80 } : { x: 30, y: -151, w: 55, h: 74 } };
}
