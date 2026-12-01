import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { formatDate, formatPercent, formatRecord } from '../src/lib/format.ts';
import { bestWinrate, mostPlayed, mostTrophies, trophyScore } from '../src/lib/leaders.ts';
import { buildDeckDetail, buildDecksList, buildEventDetail, buildEventsIndex, buildPlayerDetail, buildPlayersList, matchWinPercent } from '../src/lib/stats.ts';
import type { EventItem, RecordStat, Standing } from '../src/types.ts';

const rec = (wins: number, losses: number, draws = 0): RecordStat => ({ wins, losses, draws });

function standing(playerId: string, playerName: string, match: RecordStat): Standing {
  return {
    rank: 1,
    playerId,
    playerName,
    points: 0,
    deck: { name: 'Test Deck', colors: 'U' },
    match,
  };
}

function event(id: string, date: string, standings: Standing[]): EventItem {
  return { id, name: id, date, location: 'Test', standings };
}

describe('matchWinPercent', () => {
  test('counts a draw as half a win', () => {
    assert.equal(matchWinPercent(rec(1, 0, 1)), 75);
  });

  test('returns 0 when no matches were played', () => {
    assert.equal(matchWinPercent(rec(0, 0, 0)), 0);
  });

  test('wins over all played matches', () => {
    assert.equal(matchWinPercent(rec(2, 1)).toFixed(2), '66.67');
  });
});

describe('buildPlayerDetail', () => {
  const withDeck = (row: Standing, name: string, colors: string): Standing => ({ ...row, deck: { name, colors } });

  test('sums the match record per deck from the standings', () => {
    const events = [
      event('e3', '2026-03-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(1, 2, 1)), 'Goblins', 'R')]),
      event('e2', '2026-02-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(3, 0)), 'Replenish', 'UW')]),
      event('e1', '2026-01-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(2, 1)), 'Replenish', 'UW')]),
    ];
    const detail = buildPlayerDetail(events, 'jan-nowak')!;
    assert.deepEqual(detail.match, rec(6, 3, 1));
    assert.deepEqual(
      detail.deckStats.map((stat) => [stat.deck.name, stat.played, stat.match, stat.matchWinPercent]),
      [
        ['Replenish', 2, rec(5, 1), 83.33],
        ['Goblins', 1, rec(1, 2, 1), 37.5],
      ],
    );
  });

  test('puts the most played deck first, even with a lower winrate', () => {
    const events = [
      event('e3', '2026-03-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(3, 0)), 'Goblins', 'R')]),
      event('e2', '2026-02-01', [withDeck({ ...standing('jan-nowak', 'Jan Nowak', rec(0, 3)), rank: 6 }, 'Replenish', 'UW')]),
      event('e1', '2026-01-01', [withDeck({ ...standing('jan-nowak', 'Jan Nowak', rec(1, 2)), rank: 4 }, 'Replenish', 'UW')]),
    ];
    const detail = buildPlayerDetail(events, 'jan-nowak')!;
    assert.deepEqual(
      detail.deckStats.map((stat) => [stat.deck.name, stat.played, stat.bestRank]),
      [
        ['Replenish', 2, 4],
        ['Goblins', 1, 1],
      ],
    );
    assert.deepEqual(detail.favoriteDeck, { name: 'Replenish', colors: 'UW', played: 2 });
  });

  test('of equally played decks the favorite is the one played last', () => {
    const decks = ['Stasis', 'Goblins', 'Stasis', 'Goblins'];
    const events = decks.map((name, index) =>
      event(`e${index}`, `2026-01-0${9 - index}`, [
        withDeck(standing('jan-nowak', 'Jan Nowak', name === 'Goblins' ? rec(3, 0) : rec(1, 2)), name, 'U'),
      ]),
    );
    assert.deepEqual(buildPlayerDetail(events, 'jan-nowak')!.favoriteDeck, { name: 'Stasis', colors: 'U', played: 2 });
  });

  test('counts first and second places', () => {
    const events = [1, 2, 2, 3].map((rank, index) =>
      event(`e${index}`, `2026-01-0${index + 1}`, [{ ...standing('jan-nowak', 'Jan Nowak', rec(1, 1)), rank }]),
    );
    const detail = buildPlayerDetail(events, 'jan-nowak')!;
    assert.deepEqual([detail.golds, detail.silvers], [1, 2]);
  });

  test('has no favorite deck when several decks were played once each, but has one when it is the only deck', () => {
    const goblins = event('e1', '2026-01-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(2, 1)), 'Goblins', 'R')]);
    const stasis = event('e2', '2026-02-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(2, 1)), 'Stasis', 'U')]);
    const unknown = event('e3', '2026-03-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(2, 1)), 'Unknown Deck', '?')]);
    assert.equal(buildPlayerDetail([stasis, goblins], 'jan-nowak')!.favoriteDeck, null);
    assert.equal(buildPlayerDetail([unknown], 'jan-nowak')!.favoriteDeck, null);
    assert.deepEqual(buildPlayerDetail([unknown, goblins], 'jan-nowak')!.favoriteDeck, { name: 'Goblins', colors: 'R', played: 1 });
  });
});

describe('buildPlayersList', () => {
  test('merges rows of the same player id across events', () => {
    const events = [
      event('e2', '2026-02-01', [standing('jan-nowak', 'Jan Nowak', rec(1, 1))]),
      event('e1', '2026-01-01', [standing('jan-nowak', 'Jan Nowak', rec(2, 0))]),
    ];
    const players = buildPlayersList(events);
    assert.equal(players.length, 1);
    assert.equal(players[0].id, 'jan-nowak');
    assert.equal(players[0].eventsCount, 2);
    assert.equal(players[0].matchWinPercent, 75);
  });

  test('identifies players by id, not by name', () => {
    const events = [
      event('e2', '2026-02-01', [standing('jan-nowak-2', 'Jan Nowak', rec(1, 1))]),
      event('e1', '2026-01-01', [standing('jan-nowak', 'Jan Nowak', rec(2, 0))]),
    ];
    assert.equal(buildPlayersList(events).length, 2);
  });

  test('keeps different players apart', () => {
    const events = [event('e1', '2026-01-01', [standing('jan-nowak', 'Jan Nowak', rec(1, 0)), standing('anna-nowak', 'Anna Nowak', rec(0, 1))])];
    assert.equal(buildPlayersList(events).length, 2);
  });

  const withDeck = (row: Standing, name: string, colors: string): Standing => ({ ...row, deck: { name, colors } });

  test('shows the total record, trophies and the most played deck', () => {
    const events = [
      event('e3', '2026-03-01', [withDeck({ ...standing('jan-nowak', 'Jan Nowak', rec(0, 3)), rank: 4 }, 'Goblins', 'R')]),
      event('e2', '2026-02-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(3, 0)), 'Replenish', 'UW')]),
      event('e1', '2026-01-01', [withDeck({ ...standing('jan-nowak', 'Jan Nowak', rec(2, 1)), rank: 2 }, 'Replenish', 'UW')]),
    ];
    const [player] = buildPlayersList(events);
    assert.deepEqual(player.favoriteDeck, { name: 'Replenish', colors: 'UW', played: 2 });
    assert.deepEqual([player.golds, player.silvers], [1, 1]);
    assert.deepEqual(player.match, rec(5, 4));
    assert.equal(player.matchWinPercent, 55.56);
  });

  test('prefers a known deck over a more often recorded "Unknown Deck"', () => {
    const events = [
      event('e3', '2026-03-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(1, 1)), 'Unknown Deck', '?')]),
      event('e2', '2026-02-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(1, 1)), 'Unknown Deck', '?')]),
      event('e1', '2026-01-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(2, 0)), 'Goblins', 'R')]),
    ];
    assert.equal(buildPlayersList(events)[0].favoriteDeck?.name, 'Goblins');
  });

  test('has no favorite deck when only "Unknown Deck" was recorded', () => {
    const events = [event('e1', '2026-01-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(2, 1)), 'Unknown Deck', '?')])];
    assert.equal(buildPlayersList(events)[0].favoriteDeck, null);
  });
});

describe('buildEventDetail', () => {
  const jan = standing('jan-nowak', 'Jan Nowak', rec(1, 0));
  const ola = standing('ola-kot', 'Ola Kot', rec(0, 1));
  const events = [
    event('e1', '2026-01-01', [jan]),
    event('e3', '2026-03-01', [jan]),
    event('e2', '2026-02-01', [{ ...jan, rank: 2 }, { ...ola, rank: 1 }]),
  ];
  const index = buildEventsIndex(events);

  test('adds the winner and the neighbours by date', () => {
    const detail = buildEventDetail(index, events[2])!;
    assert.equal(detail.winner.playerId, 'ola-kot');
    assert.deepEqual([detail.previous?.id, detail.next?.id], ['e1', 'e3']);
  });

  test('the first and the last event have one neighbour', () => {
    assert.equal(buildEventDetail(index, events[0])!.previous, null);
    assert.equal(buildEventDetail(index, events[1])!.next, null);
  });
});

describe('leaders', () => {
  const player = (name: string, golds: number, silvers: number, match: RecordStat) => ({
    name,
    golds,
    silvers,
    match,
    matchWinPercent: matchWinPercent(match),
  });

  test('mostTrophies: a first place outweighs any second ones; nobody without trophies', () => {
    const players = [player('silvers', 0, 5, rec(1, 1)), player('gold', 1, 0, rec(1, 1)), player('gold+silver', 1, 1, rec(1, 1))];
    assert.equal(mostTrophies(players)?.name, 'gold+silver');
    assert.equal(mostTrophies([player('none', 0, 0, rec(1, 1))]), undefined);
    assert.equal(mostTrophies([]), undefined);
  });

  test('bestWinrate: of equal winrates the one over more matches', () => {
    const players = [player('a', 0, 0, rec(2, 1)), player('b', 0, 0, rec(4, 2)), player('c', 3, 0, rec(9, 9))];
    assert.equal(bestWinrate(players)?.name, 'b');
    assert.equal(bestWinrate([]), undefined);
  });

  test('mostPlayed: equally played decks keep the order of the list', () => {
    const decks = [2, 5, 2, 1].map((played, index) => ({ id: index, played }));
    assert.deepEqual(
      mostPlayed(decks, 3).map((deck) => deck.id),
      [1, 0, 2],
    );
  });

  test('trophyScore: null without trophies, so such rows stay at the bottom of the table', () => {
    assert.equal(trophyScore({ golds: 0, silvers: 0 }), null);
    assert.ok(trophyScore({ golds: 1, silvers: 0 })! > trophyScore({ golds: 0, silvers: 9 })!);
  });
});

describe('decks', () => {
  const registry = ['Elves', 'Goblins', 'Never Played', 'Stasis', 'Unknown Deck'].map((name) => ({
    id: name.toLowerCase().replace(' ', '-'),
    name,
    colors: 'U',
  }));
  const row = (player: [id: string, name: string], rank: number, deck: string, match: RecordStat): Standing => ({
    ...standing(...player, match),
    rank,
    deck: { name: deck, colors: 'U' },
  });
  const jan: [string, string] = ['jan-nowak', 'Jan Nowak'];
  const ola: [string, string] = ['ola-kot', 'Ola Kot'];
  const events = [
    event('e1', '2026-01-01', [row(jan, 1, 'Stasis', rec(3, 0)), row(ola, 2, 'Unknown Deck', rec(0, 3))]),
    event('e2', '2026-02-01', [row(ola, 1, 'Goblins', rec(2, 0, 1)), row(jan, 2, 'Goblins', rec(1, 2))]),
    event('e3', '2026-03-01', [row(jan, 1, 'Elves', rec(2, 1)), row(ola, 2, 'Goblins', rec(1, 2))]),
  ];

  test('buildDecksList: best winrate first, then more matches, then by name; only played decks and without "Unknown Deck"', () => {
    const more = [
      ...events,
      event('e4', '2026-04-01', [row(jan, 1, 'Elves', rec(1, 0)), row(ola, 2, 'Stasis', rec(0, 1)), row(jan, 3, 'Unknown Deck', rec(3, 0))]),
    ];
    assert.deepEqual(
      buildDecksList(events, registry).map((deck) => [deck.id, deck.name, deck.played, deck.matchWinPercent]),
      [
        ['stasis', 'Stasis', 1, 100],
        ['elves', 'Elves', 1, 66.67],
        ['goblins', 'Goblins', 3, 50],
      ],
    );
    // Elves and Stasis: 75% over four matches each.
    assert.deepEqual(
      buildDecksList(more, registry).map((deck) => deck.id),
      ['elves', 'stasis', 'goblins'],
    );
  });

  test('buildDeckDetail: totals, pilots by times played, results newest first', () => {
    const detail = buildDeckDetail(events, registry[1])!;
    assert.deepEqual(
      [detail.played, detail.playedPercent, detail.match, detail.matchWinPercent, detail.golds, detail.silvers],
      [3, 60, rec(4, 4, 1), 50, 1, 2],
    );
    assert.deepEqual(
      detail.pilots.map((pilot) => [pilot.playerId, pilot.played, pilot.bestRank, pilot.match, pilot.matchWinPercent]),
      [
        ['ola-kot', 2, 1, rec(3, 2, 1), 58.33],
        ['jan-nowak', 1, 2, rec(1, 2), 33.33],
      ],
    );
    assert.deepEqual(
      detail.results.map((result) => [result.eventId, result.playerId, result.rankDisplay]),
      [
        ['e3', 'ola-kot', '2/2'],
        ['e2', 'ola-kot', '1/2'],
        ['e2', 'jan-nowak', '2/2'],
      ],
    );
  });

  test('buildDeckDetail: nothing for a deck nobody played', () => {
    assert.equal(buildDeckDetail(events, registry[2]), undefined);
  });
});

describe('formatting', () => {
  test('formatRecord', () => {
    assert.equal(formatRecord(rec(3, 1, 1)), '3-1-1');
    assert.equal(formatRecord(undefined), '-');
  });

  test('formatPercent', () => {
    assert.equal(formatPercent(57.76), '57.8%');
    assert.equal(formatPercent(100), '100.0%');
  });

  test('formatDate', () => {
    assert.equal(formatDate('2026-09-21'), '21 September 2026');
  });
});
