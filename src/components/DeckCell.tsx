import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { DeckRef } from '../types';

// Table cell with the deck name and, when the deck has a signature card, its art at the end of the cell.
function DeckCell({ deck }: { deck: DeckRef }) {
  const { card } = deck;
  const link = (
    <Link className="link-btn" to="/decks">
      {deck.name}
    </Link>
  );
  if (!card) return <td className="deck-cell">{link}</td>;

  const art = {
    '--deck-art': `url("${import.meta.env.BASE_URL}resources/cards/sepia/${card.id}.jpg")`,
    '--deck-focus': card.focus === undefined ? undefined : `${card.focus}%`,
  } as CSSProperties;
  return (
    <td className="deck-cell deck-cell-art" style={art} title={`${card.name}, art by ${card.artist}`}>
      {link}
    </td>
  );
}

export default DeckCell;
