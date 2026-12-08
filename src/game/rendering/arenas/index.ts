import { CharacterId } from '../../types';
import { ArenaRenderer } from '../arenaHelpers';
import { damianArena } from './damianArena';
import { dylanArena } from './dylanArena';
import { lorenaArena } from './lorenaArena';
import { soyArena } from './soyArena';

export const ARENA_RENDERERS: Record<CharacterId, ArenaRenderer> = {
  soy: soyArena,
  damian: damianArena,
  dylan: dylanArena,
  lorena: lorenaArena,
};
