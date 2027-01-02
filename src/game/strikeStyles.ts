import type { CharacterId } from './types';

// Normal hits take their palette and motion from the attacker. Defensive
// contacts have their own shared colours, independent of fighter selection.
// The flash has partial alpha so the defender's pose stays readable.
interface StrikeStyle {
  rim: string;
  primary: string;
  secondary: string;
  core: string;
  flash: string;
  spread: number;
  speed: number;
  shardGravity: number;
}

export const STRIKE_STYLES: Record<CharacterId, StrikeStyle> = {
  soy: {
    rim: '#152694', primary: '#1871FF', secondary: '#55F7FF', core: '#F6FFFF', flash: '#BAE8FFBF',
    spread: 1.18, speed: 1.12, shardGravity: 0.12,
  },
  damian: {
    rim: '#731527', primary: '#FF4421', secondary: '#FFB522', core: '#FFF5CA', flash: '#FFAC90BF',
    spread: 1.55, speed: 0.9, shardGravity: 0.65,
  },
  dylan: {
    rim: '#145735', primary: '#70F518', secondary: '#FFF529', core: '#FFFFE0', flash: '#E3FF92BF',
    spread: 0.94, speed: 1.22, shardGravity: 0.06,
  },
  lorena: {
    rim: '#63168C', primary: '#AE43FF', secondary: '#FF67C3', core: '#FFF5FF', flash: '#FFBDE8BF',
    spread: 1.52, speed: 0.98, shardGravity: -0.08,
  },
};
