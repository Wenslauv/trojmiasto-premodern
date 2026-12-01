import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { cardId } from '../scripts/lib/cards.mjs';
import { applyDeckRegistry } from '../scripts/lib/decks.mjs';
import { toSourceEvent } from '../scripts/lib/event-store.mjs';

const decks = [
  { id: 'oath', name: 'Oath', colors: 'UG', card: 'Oath of Druids' },
  { id: 'sligh', name: 'Sligh', colors: 'R' },
];
const cards = [{ id: 'oath-of-druids', name: 'Oath of Druids', artist: 'Daren Bader', set: 'exo', scryfallId: 'x', focus: 77 }];
const event = (deck: string) => ({ id: 'e', standings: [{ deck: { name: deck } }] });

describe('signature cards', () => {
  test('card id is a slug of the name', () => {
    assert.equal(cardId("Gaea's Cradle"), 'gaeas-cradle');
    assert.equal(cardId('Fire // Ice'), 'fire-ice');
    assert.equal(cardId('Darigaaz, the Igniter'), 'darigaaz-the-igniter');
  });

  test('deck gets its card from the registry', () => {
    const [{ standings }] = applyDeckRegistry([event('oath')], decks, cards);
    assert.deepEqual(standings[0].deck, {
      name: 'Oath',
      colors: 'UG',
      card: { id: 'oath-of-druids', name: 'Oath of Druids', artist: 'Daren Bader', focus: 77 },
    });
  });

  test('deck without a card, or with one not downloaded yet, has no card', () => {
    assert.deepEqual(applyDeckRegistry([event('Sligh')], decks, cards)[0].standings[0].deck, { name: 'Sligh', colors: 'R' });
    assert.deepEqual(applyDeckRegistry([event('Oath')], decks, [])[0].standings[0].deck, { name: 'Oath', colors: 'UG' });
  });

  test('card is not written to event files', () => {
    const [applied] = applyDeckRegistry([event('Oath')], decks, cards);
    assert.deepEqual(toSourceEvent(applied).standings[0].deck, { name: 'Oath' });
  });
});
