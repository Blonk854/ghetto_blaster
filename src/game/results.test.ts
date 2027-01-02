import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { CHARACTER_ORDER } from './characters';
import { resultDetails, roundStamp } from './results';
import type { MatchResultSummary } from './types';
import { chooseExchange } from './versus';
import { applyMatchToSessionStreak, INITIAL_SESSION_STREAK } from './sessionStreak';

const match: MatchResultSummary = {
  p1Char: 'soy', p2Char: 'dylan', p1Rounds: 2, p2Rounds: 1,
  winner: 0, difficulty: 'medium',
  roundHistory: [{ kind: 'KO', winner: 0 }, { kind: 'KO', winner: 1 }, { kind: 'KO', winner: 0 }],
};

test('local wins credit either player without changing solo records', () => {
  const streak = { ...INITIAL_SESSION_STREAK, consecutiveWins: 3 };
  for (const winner of [0, 1] as const) {
    const local = { ...match, isLocal: true, winner };
    const result = resultDetails(local, streak.consecutiveWins);
    assert.equal(result.headline, 'victory');
    assert.equal(result.call, 'victory');
    assert.equal(result.streakWin, false);
    assert.equal(roundStamp({ kind: 'KO', winner }, false, true), `P${winner + 1} KO`);
    assert.deepEqual(applyMatchToSessionStreak(streak, local), streak);
  }
});

test('every Versus exchange has two distinct callbacks, including mirrors', t => {
  let roll = 0;
  t.mock.method(Math, 'random', () => roll);
  const lines = new Set<string>();
  for (const p1Char of CHARACTER_ORDER) {
    for (const p2Char of CHARACTER_ORDER) {
      for (roll of [0, 0.5, 0.999]) {
        const exchange = chooseExchange(p1Char, p2Char);
        for (const winner of [0, 1] as const) {
          const { line } = resultDetails({ ...match, p1Char, p2Char, winner }, 0, exchange);
          assert.ok(line && line.trim());
          assert.equal(line, exchange[2 + winner]);
          assert.ok(!lines.has(line), line);
          lines.add(line);
        }
      }
    }
  }
});

test('streaks, KO highlights and demo victories reflect the winning side', () => {
  const win = resultDetails(match, 3);
  assert.equal(win.highlight, '3 match win streak');
  assert.equal(win.call, 'you-win');
  const defeat = { ...match, winner: 1 as const, p1Rounds: 1, p2Rounds: 2,
    roundHistory: [...match.roundHistory.slice(0, 2), { kind: 'KO' as const, winner: 1 as const }] };
  const loss = resultDetails(defeat, 0);
  assert.equal(loss.headline, 'defeat');
  assert.equal(loss.highlight, 'Final round KO');
  assert.equal(loss.call, 'you-lose');
  assert.equal(loss.rematch, 'Run it back');
  for (const result of [match, defeat]) {
    const demo = resultDetails({ ...result, isDemo: true }, 6);
    assert.equal(demo.headline, 'victory');
    assert.equal(demo.call, 'victory');
    assert.equal(demo.streakWin, false);
  }
});

test('round stamps preserve time decisions, tied rounds and CPU slots', () => {
  assert.equal(roundStamp({ kind: 'KO', winner: 0 }), 'P1 KO');
  assert.equal(roundStamp({ kind: 'TIME_OVER', winner: 1 }), 'CPU Time');
  assert.equal(roundStamp({ kind: 'KO', winner: 1 }, true), 'CPU 2 KO');
  assert.equal(roundStamp({ kind: 'TIME_OVER', winner: 0 }, true), 'CPU 1 Time');
  assert.equal(roundStamp({ kind: 'TIME_DRAW' }), 'Time draw');
  assert.equal(roundStamp({ kind: 'DOUBLE_KO' }), 'Double KO');
  const draw = resultDetails({ ...match, winner: 'DRAW', p1Rounds: 1,
    roundHistory: [...match.roundHistory.slice(0, 2), { kind: 'TIME_DRAW' }, { kind: 'DOUBLE_KO' }],
  }, 0, chooseExchange('soy', 'dylan'));
  assert.equal(draw.highlight, 'Double KO');
  assert.equal(draw.call, 'draw');
  assert.equal(draw.rematch, 'Settle the score');
  assert.equal(resultDetails({ ...match, roundHistory: [
    { kind: 'KO', winner: 0 }, { kind: 'TIME_OVER', winner: 0 },
  ] }, 1).highlight, 'Time over');
});

test('results assets include each pose, headline and announcer sample', () => {
  const assets = [
    ...CHARACTER_ORDER.flatMap(id => [id + '-win.webp', id + '-loss.webp']),
    'victory.webp', 'defeat.webp', 'draw.webp', 'brush.svg',
    'you-win.wav', 'you-lose.wav', 'draw.wav', 'victory.wav',
  ];
  for (const file of assets) {
    assert.ok(existsSync(new URL('../../public/assets/results/' + file, import.meta.url)), file);
  }
});
