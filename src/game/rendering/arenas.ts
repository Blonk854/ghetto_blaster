import { CharacterId, MatchState } from '../types';
import { getTimerRemaining } from './arenaHelpers';
import { ARENA_RENDERERS } from './arenas/index';

export function drawArenaBackground(
  ctx: CanvasRenderingContext2D,
  stageOwner: CharacterId,
  cameraX: number,
  frameCount: number,
  timerSeconds = 99,
  timerSubFrame = 0,
  match?: MatchState
): void {
  const remaining = getTimerRemaining(timerSeconds, timerSubFrame);
  ARENA_RENDERERS[stageOwner].drawBackground(ctx, cameraX, frameCount, remaining, match);
}

/**
 * Renders non-obscuring foreground stage hazards/debris along the bottom apron
 * (strictly below fighters' ground line or light edge wisps) synced to timer milestones.
 */
export function drawArenaForeground(
  ctx: CanvasRenderingContext2D,
  stageOwner: CharacterId,
  cameraX: number,
  frameCount: number,
  timerSeconds = 99,
  timerSubFrame = 0
): void {
  const remaining = getTimerRemaining(timerSeconds, timerSubFrame);
  ARENA_RENDERERS[stageOwner].drawForeground(ctx, cameraX, frameCount, remaining);
}
