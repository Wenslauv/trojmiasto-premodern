import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { formatRecord } from '../src/lib/format.ts';
import type { DeckDetail, DeckListItem, EventItem, EventsIndexItem, HomeData, PlayerDetail, PlayerListItem } from '../src/types.ts';
import { matchSnapshot } from './helpers/snapshot.ts';

// Snapshots of the numbers the site shows. They are computed from frozen copies of the event
// files and registries (tests/fixtures), so adding new events never breaks the tests.
// The fixtures go through scripts/generate-data.mjs exactly like real data, and the
// snapshots are taken from the generated files the site loads.
// Refactoring must not change them; intended changes are accepted with
// `npm run test:update` and reviewed in the diff.

const root = path.join(import.meta.dirname, '..');
const fixtures = path.join(import.meta.dirname, 'fixtures');

let workdir = '';
let eventsIndex: EventsIndexItem[] = [];
let players: PlayerListItem[] = [];

const readGenerated = (name: string) => JSON.parse(readFileSync(path.join(workdir, 'public/data', name), 'utf8'));

before(() => {
  workdir = mkdtempSync(path.join(tmpdir(), 'trojmiasto-generate-'));
  const eventsDir = path.join(workdir, 'data/events');
  mkdirSync(eventsDir, { recursive: true });
  const events = JSON.parse(readFileSync(path.join(fixtures, 'events.json'), 'utf8')) as EventItem[];
  for (const event of events) {
    writeFileSync(path.join(eventsDir, `${event.id}.json`), JSON.stringify(event, null, 2));
  }
  cpSync(path.join(fixtures, 'players.json'), path.join(workdir, 'data/players.json'));
  cpSync(path.join(fixtures, 'decks.json'), path.join(workdir, 'data/decks.json'));

  const result = spawnSync(process.execPath, ['--experimental-strip-types', '--disable-warning=ExperimentalWarning', path.join(root, 'scripts/generate-data.mjs')], {
    cwd: workdir,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  eventsIndex = readGenerated('events-index.json');
  players = readGenerated('players.json');
});

after(() => {
  if (workdir) rmSync(workdir, { recursive: true, force: true });
});

test('site: players list', () => {
  const rows = players.map(
    (p) =>
      `${p.id} | ${p.name} | events ${p.eventsCount} | 1st ${p.golds}, 2nd ${p.silvers} | ${formatRecord(p.match)} | ${p.matchWinPercent.toFixed(2)}% | ${p.favoriteDeck ? `${p.favoriteDeck.name} (${p.favoriteDeck.colors}) x${p.favoriteDeck.played}` : '-'}`,
  );
  matchSnapshot('site-players', rows);
});

test('site: player details', () => {
  const details: Record<string, unknown> = {};

  for (const { id } of players) {
    const player: PlayerDetail = readGenerated(`player/${id}.json`);
    details[id] = {
      name: player.name,
      record: formatRecord(player.match),
      winrate: player.matchWinPercent.toFixed(2),
      places: `1st ${player.golds}, 2nd ${player.silvers}`,
      favoriteDeck: player.favoriteDeck ? `${player.favoriteDeck.name} (${player.favoriteDeck.colors}) x${player.favoriteDeck.played}` : null,
      events: player.events.map(
        (row) => `${row.date} | ${row.eventName} | ${row.rankDisplay} | ${row.deck.name} | ${formatRecord(row.match)}`,
      ),
      decks: player.deckStats.map(({ deck, played, bestRank, match, matchWinPercent }) => ({
        deck: `${deck.name} (${deck.colors})`,
        played,
        bestRank,
        record: formatRecord(match),
        winrate: matchWinPercent,
      })),
    };
  }

  matchSnapshot('site-player-details', details);
});

test('site: deck details', () => {
  const details: Record<string, unknown> = {};

  for (const { id, played, matchWinPercent } of readGenerated('decks.json') as DeckListItem[]) {
    const deck: DeckDetail = readGenerated(`deck/${id}.json`);
    assert.deepEqual([deck.played, deck.matchWinPercent], [played, matchWinPercent]);
    details[id] = {
      name: `${deck.name} (${deck.colors})`,
      played: `${deck.played} (${deck.playedPercent}%)`,
      record: `${formatRecord(deck.match)} (${deck.matchWinPercent}%)`,
      places: `1st ${deck.golds}, 2nd ${deck.silvers}`,
      pilots: deck.pilots.map(
        (pilot) =>
          `${pilot.playerName} | ${pilot.played} | best ${pilot.bestRank} | ${formatRecord(pilot.match)} | ${pilot.matchWinPercent}%`,
      ),
      results: deck.results.map(
        (row) => `${row.date} | ${row.eventName} | ${row.playerName} | ${row.rankDisplay} | ${formatRecord(row.match)}`,
      ),
    };
  }

  matchSnapshot('site-deck-details', details);
});

test('generate-data: only known decks have an id in the standings', () => {
  const ids = new Set((readGenerated('decks.json') as DeckListItem[]).map((deck) => deck.id));
  for (const { id } of eventsIndex) {
    const event: EventItem = readGenerated(`event/${id}.json`);
    for (const { deck } of event.standings) {
      assert.equal(deck.id !== undefined, deck.name !== 'Unknown Deck', `${event.id}: ${deck.name}`);
      assert.ok(deck.id === undefined || ids.has(deck.id));
    }
  }
});

test('generate-data: event pages use registry names and colors', () => {
  const players = new Map(
    JSON.parse(readFileSync(path.join(fixtures, 'players.json'), 'utf8')).map((p: { id: string; name: string }) => [p.id, p.name]),
  );
  const deckColors = new Map(
    JSON.parse(readFileSync(path.join(fixtures, 'decks.json'), 'utf8')).map((d: { name: string; colors: string }) => [d.name, d.colors]),
  );
  for (const { id } of eventsIndex) {
    const event: EventItem = readGenerated(`event/${id}.json`);
    for (const row of event.standings) {
      assert.equal(row.playerName, players.get(row.playerId));
      assert.equal(row.deck.colors, deckColors.get(row.deck.name), `${event.id}: ${row.deck.name}`);
    }
  }
});

test('generate-data: home page shows the last event and the numbers of the lists', () => {
  const home: HomeData = readGenerated('home.json');
  assert.deepEqual(
    [home.events, home.players, home.decks],
    [eventsIndex.length, players.length, readGenerated('decks.json').length],
  );
  assert.deepEqual(home.lastEvent, { ...eventsIndex[0], card: null });
});

test('generate-data: events index', () => {
  matchSnapshot('generated-events-index', eventsIndex);
});

test('generate-data: no deck vs deck matrix', () => {
  assert.equal(existsSync(path.join(workdir, 'public/data/matchups.json')), false);
});
