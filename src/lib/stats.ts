// Pure statistics shared by the site build (scripts/generate-data.mjs) and tests.
// No value imports: the build runs this file directly with Node's type stripping.
import type {
  DeckDetail,
  DeckListItem,
  DeckPilot,
  EventItem,
  EventsIndexItem,
  PlayerDeckStat,
  PlayerDetail,
  PlayerListItem,
  RecordStat,
} from '../types';

function mergeRecord(left: RecordStat, right: RecordStat): RecordStat {
  return {
    wins: left.wins + right.wins,
    losses: left.losses + right.losses,
    draws: left.draws + right.draws,
  };
}

function normalizePlayerKey(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function comparePlayerIds(a: string, b: string): number {
  const aMatch = /^p(\d+)$/i.exec(a);
  const bMatch = /^p(\d+)$/i.exec(b);
  if (aMatch && bMatch) {
    return Number(aMatch[1]) - Number(bMatch[1]);
  }
  return a.localeCompare(b);
}

type PlayerBucket = {
  key: string;
  id: string;
  name: string;
  ids: Set<string>;
  events: number;
  match: RecordStat;
};

function buildPlayerBuckets(events: EventItem[]): {
  buckets: Map<string, PlayerBucket>;
  idToBucketKey: Map<string, string>;
} {
  const buckets = new Map<string, PlayerBucket>();
  const idToBucketKey = new Map<string, string>();

  for (const event of events) {
    for (const row of event.standings) {
      const key = row.playerId;
      const current = buckets.get(key) ?? {
        key,
        id: row.playerId,
        name: row.playerName,
        ids: new Set<string>(),
        events: 0,
        match: { wins: 0, losses: 0, draws: 0 },
      };

      current.ids.add(row.playerId);
      current.id = [...current.ids].sort(comparePlayerIds)[0] ?? current.id;
      current.events += 1;
      current.match = mergeRecord(current.match, row.match);

      buckets.set(key, current);
      idToBucketKey.set(row.playerId, key);
    }
  }

  return { buckets, idToBucketKey };
}

export function matchWinPercent(record: RecordStat): number {
  const played = record.wins + record.losses + record.draws;
  if (played === 0) return 0;
  return ((record.wins + record.draws * 0.5) / played) * 100;
}

export function sortEventsNewestFirst(events: EventItem[]): EventItem[] {
  return [...events].sort((a, b) => b.date.localeCompare(a.date));
}

// The player's favorite deck (see buildPlayerDetail) with its colors and the player's winrate
// on it; empty when only "Unknown Deck" was recorded.
function favoriteDeckSummary(
  events: EventItem[],
  playerId: string,
): Pick<PlayerListItem, 'preferredColors' | 'favoriteDeck' | 'favoriteDeckWinPercent'> {
  const detail = buildPlayerDetail(events, playerId);
  const favorite = detail?.favoriteDeck;
  if (!detail || !favorite || isUnknownDeckName(favorite.name)) {
    return { preferredColors: '', favoriteDeck: null, favoriteDeckWinPercent: null };
  }
  const key = normalizePlayerKey(favorite.name);
  const stat = detail.deckStats.find((deck) => normalizePlayerKey(deck.deckName) === key);
  return {
    preferredColors: favorite.colors,
    favoriteDeck: favorite.name,
    favoriteDeckWinPercent: stat ? stat.matchWinPercent : null,
  };
}

export function buildPlayersList(events: EventItem[]): PlayerListItem[] {
  const { buckets } = buildPlayerBuckets(events);

  return [...buckets.values()]
    .map((value) => ({
      id: value.id,
      name: value.name,
      ...favoriteDeckSummary(events, value.id),
      eventsCount: value.events,
      matchWinPercent: Number(matchWinPercent(value.match).toFixed(2)),
    }))
    .sort(
      (a, b) =>
        b.eventsCount - a.eventsCount ||
        b.matchWinPercent - a.matchWinPercent ||
        a.name.localeCompare(b.name),
    );
}

export function buildPlayerDetail(events: EventItem[], id: string): PlayerDetail | undefined {
  const { buckets, idToBucketKey } = buildPlayerBuckets(events);
  const directKey = idToBucketKey.get(id);
  const normalizedIdAsName = normalizePlayerKey(id);
  const key = directKey ?? (buckets.has(normalizedIdAsName) ? normalizedIdAsName : undefined);
  if (!key) return undefined;

  const bucket = buckets.get(key);
  if (!bucket) return undefined;

  const allIds = bucket.ids;

  const rows = events
    .flatMap((event) =>
      event.standings
        .filter((standing) => allIds.has(standing.playerId))
        .map((standing) => ({
          eventId: event.id,
          eventName: event.name,
          date: event.date,
          place: event.place,
          points: standing.points,
          rank: standing.rank,
          rankDisplay: `${standing.rank}/${event.standings.length}`,
          deck: standing.deck,
          match: standing.match,
        })),
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  if (rows.length === 0) return undefined;

  let totalMatch: RecordStat = { wins: 0, losses: 0, draws: 0 };
  const deckCounter = new Map<string, { count: number; colors: string }>();

  for (const event of events) {
    for (const standing of event.standings) {
      if (!allIds.has(standing.playerId)) continue;
      totalMatch = mergeRecord(totalMatch, standing.match);
    }
  }

  for (const row of rows) {
    const deckValue = deckCounter.get(row.deck.name) ?? { count: 0, colors: row.deck.colors };
    deckValue.count += 1;
    deckCounter.set(row.deck.name, deckValue);
  }

  // Favorite = most played deck; "Unknown Deck" only when the player has no known deck.
  const deckEntries = [...deckCounter.entries()];
  const knownDeckEntries = deckEntries.filter(([name]) => !isUnknownDeckName(name));
  const favoriteDeckEntry = (knownDeckEntries.length > 0 ? knownDeckEntries : deckEntries).sort(
    (a, b) => b[1].count - a[1].count,
  )[0];

  const deckStats = buildPlayerDeckStats(events, allIds);

  return {
    id: bucket.id,
    name: bucket.name,
    match: totalMatch,
    favoriteDeck: favoriteDeckEntry
      ? {
          name: favoriteDeckEntry[0],
          colors: favoriteDeckEntry[1].colors,
        }
      : null,
    events: rows,
    deckStats,
  };
}

function recordTotal(record: RecordStat): number {
  return record.wins + record.losses + record.draws;
}

function isUnknownDeckName(name: string): boolean {
  return normalizePlayerKey(name) === 'unknown deck';
}

function compareByWinPercentThenTotal(
  a: { matchWinPercent: number; match: RecordStat },
  b: { matchWinPercent: number; match: RecordStat },
): number {
  if (b.matchWinPercent !== a.matchWinPercent) return b.matchWinPercent - a.matchWinPercent;
  return recordTotal(b.match) - recordTotal(a.match);
}

// The player's match record on each known deck (a bye counts as a win, as in the standings).
function buildPlayerDeckStats(events: EventItem[], playerIds: Set<string>): PlayerDeckStat[] {
  const deckAgg = new Map<string, { name: string; colors: string; match: RecordStat }>();

  for (const event of events) {
    for (const standing of event.standings) {
      if (!playerIds.has(standing.playerId)) continue;
      if (isUnknownDeckName(standing.deck.name)) continue;

      const deckKey = normalizePlayerKey(standing.deck.name) || standing.deck.name;
      const current = deckAgg.get(deckKey) ?? {
        name: standing.deck.name,
        colors: standing.deck.colors,
        match: { wins: 0, losses: 0, draws: 0 },
      };
      current.match = mergeRecord(current.match, standing.match);
      deckAgg.set(deckKey, current);
    }
  }

  return [...deckAgg.values()]
    .map((agg) => ({
      deckName: agg.name,
      colors: agg.colors,
      match: agg.match,
      matchWinPercent: Number(matchWinPercent(agg.match).toFixed(2)),
    }))
    .sort(compareByWinPercentThenTotal);
}

export function buildEventsIndex(events: EventItem[]): EventsIndexItem[] {
  return sortEventsNewestFirst(events).map((event) => {
    const winner = event.standings.find((row) => row.rank === 1) ?? event.standings[0];
    return {
      id: event.id,
      name: event.name,
      date: event.date,
      place: event.place,
      playersCount: event.standings.length,
      winner: { playerId: winner.playerId, playerName: winner.playerName, deck: winner.deck },
    };
  });
}

type RegistryDeck = { id: string; name: string; colors: string };

// Every known deck, most played over all events first; equally played decks by name.
export function buildDecksList(events: EventItem[], registry: RegistryDeck[]): DeckListItem[] {
  const stats = new Map<string, { played: number; golds: number }>();
  for (const event of events) {
    for (const { deck, rank } of event.standings) {
      const current = stats.get(deck.name) ?? { played: 0, golds: 0 };
      current.played += 1;
      if (rank === 1) current.golds += 1;
      stats.set(deck.name, current);
    }
  }

  return registry
    .flatMap(({ id, name }) => {
      const deck = stats.get(name);
      return deck && !isUnknownDeckName(name) ? [{ id, name, ...deck, card: null }] : [];
    })
    .sort((a, b) => b.played - a.played || a.name.localeCompare(b.name));
}

// Who played the deck, when and with what result; undefined when nobody did.
export function buildDeckDetail(events: EventItem[], deck: RegistryDeck): DeckDetail | undefined {
  const pilots = new Map<string, DeckPilot>();
  const results: DeckDetail['results'] = [];
  let match: RecordStat = { wins: 0, losses: 0, draws: 0 };
  let knownDecks = 0;

  for (const event of events) {
    for (const row of event.standings) {
      if (isUnknownDeckName(row.deck.name)) continue;
      knownDecks += 1;
      if (row.deck.name !== deck.name) continue;

      match = mergeRecord(match, row.match);
      const pilot = pilots.get(row.playerId);
      const pilotMatch = pilot ? mergeRecord(pilot.match, row.match) : row.match;
      pilots.set(row.playerId, {
        playerId: row.playerId,
        playerName: row.playerName,
        played: (pilot?.played ?? 0) + 1,
        bestRank: Math.min(pilot?.bestRank ?? row.rank, row.rank),
        match: pilotMatch,
        matchWinPercent: Number(matchWinPercent(pilotMatch).toFixed(2)),
      });
      results.push({
        eventId: event.id,
        eventName: event.name,
        date: event.date,
        place: event.place,
        playerId: row.playerId,
        playerName: row.playerName,
        points: row.points,
        rank: row.rank,
        rankDisplay: `${row.rank}/${event.standings.length}`,
        match: row.match,
      });
    }
  }

  if (results.length === 0) return undefined;

  return {
    id: deck.id,
    name: deck.name,
    colors: deck.colors,
    card: null,
    played: results.length,
    playedPercent: Number(((results.length / knownDecks) * 100).toFixed(2)),
    match,
    matchWinPercent: Number(matchWinPercent(match).toFixed(2)),
    golds: results.filter((row) => row.rank === 1).length,
    silvers: results.filter((row) => row.rank === 2).length,
    pilots: [...pilots.values()].sort(
      (a, b) => b.played - a.played || a.bestRank - b.bestRank || a.playerName.localeCompare(b.playerName),
    ),
    results: results.sort((a, b) => b.date.localeCompare(a.date) || a.rank - b.rank),
  };
}
