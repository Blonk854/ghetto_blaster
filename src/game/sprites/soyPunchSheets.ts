import type { AnimationId } from '../types';
import { animationFor, SOY_JUMPING_PUNCH_IDS, SPRITE_BAKE_SCALE } from './spriteMetadata';

const sheets: Partial<Record<AnimationId, HTMLImageElement>> = {};
let loading: Promise<void[]> | undefined;

function loadPunchSheet(filename: string, ids: readonly AnimationId[]): Promise<void> {
  const meta = animationFor('soy', ids[0]);
  return new Promise(resolve => {
    const image = new Image();
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    image.onload = () => {
      if (image.width === meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount &&
          image.height === meta.frameHeight * SPRITE_BAKE_SCALE) {
        for (const id of ids) sheets[id] = image;
      }
      done();
    };
    image.onerror = done;
    setTimeout(done, 1000);
    image.src = '/assets/animations/soy/' + filename;
  });
}

export async function loadSoyPunchSheets(): Promise<void> {
  if (typeof Image === 'undefined') return;
  loading ??= Promise.all([
    loadPunchSheet('idle.png', ['idle']),
    loadPunchSheet('intro.png', ['intro']),
    loadPunchSheet('time-over-turnaround.png', ['defeat', 'turnaround']),
    loadPunchSheet('walk-forward.png', ['walkForward']),
    loadPunchSheet('walk-backward.png', ['walkBackward']),
    loadPunchSheet('crouch-down.png', ['crouchDown', 'crouchUp']),
    loadPunchSheet('crouch.png', ['crouchIdle']),
    loadPunchSheet('block-stand.png', ['blockStand']),
    loadPunchSheet('block-crouch.png', ['blockCrouch']),
    loadPunchSheet('stunned.png', ['hitstun']),
    loadPunchSheet('knockdown.png', ['knockdown']),
    loadPunchSheet('wakeup.png', ['wakeup']),
    loadPunchSheet('victory.png', ['victory', 'victoryIntro', 'victoryAction', 'victoryHold']),
    loadPunchSheet('close-abdomen-hit.png', ['closeAbdomenHit']),
    loadPunchSheet('close-head-hit.png', ['closeHeadHit']),
    loadPunchSheet('crouching-hit.png', ['crouchingHit']),
    loadPunchSheet('jump.png', ['neutralJump']),
    loadPunchSheet('air-recovery.png', ['jumpDescent', 'jumpApex', 'jumpAscent']),
    loadPunchSheet('jump-land.png', ['jumpLand']),
    loadPunchSheet('hadouken.png', ['special1']),
    loadPunchSheet('hurricane-kick.png', ['special2']),
    loadPunchSheet('shoryuken.png', ['special3']),
    loadPunchSheet('shoulder-throw.png', ['shoulderThrow']),
    loadPunchSheet('hip-throw.png', ['hipThrow']),
    loadPunchSheet('forward-jump.png', ['forwardJump']),
    loadPunchSheet('jumping-punch.png', SOY_JUMPING_PUNCH_IDS),
    loadPunchSheet('diagonal-light-kick.png', ['ryu_jump_a2L']),
    loadPunchSheet('diagonal-medium-heavy-kick.png', ['ryu_jump_a2M', 'ryu_jump_a2H']),
    loadPunchSheet('neutral-jumping-kick.png', ['ryu_neutral_a2L', 'ryu_neutral_a2M', 'ryu_neutral_a2H']),
    loadPunchSheet('standing-light-punch.png', ['attack1L']),
    loadPunchSheet('close-light-punch.png', ['ryu_close_a1L']),
    loadPunchSheet('close-medium-punch.png', ['ryu_close_a1M']),
    loadPunchSheet('close-light-kick.png', ['ryu_close_a2L']),
    loadPunchSheet('close-medium-kick.png', ['ryu_close_a2M']),
    loadPunchSheet('close-heavy-kick.png', ['ryu_close_a2H']),
    loadPunchSheet('standing-light-medium-kick.png', ['attack2L', 'attack2M']),
    loadPunchSheet('standing-heavy-kick.png', ['attack2H']),
    loadPunchSheet('standing-medium-heavy-punch.png', ['attack1M', 'attack1H']),
    loadPunchSheet('crouching-light-medium-punch.png', ['ryu_crouch_a1L', 'ryu_crouch_a1M']),
    loadPunchSheet('crouching-heavy-punch.png', ['ryu_crouch_a1H']),
    loadPunchSheet('crouching-light-kick.png', ['ryu_crouch_a2L']),
    loadPunchSheet('crouching-medium-kick.png', ['ryu_crouch_a2M']),
    loadPunchSheet('crouching-heavy-kick.png', ['ryu_crouch_a2H']),
    loadPunchSheet('close-heavy-punch.png', ['ryu_close_a1H']),
  ]);
  await loading;
}

export function drawSoyPunchFrame(
  ctx: CanvasRenderingContext2D, id: AnimationId, frame: number, x: number, y: number
): boolean {
  const sheet = sheets[id];
  if (!sheet) return false;
  const { frameWidth, frameHeight, frameCount, sheetOffset = 0 } = animationFor('soy', id);
  const atlasFrame = sheetOffset + (id === 'crouchUp' ? frameCount - 1 - frame : frame);
  const w = frameWidth * SPRITE_BAKE_SCALE;
  const h = frameHeight * SPRITE_BAKE_SCALE;
  ctx.drawImage(sheet, atlasFrame * w, 0, w, h, x, y, frameWidth, frameHeight);
  return true;
}
