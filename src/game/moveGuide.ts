import type { CharacterId, MoveButton } from './types';
import { PAD_LABELS } from './gamepad';

export const devices = ['PlayStation', 'Fire TV', 'Gamepad', 'Keyboard'] as const;
export type Device = typeof devices[number];

export function bindings(device: Device) {
  const keys = device === 'Keyboard'
    ? { punch: 'J / K / L', kick: 'U / I / O', confirm: 'Enter', back: 'Esc', pause: 'Esc', random: 'R', guide: 'M' }
    : PAD_LABELS[device];
  const [a1L, a1M, a1H] = keys.punch.split(' / ');
  const [a2L, a2M, a2H] = keys.kick.split(' / ');
  return { ...keys, a1L, a1M, a1H, a2L, a2M, a2H };
}

// Motions are relative to the opponent. A diagonal is one simultaneous input.
export type Direction = '←' | '→' | '↓' | '↑' | '↘' | '↙' | '↗' | '↖';
const mirror: Record<Direction, Direction> = {
  '←': '→', '→': '←', '↓': '↓', '↑': '↑', '↘': '↙', '↙': '↘', '↗': '↖', '↖': '↗',
};
const keyboard: Record<Direction, string> = {
  '←': 'A', '→': 'D', '↓': 'S', '↑': 'W', '↘': 'S+D', '↙': 'S+A', '↗': 'W+D', '↖': 'W+A',
};

export function directionKey(dir: Direction, device: Device, left: boolean) {
  const physical = left ? mirror[dir] : dir;
  return device === 'Keyboard' ? keyboard[physical] : physical;
}

export interface Command {
  motion: Direction[];
  buttons: MoveButton[];
  charge?: boolean;
  rapid?: boolean;
  eitherSide?: boolean;
}

export interface GuideMove {
  name: string;
  summary: string;
  input: Command[];
}

export interface MoveGroup {
  title: string;
  moves: GuideMove[];
}

export const punches: MoveButton[] = ['a1L', 'a1M', 'a1H'];
export const kicks: MoveButton[] = ['a2L', 'a2M', 'a2H'];
const lightMedium: MoveButton[] = ['a2L', 'a2M'];
const throwPunch: MoveButton[] = ['a1M', 'a1H'];
const quarterForward: Direction[] = ['↓', '↘', '→'];
const quarterBack: Direction[] = ['↓', '↙', '←'];
const halfForward: Direction[] = ['←', '↙', ...quarterForward];
const halfBack: Direction[] = ['→', '↘', ...quarterBack];

function command(motion: Direction[], buttons: MoveButton[] = []): Command {
  return { motion, buttons };
}

function either(...buttons: MoveButton[]): Command {
  return { motion: ['←', '→'], buttons, eitherSide: true };
}

function move(name: string, summary: string, ...input: Command[]): GuideMove {
  return { name, summary, input };
}

const chargeUp: Command = { motion: ['↓', '↑'], buttons: kicks, charge: true };

export const moveGuides: Record<CharacterId, MoveGroup[]> = {
  soy: [
    { title: 'Special moves', moves: [
      move('Hadouken', 'A heavier punch sends the fireball faster.', command(quarterForward, punches)),
      move('Shoryuken', 'Rise through an attack. Watch out on the way down.', command(['→', '↓', '↘'], punches)),
      move('Tatsumaki Senpukyaku', 'Start on the ground. A heavier kick travels farther.', command(quarterBack, kicks)),
    ] },
    { title: 'Close throws', moves: [
      move('Shoulder Throw', 'Throw over the shoulder. Hold back to switch sides.', either('a1M')),
      move('Hip Throw', 'Throw over the hip. Hold back to switch sides.', either('a1H')),
    ] },
  ],
  damian: [
    { title: 'Special moves', moves: [
      move('Bouncer Barge', 'Charge through light attacks with an armored shoulder rush.', command(quarterForward, punches)),
      move('Spinning Lariat', 'Catch jumpers on either side. Low sweeps slip underneath.', command(quarterForward, lightMedium)),
      move('Spinning Clothesline', 'Spin twice to catch a late approach and knock them down.', command(quarterForward, ['a2H'])),
    ] },
    { title: 'Special throws · Up close', moves: [
      move('Dockside Slam', 'Grab through a guard and switch sides.', command(quarterBack, kicks)),
      move('Spinning Piledriver', 'Spin twice and slam. A miss leaves you open.', command(halfBack, punches)),
      move('Atomic Drop', 'Leap onto your opponent and carry them toward the corner.', command(halfForward, lightMedium)),
      move('Double Russian Suplex', 'Two slams from one catch. Damian’s strongest throw.', command(halfForward, ['a2H'])),
    ] },
    { title: 'Close grabs', moves: [
      move('Face Grab', 'Catch the face and shove forward.', command(['→'], ['a1M'])),
      move('Chest Grab', 'Grab the chest and take them down.', command(['←'], ['a1M'])),
      move('Bite Grab', 'Hold them in place for repeated bites.', command(['→'], ['a1H'])),
      move('Suplex', 'Arch back and slam them behind you.', command(['←'], ['a1H'])),
      move('Grounder', 'Lift by the collar and slam straight down.', command(['→'], ['a2M'])),
    ] },
    { title: 'Forward attacks', moves: [
      move('Forward Light Punch', 'Step into a quick punch.', command(['→'], ['a1L'])),
      move('Forward Light Kick', 'Lift a knee against a standing opponent.', command(['→'], ['a2L'])),
      move('Forward Heavy Kick', 'Hit overhead to beat a low guard.', command(['→'], ['a2H'])),
    ] },
    { title: 'Air moves', moves: [
      move('Forward Jumping Heavy Punch', 'Press during a forward jump.', command([], ['a1H'])),
      move('Jump Headbutt', 'Press in midair.', command(['↓'], ['a1M'])),
      move('Siberian Splash', 'Spread out for a diving body attack.', command(['↓'], ['a1H'])),
      move('Knee Drop', 'Press while descending.', command(['↓'], ['a2H'])),
      move('Aerial Shoulder Toss', 'Catch a nearby airborne opponent.', command(['→'], ['a1M'])),
    ] },
  ],
  dylan: [
    { title: 'Charge moves', moves: [
      move('Disc Golf', 'Hold back, then snap forward to fire a spinning disc.',
        { motion: ['←', '→'], buttons: punches, charge: true }),
      move('Flash Upswing', 'Hold down, then spring up to counter a jump.', chargeUp),
    ] },
    { title: 'Throws', moves: [
      move('Body Toss', 'Up close, throw a grounded opponent behind you.', either('a1M')),
      move('Suplex', 'Up close, land a heavier slam with a longer recovery.', either('a1H')),
      move('Air Toss', 'When both fighters are airborne, toss a nearby rival forward.', either(...throwPunch)),
    ] },
    { title: 'Forward attacks', moves: [
      move('Reverse Spin Kick', 'Step forward into a spinning heavy kick.', command(['→'], ['a2H'])),
    ] },
  ],
  lorena: [
    { title: 'Special moves', moves: [
      move('Kikouken', 'A heavier punch sends the projectile faster and farther.', command(quarterForward, punches)),
      move('Hyaku Retsu Kyaku', 'Roll back or tap kicks four times quickly for lightning kicks.',
        command(quarterBack, kicks), { rapid: true, motion: [], buttons: kicks }),
      move('Spinning Bird Kick', 'Roll forward or charge down to launch a spinning attack.',
        command(quarterForward, kicks), chargeUp),
    ] },
    { title: 'Throws', moves: [
      move('Body Toss', 'Up close, use medium punch either way or heavy punch back.',
        either('a1M'), command(['←'], ['a1H'])),
      move('Air Body Toss', 'Grab a nearby opponent while both of you are airborne.', either(...throwPunch)),
    ] },
    { title: 'Forward attacks', moves: [
      move('Forward Elbow', 'Step in with a quick elbow.', command(['→'], ['a1L'])),
      move('Double Palm', 'Push forward with both palms.', command(['→'], ['a1H'])),
      move('Flip Kick', 'Hit overhead to beat a low guard.', command(['→'], ['a2M'])),
      move('Neck Breaker Kick', 'Advance with a heavy knockdown kick.', command(['→'], ['a2H'])),
    ] },
    { title: 'Air moves', moves: [
      move('Stomp Kick', 'Hit from above and bounce off your opponent.', command(['↓'], ['a2M'])),
      move('Wall Jump', 'Tap up again near a wall to spring across the arena.', command(['↑'])),
    ] },
  ],
};
