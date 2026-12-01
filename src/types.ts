import type { z } from 'zod';
import type { deckRefSchema, eventSchema, recordSchema, standingSchema } from './lib/schema';

// Event data types come from the schema in src/lib/schema.ts (one definition for validation and types).
export type RecordStat = z.infer<typeof recordSchema>;
export type DeckRef = z.infer<typeof deckRefSchema>;
export type Standing = z.infer<typeof standingSchema>;
export type EventItem = z.infer<typeof eventSchema>;

// Types of the files generated for the site (src/lib/stats.ts).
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

export type PlayerListItem = {
  id: string;
  name: string;
  preferredColors: string;
  // Most played known deck and the player's match winrate on it; null when only "Unknown Deck" was recorded.
  favoriteDeck: string | null;
  favoriteDeckWinPercent: number | null;
  eventsCount: number;
  matchWinPercent: number;
};

export type PlayerEventRow = {
  eventId: string;
  eventName: string;
  date: string;
  place?: EventItem['place'];
  points: number;
  rankDisplay: string;
  deck: DeckRef;
  match: RecordStat;
};

export type PlayerDeckStat = {
  deckName: string;
  colors: string;
  match: RecordStat;
  matchWinPercent: number;
};

export type PlayerDetail = {
  id: string;
  name: string;
  match: RecordStat;
  favoriteDeck: DeckRef | null;
  events: PlayerEventRow[];
  deckStats: PlayerDeckStat[];
};

export type DeckListItem = {
  name: string;
  // How many times the deck was played, over all events.
  played: number;
  // Signature card, whose art is the deck's tile; added by scripts/generate-data.mjs.
  card: { id: string; name: string; artist: string } | null;
};
