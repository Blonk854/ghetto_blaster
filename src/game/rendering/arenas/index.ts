import type { ArenaId } from '../../venues';
import { ArenaRenderer } from '../arenaHelpers';
import { damianArena } from './damianArena';
import { detroitArena } from './detroitArena';
import { dylanArena } from './dylanArena';
import { lorenaArena as lanternMarket } from './lorenaArena';
import { plazaArena } from './plazaArena';
import { rollerArena } from './rollerArena';
import { soyArena } from './soyArena';

export const ARENA_RENDERERS: Record<ArenaId, ArenaRenderer> = {
  soy: soyArena,
  damian: damianArena,
  dylan: dylanArena,
  lorena: plazaArena,
  lantern: lanternMarket,
  roller: rollerArena,
  detroit: detroitArena,
};
