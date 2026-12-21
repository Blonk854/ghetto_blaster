import type { MatchState } from '../types';
import type { ArenaId } from '../venues';
import { getTimerRemaining } from './arenaHelpers';
import { ARENA_RENDERERS } from './arenas/index';

export function drawArenaBackground(
  ctx: CanvasRenderingContext2D,
  arena: ArenaId,
  cameraX: number,
  frameCount: number,
  timerSeconds = 99,
  timerSubFrame = 0,
  match?: MatchState,
  zoom = 1
): void {
  const remaining = getTimerRemaining(timerSeconds, timerSubFrame);
  ARENA_RENDERERS[arena].drawBackground(ctx, cameraX, frameCount, remaining, match, zoom);
}

/**
 * Renders non-obscuring foreground stage hazards/debris along the bottom apron
 * (strictly below fighters' ground line or light edge wisps) synced to timer milestones.
 */
export function drawArenaForeground(
  ctx: CanvasRenderingContext2D,
  arena: ArenaId,
  cameraX: number,
  frameCount: number,
  timerSeconds = 99,
  timerSubFrame = 0
): void {
  const remaining = getTimerRemaining(timerSeconds, timerSubFrame);
  ARENA_RENDERERS[arena].drawForeground(ctx, cameraX, frameCount, remaining);
}
