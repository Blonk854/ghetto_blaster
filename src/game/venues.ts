import { CHARACTERS } from './characters';
import type { CharacterId } from './types';

export type VenueChoice = 'home' | 'roller';
export type ArenaId = CharacterId | 'roller';

const rollerPalace = {
  arenaName: 'Midnight Roller Palace',
  arenaSubtitle: 'Northside District · Saturday Night',
};

export function arenaInfo(id: ArenaId) {
  return id === 'roller' ? rollerPalace : CHARACTERS[id];
}
