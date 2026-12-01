// Leaders shown above the lists of players and decks; pure, so they can be tested with node --test.
import type { PlayerListItem } from '../types';

type Player = Pick<PlayerListItem, 'golds' | 'silvers' | 'match' | 'matchWinPercent'>;

export function matchesCount({ match }: Pick<Player, 'match'>): number {
  return match.wins + match.losses + match.draws;
}

// Orders by first places, then by second ones; null without any.
export function trophyScore({ golds, silvers }: Pick<Player, 'golds' | 'silvers'>): number | null {
  return golds * 1000 + silvers || null;
}

// Undefined when nobody has a trophy.
export function mostTrophies<T extends Player>(players: readonly T[]): T | undefined {
  const [first] = [...players].sort((a, b) => (trophyScore(b) ?? 0) - (trophyScore(a) ?? 0));
  return first && trophyScore(first) !== null ? first : undefined;
}

// Of equal winrates the one over more matches.
export function bestWinrate<T extends Player>(players: readonly T[]): T | undefined {
  return [...players].sort((a, b) => b.matchWinPercent - a.matchWinPercent || matchesCount(b) - matchesCount(a))[0];
}

// Equally played decks keep the order of the list.
export function mostPlayed<T extends { played: number }>(decks: readonly T[], count: number): T[] {
  return [...decks].sort((a, b) => b.played - a.played).slice(0, count);
}
