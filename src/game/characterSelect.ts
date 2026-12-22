import { CHARACTER_ORDER } from './characters';
import { frameAtTick } from './engine/combatHelpers';
import { animationFor, frameTicks } from './sprites/spriteMetadata';
import type { CharacterId } from './types';

export function nextFighter(current: CharacterId, direction: 1 | -1): CharacterId {
  const count = CHARACTER_ORDER.length;
  return CHARACTER_ORDER[(CHARACTER_ORDER.indexOf(current) + direction + count) % count];
}

export function randomFighter(current: CharacterId): CharacterId {
  const choices = CHARACTER_ORDER.filter(id => id !== current);
  return choices[Math.floor(Math.random() * choices.length)];
}

export function previewFrame(id: CharacterId, animation: 'idle' | 'intro', tick: number) {
  const meta = animationFor(id, animation);
  if (!meta.loop) return frameAtTick(meta, tick);
  let duration = 0;
  for (let i = 0; i < meta.frameCount; i++) duration += frameTicks(meta, i);
  return frameAtTick(meta, tick % duration);
}
