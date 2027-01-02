import { CHARACTERS } from '../characters';
import { damianContact } from '../damianNormals';
import { isDamianSpin } from '../damianSpins';
import { normalStrike } from '../normalStrike';
import { SPRITE_BAKE_SCALE } from '../sprites/spriteMetadata';
import type { AnimationId, CharacterId, FighterRuntime, MatchState, MoveData } from '../types';
import { getWorldBox } from './combatHelpers';

// Reach and height from the painted foot pivot in logical sprite pixels.
// Tall and diagonal boxes often cover the whole leg rather than just the shoe.
type Tip = readonly [number, number];
const tips: Record<CharacterId, Partial<Record<AnimationId, Tip>>> = {
  soy: {
    attack1L: [85, 139], attack1M: [99, 144], attack1H: [99, 144],
    attack2L: [75, 174], attack2M: [75, 174], attack2H: [99, 172],
    ryu_close_a1L: [12, 184], ryu_close_a1M: [40, 212], ryu_close_a1H: [52, 216],
    ryu_close_a2L: [123, 63], ryu_close_a2M: [112, 121], ryu_close_a2H: [151, 140],
    ryu_crouch_a1H: [69, 211],
  },
  damian: { forwardAttack2H: [57, 177], forwardAirAttack1H: [125, 95] },
  dylan: {
    attack1L: [74, 119], attack1M: [76, 116], attack1H: [113, 117],
    attack2M: [107, 111], crouchAttack1: [87, 79], crouchAttack1H: [59, 166],
  },
  lorena: {
    attack1M: [96, 104], attack2L: [84, 112], attack2M: [68, 161], attack2H: [82, 143],
    airAttack2: [66, 161], airAttack2M: [66, 161], airAttack2H: [75, 145],
    forwardAttack1L: [52, 122], forwardAttack1H: [72, 109],
  },
};

export function strikeTip(f: FighterRuntime, move: MoveData) {
  const contact = f.charId === 'damian' && damianContact[move.anim];
  const tip = contact || tips[f.charId][move.anim];
  if (tip) {
    const scale = CHARACTERS[f.charId].spriteScale / (contact ? SPRITE_BAKE_SCALE : 1);
    return { x: f.x + f.facing * tip[0] * scale, y: f.y - tip[1] * scale };
  }
  const box = getWorldBox(f, move.hitbox);
  return { x: f.facing > 0 ? box.right : box.left, y: (box.top + box.bottom) / 2 };
}

function spinning(f: FighterRuntime) {
  switch (f.charId) {
    case 'soy': return f.animId === 'special2';
    case 'damian': return isDamianSpin(f.currentMove?.id);
    case 'dylan': return f.animId === 'special2' || f.animId === 'attack1H' || f.animId === 'forwardAttack2H';
    case 'lorena': return f.animId === 'special3' || f.animId === 'attack2H' || f.animId === 'forwardAttack2M';
  }
}

export function ageAttackTrails(state: MatchState) {
  if (!state.attackTrails.length) return;
  for (const trail of state.attackTrails) trail.age++;
  state.attackTrails = state.attackTrails.filter(trail => trail.age < trail.lifetime);
}

// Sample once per simulation tick after the actual pose is selected. Rendering
// may run several times between ticks, or skip ticks altogether.
export function recordAttackTrails(state: MatchState, f: FighterRuntime, previousFrame: number) {
  const move = f.currentMove;
  if (f.state !== 'ATTACK' || !move || move.isCommandGrab || move.projectile) return;
  const tick = f.stateFrame - move.startup;
  if (tick < -4 || tick >= move.active) return;
  const { slot, facing, animId, animFrame } = f;
  if (spinning(f) && tick % 2 === 0) {
    state.attackTrails.push({
      kind: 'echo', slot, facing, animId, animFrame, x: f.x, y: f.y, age: 0, lifetime: 5,
    });
  }
  if (tick < 0) return;
  const rising = f.charId === 'soy' && animId === 'special3';
  if (rising || (f.charId === 'lorena' && animId === 'special2')) {
    // Read the extended limb, skipping held cells, chambers and returns.
    // A late first hit can change the cadence of the following kicks.
    const tip = (rising ? risingTips : rapidTips)[animFrame];
    if (!tip || previousFrame === animFrame) return;
    const scale = CHARACTERS[f.charId].spriteScale;
    state.attackTrails.push({
      kind: rising ? 'punch' : 'kick', slot, facing,
      x: f.x + facing * tip[0] * scale, y: f.y - tip[1] * scale,
      angle: rising ? Math.atan2(-150, tip[0]) : Math.atan2(80 - tip[1], tip[0]),
      length: rising ? 112 : 81, width: rising ? 1 : 0.8, low: false, age: 0, lifetime: rising ? 4 : 5,
    });
    return;
  }
  const normal = normalStrike[move.id];
  if (move.isSpecial || !normal || tick !== 0) return;
  const { x, y } = strikeTip(f, move);
  const rise = f.y - y;
  const reach = Math.abs(x - f.x);
  const low = normal.kind === 'kick' && rise < 60;
  const uppercut = normal.kind === 'punch' && (animId === 'crouchAttack1H' && f.charId === 'dylan'
    || animId === 'ryu_crouch_a1H' || animId.startsWith('ryu_close_'));
  const angle = normal.kind === 'kick' ? Math.atan2((low ? 48 : 102) - rise, reach)
    : uppercut ? -1.3 : move.hitLevel === 'overhead' ? Math.atan2(138 - rise, reach) : -0.04;
  const width = { light: 0.64, medium: 0.87, heavy: 1.1 }[normal.strength];
  const length = Math.min((normal.kind === 'kick' ? 120 : 104) * width, uppercut ? 105 : reach + 8);
  state.attackTrails.push({
    kind: normal.kind, slot, facing, x, y, angle, low, length, width, age: 0,
    lifetime: { light: 5, medium: 7, heavy: 9 }[normal.strength],
  });
}

export const rapidTips: Partial<Record<number, Tip>> = { 5: [68, 159], 6: [68, 105], 7: [70, 60] };
export const risingTips: Partial<Record<number, Tip>> = {
  3: [30, 226], 4: [-7, 222], 5: [-17, 218], 6: [-28, 214], 7: [-25, 216],
};
