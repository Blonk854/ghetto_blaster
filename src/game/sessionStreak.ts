import { MatchResultSummary, SessionStreak } from './types';

export const INITIAL_SESSION_STREAK: SessionStreak = {
  consecutiveWins: 0,
  consecutiveLosses: 0,
  bestWinStreak: 0,
  wins: 0,
  losses: 0,
  draws: 0,
};

export function applyMatchToSessionStreak(
  prev: SessionStreak,
  summary: Pick<MatchResultSummary, 'winner' | 'isDemo' | 'isLocal'>
): SessionStreak {
  if (summary.isDemo || summary.isLocal) {
    return prev;
  }

  if (summary.winner === 0) {
    const consecutiveWins = prev.consecutiveWins + 1;
    return {
      consecutiveWins,
      consecutiveLosses: 0,
      bestWinStreak: Math.max(prev.bestWinStreak, consecutiveWins),
      wins: prev.wins + 1,
      losses: prev.losses,
      draws: prev.draws,
    };
  }

  if (summary.winner === 1) {
    return {
      consecutiveWins: 0,
      consecutiveLosses: prev.consecutiveLosses + 1,
      bestWinStreak: prev.bestWinStreak,
      wins: prev.wins,
      losses: prev.losses + 1,
      draws: prev.draws,
    };
  }

  return {
    consecutiveWins: 0,
    consecutiveLosses: 0,
    bestWinStreak: prev.bestWinStreak,
    wins: prev.wins,
    losses: prev.losses,
    draws: prev.draws + 1,
  };
}
