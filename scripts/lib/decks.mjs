import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { cardId } from './cards.mjs';
import { normalizeText, uniqueSlug } from './players.mjs';

// data/decks.json is the registry of decks: [{ id, name, colors, card?, aliases? }].
// card is the name of the deck's signature card; its art is the background of the deck name on the site.
// Event files reference a deck by name (any letter case, or an alias);
// the displayed name and the colors always come from the registry.
export const DECKS_PATH = 'data/decks.json';

const DECK_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ICON_PATTERN = /^[a-z0-9][a-z0-9-]*\.(?:png|jpg|webp|svg)$/;
export const DECK_ICONS_DIR = 'public/icons/decks';

export async function loadDecks(root) {
  const decks = JSON.parse(await readFile(path.resolve(root, DECKS_PATH), 'utf8'));
  validateDecks(decks);
  return decks;
}

export async function saveDecks(root, decks) {
  const sorted = [...decks].sort((a, b) => a.id.localeCompare(b.id));
  validateDecks(sorted);
  await writeFile(path.resolve(root, DECKS_PATH), `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');
}

export function validateDecks(decks) {
  if (!Array.isArray(decks)) throw new Error(`${DECKS_PATH} must contain an array.`);
  const ids = new Set();
  const names = new Map();
  for (const [index, deck] of decks.entries()) {
    const hint = `${DECKS_PATH}[${index}]`;
    if (typeof deck?.id !== 'string' || !DECK_ID_PATTERN.test(deck.id)) {
      throw new Error(`Invalid deck id at ${hint}: "${deck?.id}".`);
    }
    if (typeof deck.name !== 'string' || deck.name.trim() === '') throw new Error(`Deck "${deck.id}" must have a name.`);
    if (typeof deck.colors !== 'string' || deck.colors.trim() === '') throw new Error(`Deck "${deck.id}" must have colors.`);
    if (deck.aliases !== undefined && !(Array.isArray(deck.aliases) && deck.aliases.every((a) => typeof a === 'string'))) {
      throw new Error(`Deck "${deck.id}": aliases must be an array of strings.`);
    }
    if (deck.card !== undefined && !(typeof deck.card === 'string' && deck.card.trim() !== '')) {
      throw new Error(`Deck "${deck.id}": card must be a card name, e.g. "Oath of Druids".`);
    }
    if (deck.icon !== undefined && !(typeof deck.icon === 'string' && ICON_PATTERN.test(deck.icon))) {
      throw new Error(`Deck "${deck.id}": icon must be a file name in ${DECK_ICONS_DIR}, e.g. "${deck.id}.png".`);
    }
    if (ids.has(deck.id)) throw new Error(`Duplicate deck id "${deck.id}" in ${DECKS_PATH}.`);
    ids.add(deck.id);
    for (const name of [deck.name, ...(deck.aliases ?? [])]) {
      const key = normalizeText(name);
      if (names.has(key) && names.get(key) !== deck.id) {
        throw new Error(`Deck name "${name}" is used by both "${names.get(key)}" and "${deck.id}" in ${DECKS_PATH}.`);
      }
      names.set(key, deck.id);
    }
  }
}

// Map of normalized name / alias -> deck.
export function buildKnownDecks(decks) {
  const byName = new Map();
  for (const deck of decks) {
    for (const name of [deck.name, ...(deck.aliases ?? [])]) {
      byName.set(normalizeText(name), deck);
    }
  }
  return byName;
}

export function resolveDeck(name, knownDecks) {
  return knownDecks.get(normalizeText(name)) ?? null;
}

export function newDeck(name, colors, decks) {
  return { id: uniqueSlug(name, decks.map((deck) => deck.id)), name: name.trim(), colors: colors.trim() };
}

// Replaces every standing deck with the registry's name, colors and signature card; unknown decks are an error.
export function applyDeckRegistry(events, decks, cards = []) {
  const knownDecks = buildKnownDecks(decks);
  const cardsById = new Map(cards.map((card) => [card.id, card]));
  for (const event of events) {
    for (const [index, standing] of (event.standings ?? []).entries()) {
      const deck = resolveDeck(standing.deck?.name, knownDecks);
      if (!deck) {
        throw new Error(
          `Unknown deck "${standing.deck?.name}" in event ${event.id}, standings[${index}]. Add it to ${DECKS_PATH} or fix the name.`,
        );
      }
      standing.deck = { name: deck.name, colors: deck.colors };
      const card = deck.card && cardsById.get(cardId(deck.card));
      if (card) standing.deck.card = { id: card.id, name: card.name, artist: card.artist, focus: card.focus };
    }
  }
  return events;
}
