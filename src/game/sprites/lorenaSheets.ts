import type { AnimationId } from '../types';
import { animationFor, SPRITE_BAKE_SCALE } from './spriteMetadata';

const sheets: Partial<Record<AnimationId, HTMLImageElement>> = {};
let loading: Promise<void[]> | undefined;

function loadLorenaSheet(filename: string, ids: readonly AnimationId[]): Promise<void> {
  const meta = animationFor('lorena', ids[0]);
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
    image.src = '/assets/animations/lorena/' + filename;
  });
}

export async function loadLorenaSheets(): Promise<void> {
  if (typeof Image === 'undefined') return;
  loading ??= Promise.all([
    loadLorenaSheet('idle.png', ['idle']),
    loadLorenaSheet('walking-v2.png', ['walkForward', 'walkBackward']),
    loadLorenaSheet('crouch-down-v2.png', ['crouchDown', 'crouchUp']),
    loadLorenaSheet('crouch-v2.png', ['crouchIdle']),
    loadLorenaSheet('jump.png', ['neutralJump']),
    loadLorenaSheet('forward-jump.png', ['forwardJump', 'backwardJump']),
    loadLorenaSheet('jump-land.png', ['jumpLand']),
    loadLorenaSheet('wall-jump.png', ['wallJump']),
    loadLorenaSheet('light-punch.png', ['attack1L']),
    loadLorenaSheet('forward-light-punch.png', ['forwardAttack1L']),
    loadLorenaSheet('medium-punch.png', ['attack1M']),
    loadLorenaSheet('heavy-punch.png', ['attack1H']),
    loadLorenaSheet('forward-heavy-punch.png', ['forwardAttack1H']),
    loadLorenaSheet('light-kick.png', ['attack2L']),
    loadLorenaSheet('medium-kick.png', ['attack2M']),
    loadLorenaSheet('forward-medium-kick.png', ['forwardAttack2M']),
    loadLorenaSheet('heavy-kick.png', ['attack2H']),
    loadLorenaSheet('forward-heavy-kick.png', ['forwardAttack2H']),
    loadLorenaSheet('crouch-punch.png', ['crouchAttack1']),
    loadLorenaSheet('crouch-light-kick-v2.png', ['crouchAttack2L']),
    loadLorenaSheet('crouch-medium-kick.png', ['crouchAttack2M']),
    loadLorenaSheet('crouch-heavy-kick-v2.png', ['crouchAttack2']),
    loadLorenaSheet('jump-punch.png', ['airAttack1']),
    loadLorenaSheet('forward-jump-punch.png', ['forwardAirAttack1']),
    loadLorenaSheet('jump-kick.png', ['airAttack2']),
    loadLorenaSheet('jump-heavy-kick.png', ['airAttack2H']),
    loadLorenaSheet('forward-jump-kick.png', ['forwardAirAttack2']),
    loadLorenaSheet('forward-jump-heavy-kick.png', ['forwardAirAttack2H']),
    loadLorenaSheet('stomp-kick.png', ['stompKick']),
    loadLorenaSheet('kikouken.png', ['special1']),
    loadLorenaSheet('hyaku-retsu-kyaku.png', ['special2']),
    loadLorenaSheet('spinning-bird-kick.png', ['special3']),
    loadLorenaSheet('body-toss.png', ['shoulderThrow']),
    loadLorenaSheet('air-body-toss.png', ['airBodyToss']),
    loadLorenaSheet('block-stand.png', ['blockStand']),
    loadLorenaSheet('block-crouch.png', ['blockCrouch']),
    loadLorenaSheet('hitstun.png', ['hitstun']),
    loadLorenaSheet('knockdown.png', ['knockdown']),
    loadLorenaSheet('wakeup.png', ['wakeup']),
    loadLorenaSheet('intro.png', ['intro']),
    loadLorenaSheet('victory.png', ['victory']),
    loadLorenaSheet('victory-intro.png', ['victoryIntro']),
    loadLorenaSheet('victory-action.png', ['victoryAction']),
    loadLorenaSheet('victory-hold.png', ['victoryHold']),
    loadLorenaSheet('defeat.png', ['defeat']),
  ]);
  await loading;
}

export function drawLorenaFrame(
  ctx: CanvasRenderingContext2D,
  id: AnimationId,
  frame: number,
  x: number,
  y: number
): boolean {
  const sheet = sheets[id];
  if (!sheet) return false;
  const { frameWidth, frameHeight, frameCount } = animationFor('lorena', id);
  const atlasFrame =
    id === 'walkBackward' || id === 'crouchUp' || id === 'backwardJump'
      ? frameCount - 1 - frame
      : frame;
  const w = frameWidth * SPRITE_BAKE_SCALE;
  const h = frameHeight * SPRITE_BAKE_SCALE;
  ctx.drawImage(sheet, atlasFrame * w, 0, w, h, x, y, frameWidth, frameHeight);
  return true;
}
