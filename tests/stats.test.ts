import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { formatDate, formatRecord } from '../src/lib/format.ts';
import { buildDecksList, buildPlayerDetail, buildPlayersList, matchWinPercent } from '../src/lib/stats.ts';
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
      detail.deckStats.map((deck) => [deck.deckName, deck.match, deck.matchWinPercent]),
      [
        ['Replenish', rec(5, 1), 83.33],
        ['Goblins', rec(1, 2, 1), 37.5],
      ],
    );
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

  test('shows the most played deck and the winrate on that deck only', () => {
    const events = [
      event('e3', '2026-03-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(0, 3)), 'Goblins', 'R')]),
      event('e2', '2026-02-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(3, 0)), 'Replenish', 'UW')]),
      event('e1', '2026-01-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(2, 1)), 'Replenish', 'UW')]),
    ];
    const [player] = buildPlayersList(events);
    assert.equal(player.favoriteDeck, 'Replenish');
    assert.equal(player.preferredColors, 'UW');
    assert.equal(player.favoriteDeckWinPercent, 83.33);
    assert.equal(player.matchWinPercent, 55.56);
  });

  test('prefers a known deck over a more often recorded "Unknown Deck"', () => {
    const events = [
      event('e3', '2026-03-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(1, 1)), 'Unknown Deck', '?')]),
      event('e2', '2026-02-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(1, 1)), 'Unknown Deck', '?')]),
      event('e1', '2026-01-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(2, 0)), 'Goblins', 'R')]),
    ];
    const [player] = buildPlayersList(events);
    assert.equal(player.favoriteDeck, 'Goblins');
    assert.equal(player.favoriteDeckWinPercent, 100);
  });

  test('leaves the deck columns empty when only "Unknown Deck" was recorded', () => {
    const events = [event('e1', '2026-01-01', [withDeck(standing('jan-nowak', 'Jan Nowak', rec(2, 1)), 'Unknown Deck', '?')])];
    const [player] = buildPlayersList(events);
    assert.equal(player.favoriteDeck, null);
    assert.equal(player.favoriteDeckWinPercent, null);
    assert.equal(player.preferredColors, '');
  });
});

describe('buildDecksList', () => {
  const withDeck = (row: Standing, name: string): Standing => ({ ...row, deck: { name, colors: 'U' } });

  test('counts decks over all events, most played first, then by name, without "Unknown Deck"', () => {
    const jan = standing('jan-nowak', 'Jan Nowak', rec(1, 1));
    const ola = standing('ola-kot', 'Ola Kot', rec(1, 1));
    const events = [
      event('e1', '2026-01-01', [withDeck(jan, 'Stasis'), withDeck(ola, 'Unknown Deck')]),
      event('e2', '2026-02-01', [withDeck(jan, 'Goblins'), withDeck(ola, 'Unknown Deck')]),
      event('e3', '2026-03-01', [withDeck(jan, 'Goblins'), withDeck(ola, 'Elves')]),
    ];
    assert.deepEqual(
      buildDecksList(events).map((deck) => [deck.name, deck.played]),
      [
        ['Goblins', 2],
        ['Elves', 1],
        ['Stasis', 1],
      ],
    );
  });
});

describe('formatting', () => {
  test('formatRecord', () => {
    assert.equal(formatRecord(rec(3, 1, 1)), '3-1-1');
    assert.equal(formatRecord(undefined), '-');
  });

  test('formatDate', () => {
    assert.equal(formatDate('2026-09-21'), '21 September 2026');
  });
});
