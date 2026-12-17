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
    loadLorenaSheet('idle-v2.png', ['idle']),
    loadLorenaSheet('turnaround-v2.png', ['turnaround']),
    loadLorenaSheet('walk-forward.png', ['walkForward']),
    loadLorenaSheet('walk-backward-v2.png', ['walkBackward']),
    loadLorenaSheet('crouch-down-v3.png', ['crouchDown', 'crouchUp']),
    loadLorenaSheet('crouch-v3.png', ['crouchIdle']),
    loadLorenaSheet('jump-v3.png', ['neutralJump']),
    loadLorenaSheet('forward-jump-v3.png', ['forwardJump']),
    loadLorenaSheet('backward-jump-v2.png', ['backwardJump']),
    loadLorenaSheet('backward-jump-land-v2.png', ['backwardJumpLand']),
    loadLorenaSheet('jump-land-v2.png', ['jumpLand']),
    loadLorenaSheet('wall-jump-v3.png', ['wallJump']),
    loadLorenaSheet('light-punch-v2.png', ['attack1L']),
    loadLorenaSheet('forward-light-punch-v3.png', ['forwardAttack1L']),
    loadLorenaSheet('medium-punch-v3.png', ['attack1M']),
    loadLorenaSheet('heavy-punch-v3.png', ['attack1H']),
    loadLorenaSheet('forward-heavy-punch-v3.png', ['forwardAttack1H']),
    loadLorenaSheet('light-kick-v3.png', ['attack2L']),
    loadLorenaSheet('medium-kick-v3.png', ['attack2M']),
    loadLorenaSheet('forward-medium-kick-v4.png', ['forwardAttack2M']),
    loadLorenaSheet('heavy-kick-v4.png', ['attack2H']),
    loadLorenaSheet('forward-heavy-kick-v3.png', ['forwardAttack2H']),
    loadLorenaSheet('crouch-punch-v3.png', ['crouchAttack1']),
    loadLorenaSheet('crouch-light-kick-v4.png', ['crouchAttack2L']),
    loadLorenaSheet('crouch-medium-kick-v3.png', ['crouchAttack2M']),
    loadLorenaSheet('crouch-heavy-kick-v3.png', ['crouchAttack2']),
    loadLorenaSheet('jump-punch-v3.png', ['airAttack1']),
    loadLorenaSheet('forward-jump-punch-v3.png', ['forwardAirAttack1']),
    loadLorenaSheet('jump-kick-v2.png', ['airAttack2']),
    loadLorenaSheet('jump-heavy-kick-v3.png', ['airAttack2H']),
    loadLorenaSheet('forward-jump-kick-v3.png', ['forwardAirAttack2']),
    loadLorenaSheet('forward-jump-heavy-kick-v3.png', ['forwardAirAttack2H']),
    loadLorenaSheet('stomp-kick-v3.png', ['stompKick']),
    loadLorenaSheet('kikouken-v3.png', ['special1']),
    loadLorenaSheet('hyaku-retsu-kyaku-v3.png', ['special2']),
    loadLorenaSheet('spinning-bird-kick-v3.png', ['special3']),
    loadLorenaSheet('body-toss.png', ['shoulderThrow']),
    loadLorenaSheet('air-body-toss.png', ['airBodyToss']),
    loadLorenaSheet('block-stand-v2.png', ['blockStand']),
    loadLorenaSheet('block-crouch-v2.png', ['blockCrouch']),
    loadLorenaSheet('hit-head.png', ['closeHeadHit']),
    loadLorenaSheet('hit-body.png', ['closeAbdomenHit', 'hitstun']),
    loadLorenaSheet('hit-crouch.png', ['crouchingHit']),
    loadLorenaSheet('knockdown-v3.png', ['knockdown']),
    loadLorenaSheet('wakeup-v3.png', ['wakeup']),
    loadLorenaSheet('intro-v2.png', ['intro']),
    loadLorenaSheet('victory-v4.png', ['victory', 'victoryIntro', 'victoryAction']),
    loadLorenaSheet('victory-hold-v2.png', ['victoryHold']),
    loadLorenaSheet('time-over-v2.png', ['defeat']),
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
  const { frameWidth, frameHeight, frameCount, sheetOffset = 0 } = animationFor('lorena', id);
  const atlasFrame = sheetOffset + (id === 'crouchUp' ? frameCount - 1 - frame : frame);
  const w = frameWidth * SPRITE_BAKE_SCALE;
  const h = frameHeight * SPRITE_BAKE_SCALE;
  ctx.drawImage(sheet, atlasFrame * w, 0, w, h, x, y, frameWidth, frameHeight);
  return true;
}
