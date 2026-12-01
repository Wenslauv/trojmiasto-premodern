import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardId } from '../scripts/lib/cards.mjs';

test('card id is a slug of the card name', () => {
  assert.equal(cardId("Gaea's Cradle"), 'gaeas-cradle');
  assert.equal(cardId('Fire // Ice'), 'fire-ice');
  assert.equal(cardId('Darigaaz, the Igniter'), 'darigaaz-the-igniter');
});
