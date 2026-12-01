import type { ReactNode } from 'react';
import { cardArt } from '../lib/cardArt';
import type { DeckCard } from '../types';

// Head of a deck's or a player's page: art of the signature card, title and cards with facts.
function PageHead({ card, title, children }: { card: DeckCard | null; title: ReactNode; children: ReactNode }) {
  return (
    <div className={card ? 'page-head page-head-with-art' : 'page-head'}>
      {card && (
        <figure className="page-head-figure">
          <div className="page-head-art">
            <img src={cardArt(card.id)} alt={card.name} />
          </div>
          <figcaption>
            {card.name}, art by {card.artist}
          </figcaption>
        </figure>
      )}
      <div>
        <h2 className="page-head-title">{title}</h2>
        <div className="fact-cards">{children}</div>
      </div>
    </div>
  );
}

export default PageHead;
