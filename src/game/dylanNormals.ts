import type { AnimationId, Box, CharacterConfig, MoveButton, MoveData } from './types';

// Each strike has one contact drawing. Derive both clocks from its surrounding
// poses so the first active tick and the return to guard cannot drift apart.
function strike(
  anim: AnimationId, name: string, damage: number,
  windup: number[], active: number, recovery: number[], hitbox: Box,
) {
  const ticks = (holds: number[]) => holds.reduce((sum, hold) => sum + hold, 0);
  return {
    frameDurations: [...windup, active, ...recovery],
    move: { anim, name, damage, startup: ticks(windup), active, recovery: ticks(recovery), hitbox },
  };
}

// Quick checks up close, with a longer commitment for the two farthest pokes.
// Keep the original reach and contact drawings for each standing attack.
export const dylanStanding = {
  a1L: strike('attack1L', 'Jab', 40, [4], 3, [8], { x: 26, y: -116, w: 55, h: 28 }),
  a1M: strike('attack1M', 'Reverse Straight', 76, [7], 5, [5, 6], { x: 26, y: -134, w: 68, h: 48 }),
  a1H: strike('attack1H', 'Spinning Backfist', 116, [6, 7], 6, [9, 11], { x: 32, y: -138, w: 96, h: 48 }),
  a2L: strike('attack2L', 'Quick Snap Kick', 44, [5], 4, [9], { x: 22, y: -88, w: 72, h: 46 }),
  a2M: strike('attack2M', 'Side Thrust Kick', 82, [4, 6], 5, [4, 4, 4, 3], { x: 24, y: -132, w: 104, h: 48 }),
  a2H: strike('attack2H', 'Standing Roundhouse', 114, [5, 7], 6, [4, 4, 5, 5], { x: 22, y: -186, w: 88, h: 104 }),
};

export const dylanNormals = {
  crouch: {
    a1L: strike('crouchAttack1', 'Crouch Poke', 48, [5], 4, [8], { x: 20, y: -90, w: 76, h: 30 }),
    a1M: strike('crouchAttack1M', 'Crouch Cross', 74, [7], 5, [12], { x: 18, y: -98, w: 64, h: 34 }),
    // The raised forearm catches jump-ins but clears a low guard.
    a1H: strike('crouchAttack1H', 'Crouch Uppercut', 108, [5, 5], 6, [9, 9], { x: 25, y: -191, w: 48, h: 88 }),
    a2L: strike('crouchAttack2L', 'Crouch Light Kick', 44, [4], 4, [8], { x: 22, y: -55, w: 82, h: 34 }),
    a2M: strike('crouchAttack2M', 'Crouch Medium Kick', 72, [3, 4], 5, [4, 4, 5], { x: 24, y: -48, w: 86, h: 38 }),
    a2H: strike('crouchAttack2', 'Low Sweep', 102, [4, 5], 6, [5, 5, 5, 5], { x: 26, y: -36, w: 90, h: 34 }),
  },
  jump: {
    a1L: strike('airAttack1', 'Jumping Jab', 46, [4], 6, [7], { x: 22, y: -88, w: 54, h: 40 }),
    a1M: strike('airAttack1M', 'Jumping Cross', 72, [6], 8, [4, 5], { x: 20, y: -94, w: 60, h: 44 }),
    a1H: strike('airAttack1H', 'Jumping Hammerfist', 104, [4, 5], 7, [4, 4, 5], { x: 22, y: -100, w: 62, h: 58 }),
    a2L: strike('airAttack2', 'Jumping Snap Kick', 50, [5], 7, [8], { x: 24, y: -76, w: 72, h: 42 }),
    a2M: strike('airAttack2M', 'Jumping Roundhouse', 80, [3, 4], 9, [5, 5], { x: 24, y: -80, w: 76, h: 48 }),
    a2H: strike('airAttack2H', 'Jumping Side Kick', 110, [5, 5], 8, [3, 3, 4, 4], { x: 26, y: -74, w: 80, h: 44 }),
  },
  forward: {
    a1L: strike('forwardAirAttack1', 'Flying Jab', 46, [4], 6, [3, 4], { x: 22, y: -82, w: 58, h: 42 }),
    a1M: strike('forwardAirAttack1M', 'Flying Cross', 72, [3, 3], 8, [4, 5], { x: 18, y: -90, w: 60, h: 50 }),
    a1H: strike('forwardAirAttack1H', 'Double Hammer', 104, [4, 5], 7, [4, 4, 5], { x: 22, y: -96, w: 64, h: 56 }),
    a2L: strike('forwardAirAttack2', 'Flying Knee', 50, [5], 7, [4, 4], { x: 24, y: -96, w: 66, h: 48 }),
    a2M: strike('forwardAirAttack2M', 'Flying Thrust Kick', 80, [3, 4], 9, [5, 5], { x: 24, y: -75, w: 84, h: 48 }),
    a2H: strike('forwardAirAttack2H', 'Flying Heel Strike', 110, [5, 5], 8, [4, 5, 5], { x: 26, y: -78, w: 86, h: 50 }),
  },
};

export function dylanNormal(cfg: CharacterConfig, button: MoveButton, context: keyof typeof dylanNormals): MoveData {
  const { move } = dylanNormals[context][button];
  const air = context !== 'crouch';
  const sweep = !air && button === 'a2H';
  // Keep the button's cancel tier, impact pause, stun and horizontal push.
  // Standing roundhouse has no launch, so only the low sweep supplies one.
  return {
    ...cfg.moves[button], ...move,
    hitLevel: air ? 'overhead' : button.startsWith('a1') ? 'mid' : 'low',
    knockdown: sweep, knockbackY: sweep ? -6 : 0,
    cancelable: !air && !button.endsWith('H'),
  };
}
