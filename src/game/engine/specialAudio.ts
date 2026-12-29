import type { SpecialEffect } from '../audio/specialEffects';
import { CLOTHESLINE_TURN } from '../damianSpins';
import { ATOMIC_DROP, DOUBLE_SUPLEX, PILEDRIVER } from '../damianThrows';
import { DOCKSIDE_SLAM } from '../sprites/spriteMetadata';
import type { CharacterId, FighterRuntime, MoveData, MoveId } from '../types';

const starts: Record<CharacterId, Partial<Record<MoveId, SpecialEffect>>> = {
  soy: { special1: 'waveCharge', special2: 'hurricaneStart', special3: 'uppercut' },
  dylan: { special1: 'discGolf', special2: 'flashKick' },
  lorena: { special1: 'kiCharge', special2: 'rapidStart', special3: 'birdStart' },
  damian: {
    special1: 'barge', spinningLariat: 'lariat', spinningClothesline: 'clothesline',
    special2: 'reach', special3: 'reach', atomicDrop: 'reach', doubleRussianSuplex: 'reach',
  },
};

export function specialStart(char: CharacterId, id: MoveId) {
  return starts[char][id] ?? 'special';
}

// Follow simulation ticks so hitstop, interruptions and shorter strength
// variants never leave a string of swishes queued in the audio context.
export function specialMotion(f: FighterRuntime, move: MoveData): SpecialEffect | undefined {
  const tick = f.stateFrame;
  const age = tick - move.startup;
  if (f.charId === 'lorena' && move.hitInterval) {
    // Start the swish three ticks before the foot arrives, leaving the
    // contact tick clear for whichever hit or guard the collision produces.
    const kick = age + 3;
    if (kick >= 0 && kick < move.active && kick % move.hitInterval === 0 &&
        kick / move.hitInterval < (move.maxHits ?? 1)) {
      return move.id === 'special2' ? 'rapidKick' : 'birdTurn';
    }
  }
  if (age < 0) return;
  if (f.charId === 'soy' && move.id === 'special2' && age < move.active && age % 8 === 0) {
    return 'hurricaneTurn';
  }
  if (f.charId !== 'damian') return;
  if (move.id === 'spinningLariat' || move.id === 'spinningClothesline') {
    // The first extension is in the windup sample. Arms pass every six ticks.
    if (tick === CLOTHESLINE_TURN && move.id === 'spinningClothesline') return 'clothesline';
    if (age > 0 && age < move.active && age % 6 === 0) return 'armSweep';
  }
  if (!f.moveHasHit || !move.isCommandGrab) return;
  switch (move.id) {
    case 'special2':
      if (tick === DOCKSIDE_SLAM.scoop) return 'scoop';
      break;
    case 'special3':
      if (tick === PILEDRIVER.scoop) return 'scoop';
      if (tick === PILEDRIVER.lift || tick === PILEDRIVER.lift + PILEDRIVER.turn) return 'driverTurn';
      break;
    case 'atomicDrop':
      if (tick === ATOMIC_DROP.lift) return 'scoop';
      if (tick === ATOMIC_DROP.launch) return 'dive';
      break;
    case 'doubleRussianSuplex':
      if (tick === DOUBLE_SUPLEX.lift || tick === DOUBLE_SUPLEX.pickup) return 'backArch';
      if (tick === DOUBLE_SUPLEX.leap) return 'dive';
      break;
  }
}
