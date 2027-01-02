import { CHARACTERS } from '../characters';
import { isDamianSpin } from '../damianSpins';
import { AIR_TOSS, ATOMIC_DROP, DOUBLE_SUPLEX, GROUNDER, isAirToss, isAtomicDrop, isDoubleSuplex, isGrounder, isPiledriver, isSuplex, PILEDRIVER, SUPLEX } from '../damianThrows';
import { FighterRuntime, MatchState } from '../types';
import { stepImpactCamera, type CameraImpact } from './impactCamera';
import { GROUND_Y, STAGE_HEIGHT, STAGE_WIDTH } from './constants';

export const CAMERA_MIN_ZOOM = 1.0;
export const CAMERA_MAX_ZOOM = 1.28;
export const CAMERA_WINNER_ZOOM = 1.48;

const CLOSE_DISTANCE = 150;
const FAR_DISTANCE = 560;

export interface MatchCameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
  lastRoundNumber: number;
  impact?: CameraImpact;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

export function isOverheadVictory(f: FighterRuntime): boolean {
  return f.state === 'VICTORY';
}

function isWallFlip(f: FighterRuntime): boolean {
  return f.charId === 'lorena' && f.wallJumpUsed && (f.animId === 'wallJump' || f.animId === 'forwardJump');
}

function fighterTop(f: FighterRuntime, opponent: FighterRuntime): number {
  // Reserve the overhead reach from the start so the camera settles before the raise.
  if (isOverheadVictory(f)) return f.y - 320 - 96;
  // Leave space under the timer for Damian's raised boot before it reaches full height.
  if (f.charId === 'damian' && f.animId === 'forwardAttack2H' && f.stateFrame < 20) return f.y - 286 - 96;
  // Make room for the opponent held overhead from the catch, before the lift.
  if (f.moveHasHit && ((isSuplex(f) && f.stateFrame < SUPLEX.fall) ||
      (isGrounder(f) && f.stateFrame < GROUNDER.slam))) return f.y - 414;
  // Hold one height through the lift and leap so the camera does not bob with his feet.
  if (f.moveHasHit && ((isAtomicDrop(f) && f.stateFrame < ATOMIC_DROP.dive) ||
      (isDoubleSuplex(f) && f.stateFrame < DOUBLE_SUPLEX.impact))) return GROUND_Y - 414;
  // The toss lifts the opponent far above a jump. Start easing up from the catch.
  if (isAirToss(f) && f.moveHasHit && f.stateFrame <= AIR_TOSS.release) return f.y - 261 - 60 - 96;
  // Frame jumping opponents from takeoff, including a neutral jump into a headbutt.
  if (f.charId === 'damian' && ((f.state === 'JUMP' && (f.vx * f.facing > 0 || opponent.y < GROUND_Y)) ||
      f.animId === 'forwardAirAttack1H' || f.animId === 'siberianSplash' ||
      f.animId === 'jumpHeadbutt' || f.animId === 'kneeDrop')) {
    const rise = Math.min(0, f.vy) ** 2 / (2 * CHARACTERS.damian.gravity);
    return f.y - rise - 245 - 112;
  }
  // A second ascent can carry the inverted sneakers above the stage. Start
  // easing up during the cling and keep the floor in view through the flip.
  if (isWallFlip(f)) {
    const { wallJumpVy, gravity } = CHARACTERS.lorena;
    const vy = f.state === 'WALL_JUMP' ? wallJumpVy : Math.min(f.vy, 0);
    // Reserve the full sprite above the pivot and clearance for the HUD as we zoom out.
    return f.y - vy ** 2 / (2 * gravity) - 184 * CHARACTERS.lorena.spriteScale - 106;
  }
  if (f.charId !== 'soy' || f.animId !== 'special3' || !f.currentMove) return Math.max(0, f.y - 245);
  // Start pulling back during the wind-up. The camera eases over several
  // ticks, and the extended fist is about 300 world units above the pivot.
  const { gravity } = CHARACTERS.soy;
  const vy = f.stateFrame < f.currentMove.startup ? f.currentMove.velocityY! : f.vy;
  const remainingRise = Math.min(vy, 0) ** 2 / (2 * gravity);
  return f.y - remainingRise - 300 - 96;
}

function computeCameraTargets(state: MatchState): {
  targetX: number;
  targetY: number;
  targetZoom: number;
  isCinematicFinish: boolean;
} {
  const [f1, f2] = state.fighters;
  // Frame the whole orbit from the catch, including during a match-winning KO.
  // Following the opponent's x each quarter turn would jerk the camera sideways.
  const driver = state.fighters.find(f => isPiledriver(f) && f.moveHasHit && f.stateFrame < PILEDRIVER.release);
  if (driver) {
    return { targetX: STAGE_WIDTH / 2, targetY: STAGE_HEIGHT / 2 - 24, targetZoom: 1, isCinematicFinish: false };
  }
  // The Time Over strip leaves room for both full poses. Keep the defeated
  // fighter in frame instead of panning to the winner at the opposite wall.
  const showTimeout = state.fighters.some(f => f.charId === 'damian' && f.state === 'DEFEAT');

  // Keep raised fists and Lorena's jump below the HUD through the winner close-up.
  if (!showTimeout && (state.phase === 'ROUND_END' || state.phase === 'MATCH_OVER') && state.isMatchWinningFinish) {
    const winner = state.fighters.find(isOverheadVictory);
    if (winner) {
      const targetZoom = state.phase === 'MATCH_OVER' ? 1.24 : 1.18;
      const halfW = (STAGE_WIDTH * 0.5) / targetZoom;
      return {
        targetX: clamp(winner.x + winner.facing * 10, halfW, STAGE_WIDTH - halfW),
        targetY: GROUND_Y - 188,
        targetZoom,
        isCinematicFinish: true,
      };
    }
  }

  // Match-over winner close-up zoom
  if (!showTimeout && state.phase === 'MATCH_OVER' && (state.winnerSlot === 0 || state.winnerSlot === 1)) {
    const winner = state.fighters[state.winnerSlot];
    const targetZoom = CAMERA_WINNER_ZOOM;
    const halfW = (STAGE_WIDTH * 0.5) / targetZoom;
    const halfH = (STAGE_HEIGHT * 0.5) / targetZoom;
    const rawX = winner.x + winner.facing * 10;
    const rawY = winner.y - 102;
    return {
      targetX: clamp(rawX, halfW, STAGE_WIDTH - halfW),
      targetY: clamp(rawY, halfH, STAGE_HEIGHT - halfH),
      targetZoom,
      isCinematicFinish: true,
    };
  }

  // Pre-focus push-in during match-deciding final blow slow-mo / KO landing
  if (
    !showTimeout &&
    state.phase === 'ROUND_END' &&
    state.isMatchWinningFinish &&
    (state.pendingWinnerSlot === 0 || state.pendingWinnerSlot === 1)
  ) {
    const winner = state.fighters[state.pendingWinnerSlot];
    const loser = state.fighters[state.pendingWinnerSlot === 0 ? 1 : 0];
    const inSlowMo = state.slowMoFrames > 0 || state.hitstopFrames > 0;
    const targetZoom = inSlowMo ? 1.36 : 1.43;
    const halfW = (STAGE_WIDTH * 0.5) / targetZoom;
    const halfH = (STAGE_HEIGHT * 0.5) / targetZoom;
    const rawX = inSlowMo
      ? winner.x * 0.62 + loser.x * 0.38
      : winner.x + winner.facing * 8;
    const rawY = inSlowMo
      ? Math.min(winner.y, loser.y) - 96
      : winner.y - 102;
    return {
      targetX: clamp(rawX, halfW, STAGE_WIDTH - halfW),
      targetY: clamp(rawY, halfH, STAGE_HEIGHT - halfH),
      targetZoom,
      isCinematicFinish: true,
    };
  }

  const dx = Math.abs(f1.x - f2.x);

  const distT = clamp01((dx - CLOSE_DISTANCE) / (FAR_DISTANCE - CLOSE_DISTANCE));
  const easedDist = distT * distT * (3 - 2 * distT);
  let horizZoom = CAMERA_MAX_ZOOM - (CAMERA_MAX_ZOOM - CAMERA_MIN_ZOOM) * easedDist;
  if (showTimeout) horizZoom = Math.min(horizZoom, 1.1);

  // Keep round opening wide during the ROUND X title card, then ease in as FIGHT! hits
  if (state.phase === 'INTRO' && state.phaseFrame < 58) {
    horizZoom = Math.min(horizZoom, 1.05);
  }

  // Ensure vertical jump arcs stay framed comfortably below the HUD and above the floor edge
  // Leave space above the spinning arms for the incoming jumper and knockback arc.
  const antiAirSpin = (isDamianSpin(f1.animId) && f2.y < GROUND_Y) ||
    (isDamianSpin(f2.animId) && f1.y < GROUND_Y);
  const topNeeded = Math.min(fighterTop(f1, f2), fighterTop(f2, f1), antiAirSpin ? -32 : Infinity);
  const wallFlip = isWallFlip(f1) || isWallFlip(f2);
  const bottomNeeded = wallFlip ? GROUND_Y + 24 :
    topNeeded < 0 ? GROUND_Y + 56 : Math.min(STAGE_HEIGHT, Math.max(f1.y, f2.y) + 56);
  const verticalSpan = Math.max(240, bottomNeeded - topNeeded);
  const vertZoom = STAGE_HEIGHT / verticalSpan;

  const targetZoom = clamp(Math.min(horizZoom, vertZoom), wallFlip ? 0.86 : CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM);

  const halfW = (STAGE_WIDTH * 0.5) / Math.max(1, targetZoom);
  const halfH = (STAGE_HEIGHT * 0.5) / targetZoom;

  const rawX = (f1.x + f2.x) * 0.5;
  // High launches need extra sky above the stage.
  const rawY = topNeeded < 0 ? topNeeded + halfH : (topNeeded + bottomNeeded) * 0.5;
  const minY = topNeeded < 0 ? GROUND_Y + 12 - halfH : halfH;

  return {
    targetX: clamp(rawX, halfW, STAGE_WIDTH - halfW),
    targetY: clamp(rawY, minY, STAGE_HEIGHT - halfH),
    targetZoom,
    isCinematicFinish: false,
  };
}

export function createMatchCamera(state?: MatchState): MatchCameraState {
  if (!state) {
    return {
      x: STAGE_WIDTH * 0.5,
      y: STAGE_HEIGHT * 0.5,
      zoom: CAMERA_MIN_ZOOM,
      targetX: STAGE_WIDTH * 0.5,
      targetY: STAGE_HEIGHT * 0.5,
      targetZoom: CAMERA_MIN_ZOOM,
      lastRoundNumber: 1,
    };
  }

  const { targetX, targetY, targetZoom } = computeCameraTargets(state);
  return {
    x: targetX,
    y: targetY,
    zoom: targetZoom,
    targetX,
    targetY,
    targetZoom,
    lastRoundNumber: state.roundNumber,
  };
}

export function resetMatchCamera(camera: MatchCameraState, state?: MatchState): void {
  const next = createMatchCamera(state);
  camera.x = next.x;
  camera.y = next.y;
  camera.zoom = next.zoom;
  camera.targetX = next.targetX;
  camera.targetY = next.targetY;
  camera.targetZoom = next.targetZoom;
  camera.lastRoundNumber = next.lastRoundNumber;
  camera.impact = undefined;
}

export function stepMatchCamera(camera: MatchCameraState, state: MatchState): void {
  if (camera.lastRoundNumber !== state.roundNumber) {
    resetMatchCamera(camera, state);
    return;
  }

  stepImpactCamera(camera, state);
  const { targetX, targetY, targetZoom, isCinematicFinish } = computeCameraTargets(state);
  camera.targetX = targetX;
  camera.targetY = targetY;
  camera.targetZoom = targetZoom;

  // Zoom out slightly faster than zooming in; smooth filmic easing during winner zoom-in
  const maxAllowedZoom = Math.max(CAMERA_MAX_ZOOM, targetZoom);
  // Ease back from the extra sky without relaxing the normal stage bounds
  // for other jumps or for an ordinary change in zoom.
  const aboveStage = camera.y < STAGE_HEIGHT * 0.5 / camera.zoom || targetY < STAGE_HEIGHT * 0.5 / targetZoom;
  const zoomRate = isCinematicFinish ? 0.068 : targetZoom < camera.zoom ? 0.11 : 0.075;
  const wall = state.fighters.find(f => f.charId === 'lorena' && f.animId === 'wallJump');
  const panRate = isCinematicFinish ? 0.095 : wall ? 0.18 : 0.12;
  camera.zoom = clamp(
    camera.zoom + (targetZoom - camera.zoom) * zoomRate,
    Math.min(CAMERA_MIN_ZOOM, camera.zoom, targetZoom),
    maxAllowedZoom
  );

  const halfW = (STAGE_WIDTH * 0.5) / Math.max(1, camera.zoom);
  const halfH = (STAGE_HEIGHT * 0.5) / camera.zoom;

  // Follow the visible edge as zoom changes so the planted shoe stays on screen.
  const panX = wall ? (wall.facing === 1 ? halfW : STAGE_WIDTH - halfW) : targetX;
  camera.x = clamp(camera.x + (panX - camera.x) * panRate, halfW, STAGE_WIDTH - halfW);
  const minY = aboveStage ? Math.min(halfH, GROUND_Y + 12 - halfH) : halfH;
  camera.y = clamp(camera.y + (targetY - camera.y) * panRate, minY, STAGE_HEIGHT - halfH);
}

export function applyCameraToContext(
  ctx: CanvasRenderingContext2D,
  camera: MatchCameraState
): void {
  ctx.translate(STAGE_WIDTH * 0.5, STAGE_HEIGHT * 0.5);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
}
