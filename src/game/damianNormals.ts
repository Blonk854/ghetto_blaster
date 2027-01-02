import type { AnimationId, Box, HitLevel, MoveButton, MoveData } from './types';

// Painted contact points relative to the 2× foot pivot. The attack boxes still determine hits.
export const damianContact: Partial<Record<AnimationId, readonly [number, number]>> = {
  attack1L: [155, 284],
  forwardAttack1L: [168, 185],
  attack1M: [191, 272],
  attack1H: [232, 273],
  attack2L: [160, 70],
  forwardAttack2L: [73, 201],
  attack2M: [207, 219],
  attack2H: [205, 70],
  crouchAttack1: [191, 192],
  crouchAttack1M: [221, 222],
  crouchAttack1H: [235, 220],
  crouchAttack2L: [196, 30],
  crouchAttack2M: [202, 29],
  crouchAttack2: [202, 26],
  airAttack1: [158, 160],
  airAttack1M: [158, 129],
  jumpHeadbutt: [108, 308],
  faceGrab: [96, 321],
  chestGrab: [98, 281],
  aerialShoulderToss: [141, 210],
  airAttack1H: [158, 117],
  airAttack2: [160, 115],
  airAttack2M: [160, 103],
  airAttack2H: [160, 98],
  kneeDrop: [91, 60],
};

const light = { hitstun: 14, blockstun: 11, hitstop: 4, knockbackX: 4.5 };
const medium = { hitstun: 19, blockstun: 14, hitstop: 6, knockbackX: 7.5 };
const heavy = { hitstun: 25, blockstun: 17, hitstop: 9, knockbackX: 11 };

// Cell 1 is the only contact drawing. Air kicks spend their last three cells
// recoiling and flipping, so all three count toward recovery.
function strike(
  id: MoveData['id'], anim: AnimationId, name: string, hitLevel: HitLevel,
  impact: typeof light, damage: number, holds: [number, number, number] | [number, number, number, number, number],
  hitbox: Box,
): MoveData & { animFrameDurations: number[] } {
  const [startup, active, ...retract] = holds;
  const sweep = id === 'crouchA2';
  return {
    id, anim, name, hitLevel, hitbox, damage, ...impact,
    startup, active, recovery: retract.reduce((sum, ticks) => sum + ticks, 0), animFrameDurations: holds,
    chipDamage: 0, knockdown: sweep, knockbackY: sweep ? -6 : 0,
    cancelable: hitLevel !== 'overhead' && !sweep && id !== 'a1H',
  };
}

export const damianCrouch = {
  a1L: strike('crouchA1', 'crouchAttack1', 'Crouch Poke', 'mid', light, 56, [7, 4, 8],
    { x: 24, y: -121, w: 86, h: 45 }),
  a1M: strike('a1M', 'crouchAttack1M', 'Kneeling Cross', 'mid', medium, 87, [9, 5, 14],
    { x: 28, y: -135, w: 99, h: 50 }),
  a1H: {
    ...strike('a1H', 'crouchAttack1H', 'Crouching Heavy Punch', 'mid', heavy, 128, [12, 6, 21],
      { x: 31, y: -144, w: 107, h: 57 }),
    launcher: true,
  },
  a2L: strike('a2L', 'crouchAttack2L', 'Crouching Light Kick', 'low', light, 54, [7, 4, 10],
    { x: 26, y: -40, w: 94, h: 38 }),
  a2M: strike('a2M', 'crouchAttack2M', 'Crouching Medium Kick', 'low', medium, 84, [9, 5, 15],
    { x: 28, y: -38, w: 106, h: 36 }),
  a2H: strike('crouchA2', 'crouchAttack2', 'Low Sweep', 'low', heavy, 118, [11, 5, 18],
    { x: 30, y: -36, w: 115, h: 35 }),
} satisfies Record<MoveButton, MoveData>;

export const damianJump = {
  a1L: strike('a1L', 'airAttack1', 'Jumping Light Punch', 'overhead', light, 54, [5, 7, 9],
    { x: 22, y: -112, w: 78, h: 62 }),
  a1M: strike('a1M', 'airAttack1M', 'Jumping Medium Punch', 'overhead', medium, 83, [7, 8, 11],
    { x: 23, y: -104, w: 78, h: 60 }),
  a1H: strike('a1H', 'airAttack1H', 'Jumping Heavy Punch', 'overhead', heavy, 121, [10, 7, 14],
    { x: 24, y: -98, w: 81, h: 60 }),
  a2L: strike('a2L', 'airAttack2', 'Jumping Light Kick', 'overhead', light, 60, [6, 8, 3, 3, 4],
    { x: 22, y: -91, w: 78, h: 61 }),
  a2M: strike('a2M', 'airAttack2M', 'Jumping Medium Kick', 'overhead', { ...medium, hitstop: 7 }, 94, [8, 10, 4, 4, 4],
    { x: 22, y: -86, w: 74, h: 56 }),
  a2H: strike('a2H', 'airAttack2H', 'Jumping Heavy Kick', 'overhead', heavy, 128, [10, 8, 4, 5, 5],
    { x: 24, y: -92, w: 84, h: 62 }),
} satisfies Record<MoveButton, MoveData>;

// Trade some of the stationary heavy's damage for the long horizontal reach.
export const damianForwardPunch = strike(
  'a1H', 'forwardAirAttack1H', 'Forward Jumping Heavy Punch', 'overhead',
  heavy, 114, [9, 8, 15], { x: 36, y: -128, w: 112, h: 46 },
);

// Down commands keep their original impact and timing independently of the
// six jump buttons. Splash and Knee Drop stay extended until touchdown.
const airPunch = {
  id: 'airA1', hitLevel: 'overhead', damage: 83, chipDamage: 0,
  hitstun: 17, blockstun: 12, hitstop: 6, knockbackX: 6.5, knockbackY: 0,
  knockdown: false, cancelable: false,
} as const;

export const damianAirCommands = {
  jumpHeadbutt: {
    ...airPunch, name: 'Jump Headbutt', anim: 'jumpHeadbutt',
    startup: 3, active: 5, recovery: 4, hitbox: { x: 38, y: -190, w: 29, h: 36 },
  },
  siberianSplash: {
    ...airPunch, name: 'Siberian Splash', anim: 'siberianSplash',
    startup: 5, active: 17, recovery: 0, hitbox: { x: -78, y: -126, w: 182, h: 64 },
  },
  kneeDrop: {
    id: 'airA2', name: 'Knee Drop', anim: 'kneeDrop', hitLevel: 'overhead',
    startup: 3, active: 11, recovery: 0, hitbox: { x: 16, y: -53, w: 37, h: 42 },
    damage: 99, chipDamage: 0, hitstun: 20, blockstun: 14, hitstop: 7,
    knockbackX: 8, knockbackY: 0, knockdown: false, cancelable: false,
  },
} satisfies Record<string, MoveData>;
