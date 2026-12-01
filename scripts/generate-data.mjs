import { access, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { validateEventsArray } from '../src/lib/schema.ts';
import { loadEvents } from './lib/event-store.mjs';
import { assertKnownPlayerIds, loadPlayers } from './lib/players.mjs';
import { cardArtPath, cardId, loadCards } from './lib/cards.mjs';
import { DECK_ICONS_DIR, loadDecks } from './lib/decks.mjs';
import { buildDeckDetail, buildDecksList, buildEventDetail, buildEventsIndex, buildPlayerDetail, buildPlayersList } from '../src/lib/stats.ts';

// Builds everything the site shows into public/data, so the browser only loads ready files:
//   home.json           numbers of events, players and decks, the last event (Home page)
//   events-index.json   list of events (Events page)
//   event/<id>.json     one event with its standings (Event page)
//   players.json        list of players (Players page)
//   player/<id>.json    one player with history and deck stats (Player page)
//   decks.json          list of decks, best winrate first (Decks page)
//   deck/<id>.json      one deck with its pilots and results (Deck page)
// With --check it only validates the data and runs the calculations, writing nothing.

const root = process.cwd();
const outDir = path.resolve(root, 'public/data');

async function writeJson(relativePath, value) {
  const target = path.join(outDir, relativePath);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function main() {
  const checkOnly = process.argv.includes('--check');
  const events = await loadEvents(root);
  validateEventsArray(events);

  // Players are identified by id; the displayed name always comes from the registry.
  const registry = await loadPlayers(root);
  assertKnownPlayerIds(events, registry);
  const registryNames = new Map(registry.map((player) => [player.id, player.name]));
  for (const event of events) {
    for (const row of event.standings) {
      row.playerName = registryNames.get(row.playerId);
    }
  }

  // Only decks with a page get an id in the standings ("Unknown Deck" has none).
  const decks = await loadDecks(root);
  const decksList = buildDecksList(events, decks);
  const deckIds = new Map(decksList.map((deck) => [deck.name, deck.id]));
  for (const event of events) {
    for (const row of event.standings) {
      const id = deckIds.get(row.deck.name);
      if (id) row.deck = { id, ...row.deck };
    }
  }

  const eventsIndex = buildEventsIndex(events);
  const eventDetails = events.map((event) => {
    const detail = buildEventDetail(eventsIndex, event);
    if (!detail) throw new Error(`Cannot build event page for ${event.id}.`);
    return detail;
  });
  const players = buildPlayersList(events);
  const playerDetails = players.map((player) => {
    const detail = buildPlayerDetail(events, player.id);
    if (!detail) throw new Error(`Cannot build player page for ${player.id}.`);
    return detail;
  });

  const deckDetails = decksList.map(({ id }) => {
    const detail = buildDeckDetail(
      events,
      decks.find((deck) => deck.id === id),
    );
    if (!detail) throw new Error(`Cannot build deck page for ${id}.`);
    return detail;
  });

  // Signature cards are listed in the deck registry; each must be downloaded with its art.
  const cards = new Map((await loadCards(root)).map((card) => [card.id, card]));
  const cardsByDeck = new Map();
  for (const deck of decks) {
    if (!deck.card) continue;
    const card = cards.get(cardId(deck.card));
    try {
      if (!card) throw new Error('not in the registry');
      await access(cardArtPath(root, card.id));
    } catch {
      throw new Error(`Card "${deck.card}" of deck "${deck.name}" is not downloaded. Run npm run fetch-cards.`);
    }
    cardsByDeck.set(deck.name, { id: card.id, name: card.name, artist: card.artist });
  }
  for (const deck of [...decksList, ...deckDetails]) {
    deck.card = cardsByDeck.get(deck.name) ?? null;
  }
  for (const event of eventDetails) {
    event.card = cardsByDeck.get(event.winner.deck.name) ?? null;
  }
  for (const player of playerDetails) {
    player.card = cardsByDeck.get(player.favoriteDeck?.name) ?? null;
  }

  // Deck icons are listed in the registry; each listed file must exist.
  for (const deck of decks) {
    if (!deck.icon) continue;
    try {
      await access(path.resolve(root, DECK_ICONS_DIR, deck.icon));
    } catch {
      throw new Error(`Icon ${DECK_ICONS_DIR}/${deck.icon} for deck "${deck.name}" does not exist.`);
    }
  }

  if (checkOnly) {
    console.log('Data check passed.');
    return;
  }

  await rm(outDir, { recursive: true, force: true });
  const [lastEvent] = eventsIndex;
  await writeJson('home.json', {
    events: eventsIndex.length,
    players: players.length,
    decks: decksList.length,
    lastEvent: lastEvent ? { ...lastEvent, card: cardsByDeck.get(lastEvent.winner.deck.name) ?? null } : null,
  });
  await writeJson('events-index.json', eventsIndex);
  for (const detail of eventDetails) {
    await writeJson(`event/${detail.id}.json`, detail);
  }
  await writeJson('players.json', players);
  for (const detail of playerDetails) {
    await writeJson(`player/${detail.id}.json`, detail);
  }
  await writeJson('decks.json', decksList);
  for (const detail of deckDetails) {
    await writeJson(`deck/${detail.id}.json`, detail);
  }

  console.log(`Generated public/data: ${events.length} events, ${players.length} players, ${decksList.length} decks.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
