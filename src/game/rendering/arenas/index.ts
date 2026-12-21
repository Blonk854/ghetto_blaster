import type { ArenaId } from '../../venues';
import { ArenaRenderer } from '../arenaHelpers';
import { damianArena } from './damianArena';
import { dylanArena } from './dylanArena';
import { lorenaArena } from './lorenaArena';
import { rollerArena } from './rollerArena';
import { soyArena } from './soyArena';

export const ARENA_RENDERERS: Record<ArenaId, ArenaRenderer> = {
  soy: soyArena,
  damian: damianArena,
  dylan: dylanArena,
  lorena: lorenaArena,
  roller: rollerArena,
};
