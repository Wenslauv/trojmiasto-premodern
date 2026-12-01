import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { uniqueSlug } from './players.mjs';

// data/cards.json is the registry of signature cards: [{ id, name, artist, set, scryfallId }].
// It is written by scripts/fetch-cards.mjs for every "card" mentioned in data/decks.json.
export const CARDS_PATH = 'data/cards.json';
export const CARD_ART_DIR = 'public/resources/cards/original';

// A missing file means no deck has a card yet.
export async function loadCards(root) {
  try {
    return JSON.parse(await readFile(path.resolve(root, CARDS_PATH), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export async function saveCards(root, cards) {
  const sorted = [...cards].sort((a, b) => a.id.localeCompare(b.id));
  await writeFile(path.resolve(root, CARDS_PATH), `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');
}

// "Gaea's Cradle" -> "gaeas-cradle", "Fire // Ice" -> "fire-ice"
export function cardId(name) {
  return uniqueSlug(String(name).replace(/['’]/g, ''), []);
}

export function cardArtPath(root, id) {
  return path.resolve(root, CARD_ART_DIR, `${id}.jpg`);
}
