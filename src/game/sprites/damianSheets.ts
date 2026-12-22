import type { AnimationId } from '../types';
import { animationFor, DAMIAN_CLOTHESLINE_CELLS, SPRITE_BAKE_SCALE } from './spriteMetadata';

const sheets: Partial<Record<AnimationId, HTMLImageElement>> = {};
let loading: Promise<void[]> | undefined;

function loadSheet(id: AnimationId, filename: string): Promise<void> {
  const meta = animationFor('damian', id);
  return new Promise(resolve => {
    const image = new Image();
    const timeout = setTimeout(resolve, 1000);
    const done = () => {
      clearTimeout(timeout);
      resolve();
    };
    image.onload = () => {
      if (image.width === meta.frameWidth * SPRITE_BAKE_SCALE * meta.frameCount &&
          image.height === meta.frameHeight * SPRITE_BAKE_SCALE) {
        sheets[id] = image;
      }
      done();
    };
    image.onerror = done;
    image.src = '/assets/animations/damian/' + filename;
  });
}

export async function loadDamianSheets(): Promise<void> {
  if (typeof Image === 'undefined') return;
  loading ??= Promise.all([
    loadSheet('intro', 'intro.png'),
    loadSheet('idle', 'idle.png'),
    loadSheet('walkForward', 'walk-forward.png'),
    loadSheet('neutralJump', 'neutral-jump.png'),
    loadSheet('jumpLand', 'jump-land.png'),
    loadSheet('hitstun', 'stunned.png'),
    loadSheet('closeAbdomenHit', 'gut-hit.png'),
    loadSheet('closeHeadHit', 'face-hit.png'),
    loadSheet('knockdown', 'knockdown.png'),
    loadSheet('knockout', 'ko.png'),
    loadSheet('victory', 'victory.png'),
    loadSheet('victory2', 'victory-2.png'),
    loadSheet('victoryIntro', 'victory-intro.png'),
    loadSheet('victoryAction', 'victory-action.png'),
    loadSheet('victoryHold', 'victory-hold.png'),
    loadSheet('crouchDown', 'crouch.png'),
    loadSheet('blockStand', 'block-stand.png'),
    loadSheet('blockCrouch', 'block-crouch.png'),
    loadSheet('attack1L', 'standing-light-punch.png'),
    loadSheet('forwardAttack1L', 'forward-light-punch.png'),
    loadSheet('attack1M', 'standing-medium-punch.png'),
    loadSheet('attack1H', 'standing-heavy-punch.png'),
    loadSheet('attack2L', 'standing-light-kick.png'),
    loadSheet('attack2M', 'standing-medium-kick.png'),
    loadSheet('attack2H', 'standing-heavy-kick.png'),
    loadSheet('forwardAttack2H', 'forward-heavy-kick.png'),
    loadSheet('crouchAttack1', 'crouching-light-punch.png'),
    loadSheet('crouchAttack1M', 'crouching-medium-punch.png'),
    loadSheet('crouchAttack1H', 'crouching-heavy-punch.png'),
    loadSheet('crouchAttack2L', 'crouching-light-kick.png'),
    loadSheet('crouchAttack2M', 'crouching-medium-kick.png'),
    loadSheet('crouchAttack2', 'crouching-heavy-kick.png'),
    loadSheet('airAttack1', 'jumping-light-punch.png'),
    loadSheet('airAttack1M', 'jumping-medium-punch.png'),
    loadSheet('airAttack1H', 'jumping-heavy-punch.png'),
    loadSheet('forwardAirAttack1H', 'forward-jumping-heavy-punch.png'),
    loadSheet('siberianSplash', 'siberian-splash.png'),
    loadSheet('jumpHeadbutt', 'jump-headbutt.png'),
    loadSheet('kneeDrop', 'knee-drop.png'),
    loadSheet('airAttack2', 'jumping-light-kick.png'),
    loadSheet('airAttack2M', 'jumping-medium-kick.png'),
    loadSheet('airAttack2H', 'jumping-heavy-kick.png'),
    loadSheet('special1', 'bouncer-barge.png'),
    loadSheet('special2', 'dockside-slam.png'),
    loadSheet('special3', 'spinning-piledriver.png'),
    loadSheet('spinningLariat', 'spinning-lariat.png'),
    loadSheet('biteGrab', 'bite-grab.png'),
    loadSheet('suplex', 'suplex.png'),
    loadSheet('faceGrab', 'face-grab.png'),
    loadSheet('chestGrab', 'chest-grab.png'),
    loadSheet('atomicDrop', 'atomic-drop.png'),
    loadSheet('grounder', 'grounder.png'),
    loadSheet('aerialShoulderToss', 'aerial-shoulder-toss.png'),
    loadSheet('doubleRussianSuplex', 'double-russian-suplex.png'),
  ]);
  await loading;
}

export function drawDamianFrame(
  ctx: CanvasRenderingContext2D,
  id: AnimationId,
  frame: number,
  x: number,
  y: number
): boolean {
  const source = id === 'walkBackward' ? 'walkForward'
    : id === 'spinningClothesline' ? 'spinningLariat'
    : id === 'forwardAttack2L' ? 'neutralJump'
    : id === 'defeat' ? 'victory2'
    : id === 'wakeup' ? 'knockdown'
    : id === 'jumpAscent' || id === 'jumpApex' || id === 'jumpDescent' ? 'neutralJump'
    : id === 'crouchIdle' || id === 'crouchUp' ? 'crouchDown' : id;
  const sheet = sheets[source];
  if (!sheet) return false;
  const { frameWidth, frameHeight, frameCount, sheetOffset = 0 } = animationFor('damian', id);
  const reverse = id === 'walkBackward' || id === 'crouchUp';
  const cell = id === 'spinningClothesline' ? DAMIAN_CLOTHESLINE_CELLS[frame]
    : sheetOffset + (reverse ? frameCount - 1 - frame : frame);
  const w = frameWidth * SPRITE_BAKE_SCALE;
  const h = frameHeight * SPRITE_BAKE_SCALE;
  ctx.drawImage(sheet, cell * w, 0, w, h, x, y, frameWidth, frameHeight);
  return true;
}
