import { Link } from 'react-router-dom';
import type { DeckRef } from '../types';

// Name of a deck with a link to its page; "Unknown Deck" has no page.
function DeckLink({ deck }: { deck: Pick<DeckRef, 'id' | 'name'> }) {
  if (!deck.id) return <>{deck.name}</>;
  return (
    <Link className="link-btn" to={`/deck/${deck.id}`}>
      {deck.name}
    </Link>
  );
}

export default DeckLink;
