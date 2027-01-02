import type { MoveButton, MoveId } from './types';

// Both the sound bank and hit effects use the pressed button, even when
// a crouching or jumping attack has a different animation.
const buttons = {
  a1L: { button: 'a1L', kind: 'punch', strength: 'light' },
  a1M: { button: 'a1M', kind: 'punch', strength: 'medium' },
  a1H: { button: 'a1H', kind: 'punch', strength: 'heavy' },
  a2L: { button: 'a2L', kind: 'kick', strength: 'light' },
  a2M: { button: 'a2M', kind: 'kick', strength: 'medium' },
  a2H: { button: 'a2H', kind: 'kick', strength: 'heavy' },
} as const;

export const normalStrike: Partial<Record<MoveId, typeof buttons[MoveButton]>> = {
  ...buttons,
  crouchA1: buttons.a1L,
  crouchA2: buttons.a2H,
  airA1: buttons.a1M,
  airA2: buttons.a2M,
};
