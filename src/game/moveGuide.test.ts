import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_ORDER } from './characters';
import { updateChargeAndHistory } from './engine/commandParser';
import { consumeBufferedSpecial } from './engine/inputBuffer';
import { createEmptyInput } from './engine/inputs';
import { createMatchState } from './engine/simulation';
import { bindings, directionKey, kicks, moveGuides, punches } from './moveGuide';

test('the guide orders attack labels from light to heavy for every layout', () => {
  for (const [device, expected] of [
    ['PlayStation', '□ △ R1 × ○ R2'],
    ['Fire TV', 'X Y R1 A B R2'],
    ['Gamepad', 'X Y RB A B RT'],
    ['Keyboard', 'J K L U I O'],
  ] as const) {
    const labels = bindings(device);
    assert.equal([...punches, ...kicks].map(button => labels[button]).join(' '), expected);
  }
});

for (const id of CHARACTER_ORDER) {
  test(`${id} guide specials work facing either way, including alternate commands`, () => {
    const specials = moveGuides[id].filter(group => /^(Special|Charge)/.test(group.title));
    assert.ok(specials.length);
    for (const move of specials.flatMap(group => group.moves)) {
      for (const command of move.input) {
        for (const button of command.buttons) {
          for (const facing of [-1, 1] as const) {
            const f = createMatchState(id, 'soy', 'medium').fighters[0];
            f.facing = facing;
            function step(keys: string, attack: boolean) {
              const input = { ...createEmptyInput(), up: keys.includes('W'), down: keys.includes('S'),
                left: keys.includes('A'), right: keys.includes('D'), [button]: attack };
              updateChargeAndHistory(f, input);
              f.prevInput = input;
            }
            if (command.rapid) {
              for (let i = 0; i < 4; i++) {
                step('', false);
                step('', true);
              }
            }
            command.motion.forEach((dir, index) => {
              const keys = directionKey(dir, 'Keyboard', facing === -1);
              const frames = command.charge && index === 0 ? 30 : 1;
              for (let i = 0; i < frames; i++) step(keys, index === command.motion.length - 1);
            });
            assert.equal(consumeBufferedSpecial(f, false)?.name, move.name,
              `${move.name} with ${button} facing ${facing}`);
          }
        }
      }
    }
  });
}
