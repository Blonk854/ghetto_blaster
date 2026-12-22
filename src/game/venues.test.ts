import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import {
  arenaInfo, arenaPreview, availableArenas, isBonusArena, moveStageCursor,
  pickRandomArena, STAGE_GRID, STAGES, venueReady,
} from './venues';

const ready = { roller: true, detroit: true };

test('all seven stages have independent choices, names and previews', () => {
  assert.deepEqual(STAGE_GRID, ['soy', 'damian', 'dylan', 'lorena', 'lantern', 'roller', 'detroit', 'random']);
  assert.deepEqual(availableArenas(ready), STAGES);
  assert.equal(new Set(STAGES.map(arenaPreview)).size, 7);
  assert.equal(new Set(STAGES.map(id => arenaInfo(id).arenaName)).size, 7);
  for (const id of STAGES) {
    assert.ok(existsSync(new URL('../../public' + arenaPreview(id), import.meta.url)));
  }
  assert.equal(arenaInfo('lorena').arenaName, 'Plaza del Ritmo');
  assert.equal(isBonusArena('lorena'), false);
  assert.equal(arenaInfo('lantern').arenaName, 'Lantern Courtyard Market');
  assert.equal(isBonusArena('lantern'), true);
});

test('Detroit and the rink can become available independently', () => {
  assert.deepEqual(availableArenas({ roller: false, detroit: true }),
    ['soy', 'damian', 'dylan', 'lorena', 'lantern', 'detroit']);
  assert.deepEqual(availableArenas({ roller: true, detroit: null }),
    ['soy', 'damian', 'dylan', 'lorena', 'lantern', 'roller']);
});

test('the cursor wraps on both axes according to the visible grid', () => {
  assert.equal(moveStageCursor('soy', 'left', 4, ready), 'lorena');
  assert.equal(moveStageCursor('random', 'right', 4, ready), 'lantern');
  assert.equal(moveStageCursor('soy', 'up', 4, ready), 'lantern');
  assert.equal(moveStageCursor('detroit', 'down', 4, ready), 'dylan');
  assert.equal(moveStageCursor('soy', 'up', 2, ready), 'detroit');
  assert.equal(moveStageCursor('random', 'down', 2, ready), 'damian');
});

test('navigation and random rolls skip unavailable stages and avoid repeats', () => {
  const unavailable = { roller: null, detroit: false };
  assert.equal(moveStageCursor('lantern', 'right', 4, unavailable), 'random');
  assert.equal(moveStageCursor('damian', 'down', 4, unavailable), 'damian');
  assert.equal(moveStageCursor('random', 'up', 2, unavailable), 'lorena');
  for (const current of STAGE_GRID) {
    const result = pickRandomArena(unavailable, current);
    assert.ok(venueReady(result, unavailable));
    assert.notEqual(result, current);
    assert.ok(STAGES.includes(result));
  }
});
