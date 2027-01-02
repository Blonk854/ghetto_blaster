import assert from 'node:assert/strict';
import test from 'node:test';
import { drawImpactEdges } from './impactCamera';

test('impact ink batches the perimeter rays and leaves the near wall clear', () => {
  function paint(focusX: number, weight: number) {
    const sides: number[] = [];
    const batches: number[] = [];
    const ctx = {
      save() {}, restore() {}, fillRect() {}, beginPath() {}, lineTo() {},
      createRadialGradient: () => ({ addColorStop() {} }),
      moveTo: (side: number) => sides.push(side),
      fill: () => batches.push(sides.length),
    } as unknown as CanvasRenderingContext2D;
    drawImpactEdges(ctx, { focusX, focusY: 270, weight, finish: true, scale: 1, x: 0, y: 0 });
    return { sides, batches };
  }
  assert.deepEqual(paint(480, 1).batches, [18, 52]);
  assert.deepEqual(paint(72, 0.6).sides, Array(26).fill(960));
  assert.deepEqual(paint(888, 0.6).sides, Array(26).fill(0));
  assert.deepEqual(paint(480, 0).batches, []);
});
