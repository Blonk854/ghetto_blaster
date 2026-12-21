import { CHARACTERS } from './characters';
import type { CharacterId } from './types';

const bonusArenas = {
  roller: {
    arenaName: 'Midnight Roller Palace',
    arenaSubtitle: 'Northside District · Saturday Night',
  },
  lantern: {
    arenaName: 'Lantern Courtyard Market',
    arenaSubtitle: 'Old Quarter Plaza · Evening',
  },
};

export type ArenaId = CharacterId | keyof typeof bonusArenas;
export type VenueChoice = 'home' | 'player' | keyof typeof bonusArenas;

export function isBonusArena(id: ArenaId): id is keyof typeof bonusArenas {
  return id in bonusArenas;
}

export function arenaInfo(id: ArenaId) {
  return isBonusArena(id) ? bonusArenas[id] : CHARACTERS[id];
}

export function resolveArena(choice: VenueChoice, player: CharacterId, cpu: CharacterId): ArenaId {
  if (choice === 'home') return cpu;
  if (choice === 'player') return player;
  return choice;
}

// Keep the original market artwork and its preview together.
export function arenaPreview(id: ArenaId) {
  const folder = id === 'lantern' ? 'lorena' : id === 'lorena' ? 'plaza' : id;
  return `/assets/arenas/${folder}/preview.webp`;
}

export function venueChoices(player: CharacterId, cpu: CharacterId): VenueChoice[] {
  return player === cpu ? ['home', 'roller', 'lantern'] : ['home', 'roller', 'lantern', 'player'];
}
