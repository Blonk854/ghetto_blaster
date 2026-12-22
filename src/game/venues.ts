import { CHARACTER_ORDER, CHARACTERS } from './characters';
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
  detroit: {
    arenaName: 'Motor City Dead End',
    arenaSubtitle: 'Detroit, Michigan · Winter Dusk',
  },
};

export type ArenaId = CharacterId | keyof typeof bonusArenas;
export const STAGES: readonly ArenaId[] = [...CHARACTER_ORDER, 'lantern', 'roller', 'detroit'];
export const STAGE_GRID = [...STAGES, 'random'] as const;
export type StageChoice = typeof STAGE_GRID[number];
export type VenueAvailability = Record<'roller' | 'detroit', boolean | null>;

export function venueReady(choice: StageChoice, availability: VenueAvailability) {
  return choice === 'roller' || choice === 'detroit' ? availability[choice] : true;
}

export function isBonusArena(id: ArenaId): id is keyof typeof bonusArenas {
  return id in bonusArenas;
}

export function arenaInfo(id: ArenaId) {
  return isBonusArena(id) ? bonusArenas[id] : CHARACTERS[id];
}

// Keep the original market artwork and its preview together.
export function arenaPreview(id: ArenaId) {
  const folder = id === 'lantern' ? 'lorena' : id === 'lorena' ? 'plaza' : id;
  return `/assets/arenas/${folder}/preview.webp`;
}

export function availableArenas(availability: VenueAvailability) {
  return STAGES.filter(id => venueReady(id, availability));
}

export function pickRandomArena(availability: VenueAvailability, previous?: StageChoice): ArenaId {
  const choices = availableArenas(availability).filter(id => id !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}

export function moveStageCursor(
  current: StageChoice,
  direction: 'left' | 'right' | 'up' | 'down',
  columns: number,
  availability: VenueAvailability,
): StageChoice {
  const vertical = direction === 'up' || direction === 'down';
  const step = direction === 'left' || direction === 'up' ? -1 : 1;
  const index = STAGE_GRID.indexOf(current);
  const count = vertical ? STAGE_GRID.length / columns : columns;
  const row = Math.floor(index / columns);
  const col = index % columns;
  for (let i = 1; i < count; i++) {
    const position = ((vertical ? row : col) + step * i + count) % count;
    const next = STAGE_GRID[vertical ? position * columns + col : row * columns + position];
    if (venueReady(next, availability)) return next;
  }
  return current;
}
