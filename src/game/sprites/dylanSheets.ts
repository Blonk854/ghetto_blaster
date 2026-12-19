import type { AnimationId } from '../types';
import { animationFor, SPRITE_BAKE_SCALE } from './spriteMetadata';

const sheets: Partial<Record<AnimationId, HTMLImageElement>> = {};
let loading: Promise<void[]> | undefined;

function loadDylanSheet(filename: string, ids: readonly AnimationId[]): Promise<void> {
  const meta = animationFor('dylan', ids[0]);
  return new Promise((resolve) => {
    const image = new Image();
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    image.onload = () => {
      if (
        image.width === meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount &&
        image.height === meta.frameHeight * SPRITE_BAKE_SCALE
      ) {
        for (const id of ids) sheets[id] = image;
      }
      done();
    };
    image.onerror = done;
    setTimeout(done, 1000);
    image.src = '/assets/animations/dylan/' + filename;
  });
}

export async function loadDylanSheets(): Promise<void> {
  if (typeof Image === 'undefined') return;
  loading ??= Promise.all([
    loadDylanSheet('idle.png', ['idle']),
    loadDylanSheet('walking.png', ['walkForward', 'walkBackward']),
    loadDylanSheet('crouch-down.png', ['crouchDown', 'crouchUp']),
    loadDylanSheet('crouch.png', ['crouchIdle']),
    loadDylanSheet('jump.png', ['neutralJump']),
    loadDylanSheet('forward-jump.png', ['forwardJump']),
    loadDylanSheet('jump-land.png', ['jumpLand']),
    loadDylanSheet('light-punch.png', ['attack1L']),
    loadDylanSheet('medium-punch.png', ['attack1M']),
    loadDylanSheet('heavy-punch.png', ['attack1H']),
    loadDylanSheet('light-kick.png', ['attack2L']),
    loadDylanSheet('medium-kick.png', ['attack2M']),
    loadDylanSheet('heavy-kick.png', ['attack2H']),
    loadDylanSheet('forward-heavy-kick.png', ['forwardAttack2H']),
    loadDylanSheet('crouch-light-punch.png', ['crouchAttack1']),
    loadDylanSheet('crouch-medium-punch.png', ['crouchAttack1M']),
    loadDylanSheet('crouch-heavy-punch.png', ['crouchAttack1H']),
    loadDylanSheet('crouch-light-kick.png', ['crouchAttack2L']),
    loadDylanSheet('crouch-medium-kick.png', ['crouchAttack2M']),
    loadDylanSheet('crouch-heavy-kick.png', ['crouchAttack2']),
    loadDylanSheet('jump-light-punch.png', ['airAttack1']),
    loadDylanSheet('jump-medium-punch.png', ['airAttack1M']),
    loadDylanSheet('jump-heavy-punch.png', ['airAttack1H']),
    loadDylanSheet('forward-jump-light-punch.png', ['forwardAirAttack1']),
    loadDylanSheet('forward-jump-medium-punch.png', ['forwardAirAttack1M']),
    loadDylanSheet('forward-jump-heavy-punch.png', ['forwardAirAttack1H']),
    loadDylanSheet('jump-light-kick.png', ['airAttack2']),
    loadDylanSheet('jump-medium-kick.png', ['airAttack2M']),
    loadDylanSheet('jump-heavy-kick.png', ['airAttack2H']),
    loadDylanSheet('forward-jump-light-kick.png', ['forwardAirAttack2']),
    loadDylanSheet('forward-jump-medium-kick.png', ['forwardAirAttack2M']),
    loadDylanSheet('forward-jump-heavy-kick.png', ['forwardAirAttack2H']),
    loadDylanSheet('block-stand.png', ['blockStand']),
    loadDylanSheet('block-crouch.png', ['blockCrouch']),
  ]);
  await loading;
}

export function drawDylanFrame(
  ctx: CanvasRenderingContext2D,
  id: AnimationId,
  frame: number,
  x: number,
  y: number
): boolean {
  const sheet = sheets[id];
  if (!sheet) return false;
  const { frameWidth, frameHeight, frameCount } = animationFor('dylan', id);
  const atlasFrame = id === 'walkBackward' || id === 'crouchUp' ? frameCount - 1 - frame : frame;
  const w = frameWidth * SPRITE_BAKE_SCALE;
  const h = frameHeight * SPRITE_BAKE_SCALE;
  ctx.drawImage(sheet, atlasFrame * w, 0, w, h, x, y, frameWidth, frameHeight);
  return true;
}
