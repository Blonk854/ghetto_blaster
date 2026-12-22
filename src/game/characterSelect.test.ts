import assert from 'node:assert/strict';
import test from 'node:test';
import { nextFighter, previewFrame, randomFighter } from './characterSelect';
import { CHARACTER_ORDER } from './characters';
import { animationFor, frameTicks } from './sprites/spriteMetadata';

test('fighter navigation wraps both ways and random changes the active fighter', () => {
  assert.equal(nextFighter('soy', -1), 'lorena');
  assert.equal(nextFighter('lorena', 1), 'soy');
  for (const id of CHARACTER_ORDER) {
    assert.equal(nextFighter(nextFighter(id, 1), -1), id);
    const pick = randomFighter(id);
    assert.notEqual(pick, id);
    assert.ok(CHARACTER_ORDER.includes(pick));
  }
});

test('fighter previews loop each idle with its individual frame holds and finish each intro', () => {
  for (const id of CHARACTER_ORDER) {
    for (const animation of ['idle', 'intro'] as const) {
      const meta = animationFor(id, animation);
      let tick = 0;
      for (let i = 0; i < meta.frameCount; i++) {
        assert.equal(previewFrame(id, animation, tick), i);
        tick += frameTicks(meta, i);
        assert.equal(previewFrame(id, animation, tick - 1), i);
      }
      assert.equal(previewFrame(id, animation, tick), animation === 'idle' ? 0 : meta.frameCount - 1);
    }
  }
});
