import type { z } from 'zod';
import type { deckRefSchema, eventSchema, recordSchema, standingSchema } from './lib/schema';

// Event data types come from the schema in src/lib/schema.ts (one definition for validation and types).
export type RecordStat = z.infer<typeof recordSchema>;
export type DeckRef = z.infer<typeof deckRefSchema>;
export type Standing = z.infer<typeof standingSchema>;
export type EventItem = z.infer<typeof eventSchema>;

// Types of the files generated for the site (src/lib/stats.ts).
export type DeckCard = { id: string; name: string; artist: string };

// Most played known deck; a player with several decks played once each has none.
export type FavoriteDeck = DeckRef & { played: number };

export type EventsIndexItem = {
  id: string;
  name: string;
  date: string;
  place?: EventItem['place'];
  playersCount: number;
  winner: {
    playerId: string;
    playerName: string;
    deck: DeckRef;
  };
};

export type EventLink = { id: string; name: string; date: string };

export type EventDetail = EventItem & {
  winner: EventsIndexItem['winner'];
  // Signature card of the winner's deck; added by scripts/generate-data.mjs.
  card: DeckCard | null;
  // Neighbours by date.
  previous: EventLink | null;
  next: EventLink | null;
};

export type PlayerListItem = {
  id: string;
  name: string;
  eventsCount: number;
  // First and second places.
  golds: number;
  silvers: number;
  match: RecordStat;
  matchWinPercent: number;
  favoriteDeck: FavoriteDeck | null;
};

export type PlayerEventRow = {
  eventId: string;
  eventName: string;
  date: string;
  place?: EventItem['place'];
  points: number;
  rank: number;
  rankDisplay: string;
  deck: DeckRef;
  match: RecordStat;
};

export type PlayerDeckStat = {
  deck: DeckRef;
  played: number;
  bestRank: number;
  match: RecordStat;
  matchWinPercent: number;
};

export type PlayerDetail = {
  id: string;
  name: string;
  match: RecordStat;
  matchWinPercent: number;
  // First and second places.
  golds: number;
  silvers: number;
  favoriteDeck: FavoriteDeck | null;
  // Signature card of the favorite deck; added by scripts/generate-data.mjs.
  card: DeckCard | null;
  events: PlayerEventRow[];
  deckStats: PlayerDeckStat[];
};

export type DeckListItem = {
  id: string;
  name: string;
  // Over all events.
  played: number;
  matchWinPercent: number;
  // Signature card, whose art is the deck's tile; added by scripts/generate-data.mjs.
  card: DeckCard | null;
};

export type DeckPilot = {
  playerId: string;
  playerName: string;
  played: number;
  bestRank: number;
  match: RecordStat;
  matchWinPercent: number;
};

export type DeckResult = {
  eventId: string;
  eventName: string;
  date: string;
  place?: EventItem['place'];
  playerId: string;
  playerName: string;
  points: number;
  rank: number;
  rankDisplay: string;
  match: RecordStat;
};

export type DeckDetail = {
  id: string;
  name: string;
  colors: string;
  card: DeckCard | null;
  played: number;
  // Share of all known decks played over all events.
  playedPercent: number;
  match: RecordStat;
  matchWinPercent: number;
  // First and second places.
  golds: number;
  silvers: number;
  pilots: DeckPilot[];
  results: DeckResult[];
};

export type HomeData = {
  events: number;
  players: number;
  decks: number;
  // Card is the signature card of the winner's deck; null without any events.
  lastEvent: (EventsIndexItem & { card: DeckCard | null }) | null;
};
