import type { MatchState } from '../types';
import type { MatchCameraState } from './camera';
import { GROUND_Y, STAGE_HEIGHT as H, STAGE_WIDTH as W } from './constants';
import { getScreenShakeOffset, isFinishShake, isLandingShake } from './screenShake';

export interface CameraImpact {
  start: number;
  age: number;
  x: number;
  y: number;
}

// Capture the contact once in world space. The presentation clock keeps
// advancing at 60 Hz while the winning blow slows the simulation down.
export function stepImpactCamera(camera: MatchCameraState, state: MatchState) {
  const { shake } = state;
  if (!shake.framesLeft) {
    camera.impact = undefined;
    return;
  }
  const elapsed = shake.totalFrames - shake.framesLeft;
  const start = shake.tick - elapsed;
  if (camera.impact?.start === start) {
    camera.impact.age++;
    return;
  }
  const landing = isLandingShake(shake.kind);
  const ground = landing && state.groundImpacts.find(fx => fx.age === elapsed);
  const flare = state.hitsparks.find(p => p.kind === 'flare' && p.frame === elapsed);
  const [a, b] = state.fighters;
  camera.impact = {
    start, age: elapsed,
    x: ground ? ground.x : flare?.x ?? (a.x + b.x) / 2,
    y: ground ? GROUND_Y : flare?.y ?? (a.y + b.y) / 2 - 110,
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

// This transform is applied only to the world. The framing camera remains
// stable for spatial audio, the HUD and the following tick's tracking.
export function impactView(camera: MatchCameraState, state: MatchState, reducedMotion = false) {
  const impact = camera.impact;
  const shake = state.shake;
  if (reducedMotion || !impact || !shake.framesLeft || impact.age >= shake.totalFrames) return;
  const { age } = impact;
  const finish = isFinishShake(shake.kind);
  const strong = finish || shake.kind === 'heavy' || shake.kind === 'special' ||
    shake.kind === 'groundSlam' || shake.kind === 'clash';
  const strength = strong ? Math.min(1, shake.intensity / 14) : 0;
  const offset = getScreenShakeOffset(shake, age);
  const px = W / 2 + (impact.x - camera.x) * camera.zoom;
  const py = H / 2 + (impact.y - camera.y) * camera.zoom;
  const floor = H / 2 + (GROUND_Y - camera.y) * camera.zoom;
  const left = W / 2 - camera.x * Math.max(1, camera.zoom);
  const right = left + W * Math.max(1, camera.zoom);

  // A fast push into the hit, a brief hold for the KO and a smooth release.
  const rise = 1 - Math.max(0, 1 - (age + 1) / 5) ** 3;
  const hold = finish ? 9 : 3;
  const t = Math.max(0, (age - hold) / Math.max(1, shake.totalFrames - hold));
  const envelope = rise * (1 - t * t * (3 - 2 * t));
  const [a, b] = state.fighters;
  const height = GROUND_Y - Math.min(a.y, b.y);
  const headroom = clamp(1 - height / 70, 0, 1);
  const spread = Math.abs(a.x - b.x) * camera.zoom;
  const room = clamp((W - 96) / Math.max(1, spread) - 1, 0, 1);
  const push = camera.zoom < 1 ? 0 : Math.min(room, strength * envelope * headroom * (finish ? 0.12 : 0.09));
  const scale = 1 + push;
  // Keep the backdrop inside the stage at the walls. For high shots preserve
  // the tracking camera's overhead clearance and visible landing area.
  const minX = W / 2 + (Math.min(a.x, b.x) - camera.x) * camera.zoom;
  const maxX = minX + spread;
  const x = clamp(offset.x - px * push,
    Math.max(W - right * scale, Math.min(48, minX) - minX * scale),
    Math.min(-left * scale, Math.max(W - 48, maxX) - maxX * scale));
  const top = H / 2 - camera.y * camera.zoom;
  const bottom = top + H * camera.zoom;
  const y = clamp(offset.y - clamp(py, 220, floor) * push,
    Math.min(0, H - bottom * scale), Math.min(Math.max(0, -top * scale), H - 12 - floor * scale));
  return {
    scale, x, y, focusX: px * scale + x, focusY: py * scale + y,
    weight: strength * envelope, finish,
  };
}
