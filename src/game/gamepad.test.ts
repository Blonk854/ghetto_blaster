import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyInput, getPressedButtons, toRelativeNumpad } from './engine/inputs';
import { GamepadReader, padLabels, readPad, type PadDevice } from './gamepad';

function device(pressed: number[] = [], overrides: Partial<PadDevice> = {}): PadDevice {
  return {
    id: 'Wireless Controller (Vendor: 054c Product: 09cc)',
    index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({
      pressed: pressed.includes(i), touched: false, value: Number(pressed.includes(i)),
    })),
    ...overrides,
  };
}

test('standard layouts expose all six strikes and the correct button prompts', () => {
  for (const [id, pause] of [
    ['Wireless Controller (Vendor: 054c Product: 05c4)', 'Options'],
    ['DualSense Wireless Controller', 'Options'],
    ['Amazon Fire Game Controller', 'Menu'],
    ['USB Gamepad', 'Start'],
  ]) {
    const strikes = [2, 3, 5, 0, 1, 7].map(index => {
      const { status, input } = readPad(device([index], { id }));
      assert.equal(padLabels(status)?.pause, pause);
      return getPressedButtons(input, createEmptyInput());
    });
    assert.deepEqual(strikes, [['a1L'], ['a1M'], ['a1H'], ['a2L'], ['a2M'], ['a2H']]);
  }
});

test('D-pad and stick produce quarter circles and ignore drift', () => {
  const dirs = [
    device([], { axes: [0.12, -0.24] }), device([13]), device([13, 15]), device([15]),
    device([], { axes: [0, 1] }), device([], { axes: [-0.7, 0.7] }), device([], { axes: [-1, 0] }),
  ];
  assert.deepEqual(dirs.map(p => toRelativeNumpad(readPad(p).input, 1)), [5, 2, 3, 6, 2, 1, 4]);
});

test('raw Sony button order, hat diagonals and trigger axes', () => {
  const raw = (hat: number, buttons: number[]) => readPad(device(buttons, {
    mapping: '', axes: [0, 0, 0, -1, 0.7, 0, 0, 0, 0, hat],
  }));
  assert.equal(raw(3.28, [1]).actions.confirm, true);
  assert.equal(raw(3.28, [2]).actions.back, true);
  assert.equal(raw(3.28, [0]).input.a1L, true);
  assert.equal(raw(3.28, [0]).input.a2H, true);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(n =>
    toRelativeNumpad(raw(n * 2 / 7 - 1, []).input, 1)), [8, 9, 6, 3, 2, 1, 4, 7, 5]);
});

test('raw Fire controller exposes hat axes and Menu, separate from standard Fire TV', () => {
  const { input, actions } = readPad(device([3, 4, 7, 11], {
    mapping: '', id: '1949-0402-Amazon Fire Game Controller', axes: [0, 0, 0, 0, -1, -1, -1, 1],
  }));
  assert.equal(toRelativeNumpad(input, 1), 1);
  assert.deepEqual(getPressedButtons(input, createEmptyInput()), ['a1L', 'a1M', 'a1H']);
  assert.ok(actions.start);
});

test('menu edges survive transitions and a held confirm cannot kick after resume', () => {
  const reader = new GamepadReader();
  assert.equal(reader.poll([device([0])]), 'confirm');
  reader.blockHeld();
  assert.equal(reader.poll([device([0])]), undefined);
  assert.equal(reader.input.a2L, false);
  assert.equal(reader.poll([device([0, 15])]), 'right');
  assert.equal(reader.input.right, true);
  reader.poll([device()]);
  assert.equal(reader.poll([device([0])]), 'confirm');
  assert.equal(reader.input.a2L, true);
  assert.equal(reader.poll([device([9])]), 'start');
  assert.equal(reader.poll([device([9])]), undefined);
});

test('last active controller owns P1 and disconnect clears its inputs once', () => {
  const reader = new GamepadReader();
  const first = device([14]);
  const second = device([15], { id: 'Amazon Fire Game Controller', index: 2 });
  reader.poll([first]);
  reader.poll([first, null, second]);
  assert.equal(reader.status, 'Fire TV');
  assert.equal(reader.input.left, false);
  assert.equal(reader.input.right, true);
  assert.equal(reader.poll([null, null, second]), undefined);
  assert.equal(reader.poll([null, null, { ...second, connected: false }]), 'disconnect');
  assert.deepEqual(reader.input, createEmptyInput());
  assert.equal(reader.poll([]), undefined);
  assert.equal(reader.status, null);
  reader.poll(null);
  assert.equal(reader.status, 'unavailable');
  assert.equal(reader.poll([null, null, second]), 'right');
});

test('local mode assigns by join order and records simultaneous inputs from identical pads', () => {
  const reader = new GamepadReader();
  const poll = (a: number[], b: number[]) => reader.poll([
    device(a), null, null, device(b, { index: 3 }),
  ]);
  poll([], [0]);
  reader.beginLocal(reader.activeIndex);
  poll([0], [0]);
  assert.ok(reader.bothConnected);
  assert.deepEqual(reader.events, []);
  poll([], []);
  poll([14, 1, 7], [15, 2, 5]);
  assert.deepEqual(reader.playerInput(0), { ...createEmptyInput(), right: true, a1L: true, a1H: true });
  assert.deepEqual(reader.playerInput(1), { ...createEmptyInput(), left: true, a2M: true, a2H: true });
  poll([0], [0]);
  assert.deepEqual(reader.events, [{ slot: 1, action: 'confirm' }, { slot: 0, action: 'confirm' }]);
  reader.blockHeld();
  poll([0], [0]);
  assert.deepEqual(reader.playerInput(0), createEmptyInput());
  assert.deepEqual(reader.playerInput(1), createEmptyInput());
  poll([0], []);
  poll([0], [0]);
  assert.ok(reader.playerInput(0).a2L);
  assert.ok(!reader.playerInput(1).a2L);
});

test('local joins consume confirm, ignore spare pads, and keep P2 in place while replacing P1', () => {
  const reader = new GamepadReader();
  const p2 = device([3], { index: 1, id: 'Amazon Fire Game Controller' });
  const extra = device([0], { index: 2, id: 'USB Gamepad' });
  reader.beginLocal();
  reader.poll([device([0]), device([], { index: 1 })]);
  assert.ok(!reader.bothConnected);
  reader.poll([device(), device([9], { index: 1 })]);
  assert.ok(reader.bothConnected);
  assert.deepEqual(reader.events, []);
  reader.poll([device(), p2, extra]);
  assert.deepEqual(reader.events, [{ slot: 1, action: 'guide' }]);
  reader.poll([null, p2, extra]);
  assert.deepEqual(reader.events, [{ slot: 0, action: 'disconnect' }]);
  assert.equal(reader.playerStatus(0), null);
  assert.equal(reader.playerStatus(1), 'Fire TV');
  assert.ok(reader.playerInput(1).a1M);
  assert.deepEqual(reader.playerInput(0), createEmptyInput());
  reader.poll([null, p2]);
  reader.poll([null, p2, extra]);
  assert.deepEqual(reader.events, []);
  assert.equal(reader.playerStatus(0), 'Gamepad');
  assert.equal(reader.playerStatus(1), 'Fire TV');
  reader.endLocal();
  reader.poll([device([15]), p2]);
  assert.equal(reader.playerStatus(1), null);
  assert.ok(reader.input.right);
});
