import type { MatchResultSummary, RoundOutcome } from './types';
import type { Exchange } from './versus';

export function roundStamp(round: RoundOutcome, demo = false, local = false) {
  if (round.kind === 'DOUBLE_KO') return 'Double KO';
  if (round.kind === 'TIME_DRAW') return 'Time draw';
  const slot = demo ? `CPU ${round.winner + 1}` : round.winner === 0 ? 'P1' : local ? 'P2' : 'CPU';
  return slot + (round.kind === 'KO' ? ' KO' : ' Time');
}

export function resultDetails(summary: MatchResultSummary, streak: number, exchange?: Exchange) {
  const { winner, roundHistory, isDemo, isLocal } = summary;
  const solo = !isDemo && !isLocal;
  const draw = winner === 'DRAW';
  const loss = winner === 1 && solo;
  const final = roundHistory.at(-1);
  const streakWin = solo && winner === 0 && streak > 1;
  let highlight = 'Match complete';
  if (streakWin) highlight = `${streak} match win streak`;
  else if (final?.kind === 'DOUBLE_KO') highlight = 'Double KO';
  else if (final?.kind === 'TIME_DRAW') highlight = 'Time draw';
  else if (final?.kind === 'TIME_OVER') highlight = 'Time over';
  else if (final?.kind === 'KO') highlight = roundHistory.length === 2 ? 'Clean sweep KO' : 'Final round KO';

  return {
    headline: draw ? 'draw' : loss ? 'defeat' : 'victory',
    call: draw ? 'draw' : !solo ? 'victory' : loss ? 'you-lose' : 'you-win',
    rematch: draw ? 'Settle the score' : loss ? 'Run it back' : 'Rematch',
    line: draw ? 'Still standing. Both of us.' : exchange?.[winner === 0 ? 2 : 3],
    highlight,
    streakWin,
  } as const;
}
