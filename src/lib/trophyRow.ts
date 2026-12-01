// Class of a table row with a first or second place; the band under it is in styles.css.
export function trophyRow(rank: number): string | undefined {
  return rank <= 2 ? `trophy-row trophy-row-${rank}` : undefined;
}
