import assert from 'node:assert/strict';
import test from 'node:test';
import type { AnimationId } from '../types';
import { paintedSheetLoader } from './paintedSheet';

test('painting loads wait for slow images and settle on invalid or unavailable sheets', async t => {
  const requests: HTMLImageElement[] = [];
  const original = globalThis.Image;
  t.after(() => {
    if (original) globalThis.Image = original;
    else Reflect.deleteProperty(globalThis, 'Image');
  });
  globalThis.Image = class {
    constructor() { requests.push(this as unknown as HTMLImageElement); }
  } as unknown as typeof Image;
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sheets: Partial<Record<AnimationId, HTMLImageElement>> = {};
  const load = paintedSheetLoader('soy', sheets);
  let settled = false;
  const pending = load('crouch-down.png', ['crouchDown', 'crouchUp']).then(() => { settled = true; });
  t.mock.timers.tick(1600);
  await Promise.resolve();
  assert.equal(settled, false);
  const [image] = requests;
  assert.equal(image.src, '/assets/animations/soy/crouch-down.png');
  image.width = 768;
  image.height = 400;
  image.onload!(new Event('load'));
  await pending;
  assert.equal(sheets.crouchDown, image);
  assert.equal(sheets.crouchUp, image);

  const invalid = load('idle.png', ['idle']);
  requests[1].onload!(new Event('load'));
  const missing = load('jump.png', ['neutralJump']);
  requests[2].onerror!(new Event('error'));
  await Promise.all([invalid, missing]);
  assert.equal(sheets.idle, undefined);
  assert.equal(sheets.neutralJump, undefined);
});
