import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { CHARACTER_ORDER } from './characters';
import { arenaInfo, arenaPreview, isBonusArena, resolveArena, venueChoices } from './venues';

test('Lorena has Plaza del Ritmo on either side of a matchup', () => {
  assert.equal(resolveArena('home', 'damian', 'lorena'), 'lorena');
  assert.equal(resolveArena('player', 'lorena', 'soy'), 'lorena');
  assert.equal(arenaInfo('lorena').arenaName, 'Plaza del Ritmo');
  assert.equal(isBonusArena('lorena'), false);
  assert.equal(arenaInfo('lantern').arenaName, 'Lantern Courtyard Market');
  assert.equal(isBonusArena('lantern'), true);
  assert.notEqual(arenaPreview('lorena'), arenaPreview('lantern'));
});

test('every matchup offers both bonus arenas and one preview per distinct home arena', () => {
  for (const player of CHARACTER_ORDER) {
    for (const cpu of CHARACTER_ORDER) {
      const ids = venueChoices(player, cpu).map(choice => resolveArena(choice, player, cpu));
      assert.deepEqual(new Set(ids), new Set([player, cpu, 'roller', 'lantern']));
      assert.equal(new Set(ids.map(arenaPreview)).size, ids.length);
      for (const id of ids) {
        assert.ok(existsSync(new URL('../../public' + arenaPreview(id), import.meta.url)));
      }
    }
  }
});
