import { CharacterId } from '../../types';
import { CharacterSpriteProfile } from '../artistTypes';
import { damianProfile } from './damianProfile';
import { dylanProfile } from './dylanProfile';
import { lorenaProfile } from './lorenaProfile';
import { soyProfile } from './soyProfile';

export const CHARACTER_PROFILES: Record<CharacterId, CharacterSpriteProfile> = {
  soy: soyProfile,
  damian: damianProfile,
  dylan: dylanProfile,
  lorena: lorenaProfile,
};
