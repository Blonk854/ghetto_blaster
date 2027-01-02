import type { CharacterConfig, MoveButton, MoveData } from './types';

// The shared sheets keep the same contact cells at every strength. A zero
// skips a windup in-between on a light attack, never a strike drawing.
function timing(windup: number[], contact: number[], retract: number[]) {
  const ticks = (holds: number[]) => holds.reduce((sum, hold) => sum + hold, 0);
  return {
    startup: ticks(windup), active: ticks(contact), recovery: ticks(retract),
    animFrameDurations: [...windup, ...contact, ...retract],
  };
}

const crouchMedium = timing([1, 2, 2, 1], [4], [1, 2, 2, 2, 2, 2]);
const crouchHeavy = timing([2, 3, 2, 2], [5], [2, 3, 3, 3, 3, 2]);
const jumpJab = timing([1, 1, 0, 1, 1], [2, 2, 2], [1, 1, 1, 2, 2]);
const forwardJab = timing([1, 1, 0, 1, 1], [2, 2, 2], [1, 1, 1, 1, 1, 1, 1]);
const jumpFierce = timing([2, 2, 1, 2, 1], [2, 3, 2], [2, 2, 3, 3, 3]);
const forwardFierce = timing([2, 2, 1, 2, 1], [2, 3, 2], [2, 2, 2, 2, 2, 2, 1]);
const jumpLightKick = timing([1, 1, 0, 1, 1, 1], [2, 2, 2], [1, 1, 1, 1, 1, 1, 2]);
const forwardLightKick = timing([1, 1, 0, 1, 1], [2, 4, 2], [1, 1, 1, 1, 1, 1, 1]);

export function lorenaCrouchPunch(cfg: CharacterConfig, button: MoveButton): MoveData {
  const poke = cfg.moves.crouchA1;
  if (button === 'a1L') return poke;
  const heavy = button === 'a1H';
  // The fist stays at the same reach. Use the button's impact and cancel tier.
  return {
    ...cfg.moves[button], ...(heavy ? crouchHeavy : crouchMedium),
    name: heavy ? 'Crouch Heavy Punch' : 'Crouch Medium Punch',
    anim: poke.anim, hitbox: poke.hitbox, hitLevel: 'mid',
    damage: heavy ? 92 : 64, cancelable: !heavy, launcher: heavy,
  };
}

export function lorenaAirNormal(cfg: CharacterConfig, button: MoveButton, forward: boolean): MoveData {
  const light = button.endsWith('L');
  if (button.startsWith('a1')) {
    const base = cfg.moves.airA1;
    const strength = light ? 'Light' : button === 'a1M' ? 'Medium' : 'Heavy';
    const punch: MoveData = {
      ...base, id: button, name: (forward ? 'Forward ' : '') + 'Jump ' + strength + ' Punch',
      anim: forward ? 'forwardAirAttack1' : 'airAttack1',
      hitbox: forward ? { x: 22, y: -108, w: 64, h: 52 } : base.hitbox,
    };
    if (button === 'a1M') return punch;
    return light
      ? { ...punch, ...(forward ? forwardJab : jumpJab), damage: 38, hitstun: 13, blockstun: 10, hitstop: 4, knockbackX: 4 }
      : { ...punch, ...(forward ? forwardFierce : jumpFierce), damage: 90, hitstun: 22, blockstun: 15, hitstop: 8, knockbackX: 9 };
  }

  const kick = cfg.moves.airA2;
  if (button === 'a2H') {
    return {
      ...kick, id: button, name: forward ? 'Forward Jump Heavy Kick' : 'Jump Heavy Kick',
      anim: forward ? 'forwardAirAttack2H' : 'airAttack2H',
      startup: 6, active: forward ? 12 : 10, recovery: forward ? 8 : 12,
      damage: forward ? 96 : 98, hitstun: 22, blockstun: 15, hitstop: 8, knockbackX: forward ? 8.5 : 9,
      hitbox: forward ? { x: 10, y: -188, w: 68, h: 112 } : { x: 14, y: -184, w: 78, h: 112 },
    };
  }
  const base: MoveData = {
    ...kick, id: button, name: (forward ? 'Forward ' : '') + (light ? 'Jump Light Kick' : 'Jump Medium Kick'),
    anim: forward ? 'forwardAirAttack2' : 'airAttack2',
    hitbox: forward ? { x: 14, y: -96, w: 84, h: 68 } : kick.hitbox,
  };
  if (light) {
    return {
      ...base, ...(forward ? forwardLightKick : jumpLightKick),
      damage: forward ? 48 : 46, hitstun: 14, blockstun: 10, hitstop: 4, knockbackX: 5,
    };
  }
  return forward
    ? { ...base, startup: 5, active: 12, recovery: 10, damage: 78, hitstun: 19, knockbackX: 7.5 }
    : base;
}
