import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { CHARACTER_ORDER } from './characters';
import { chooseExchange, versusPortrait } from './versus';

test('every fighter has dedicated Versus art and the shared emblem is present', () => {
  const portraits = CHARACTER_ORDER.map(versusPortrait);
  assert.equal(new Set(portraits).size, CHARACTER_ORDER.length);
  for (const path of [...portraits, '/assets/versus/vs.webp']) {
    assert.ok(existsSync(new URL('../../public' + path, import.meta.url)), path);
  }
});

test('each ordered matchup, including mirrors, has three distinct exchanges', t => {
  let roll = 0;
  t.mock.method(Math, 'random', () => roll);
  const seen = new Set<string>();
  for (const player of CHARACTER_ORDER) {
    for (const cpu of CHARACTER_ORDER) {
      for (roll of [0, 0.5, 0.999]) {
        const [challenge, reply] = chooseExchange(player, cpu);
        assert.ok(challenge.trim() && reply.trim());
        const pair = JSON.stringify([challenge, reply]);
        assert.ok(!seen.has(pair), `Duplicate exchange for ${player} vs ${cpu}: ${pair}`);
        seen.add(pair);
      }
    }
  }
});
