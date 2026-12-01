// Art of a signature card; see scripts/fetch-cards.mjs.
export function cardArt(cardId: string): string {
  return `${import.meta.env.BASE_URL}resources/cards/original/${cardId}.jpg`;
}
