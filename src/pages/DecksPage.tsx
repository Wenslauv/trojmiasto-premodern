import { Link } from 'react-router-dom';
import { cardArt } from '../lib/cardArt';
import { formatPercent, getDecksList } from '../lib/data';
import { mostPlayed } from '../lib/leaders';
import { useTitle } from '../lib/useTitle';
import DeckLink from '../components/DeckLink';
import FactCard, { FactsCard } from '../components/FactCard';
import { ErrorMessage, Loading } from '../components/Status';
import { useData } from '../lib/useData';
import type { DeckListItem } from '../types';

function DecksFacts({ decks }: { decks: DeckListItem[] }) {
  return (
    <div className="fact-cards list-facts">
      <FactCard label="Decks" note={`${decks.filter((deck) => deck.played > 1).length} played more than once`}>
        {decks.length}
      </FactCard>
      <FactsCard
        label="Most played"
        facts={mostPlayed(decks, 3).map((deck) => ({
          key: deck.id,
          value: <DeckLink deck={deck} />,
          note: deck.played === 1 ? 'once' : `${deck.played} times`,
        }))}
      />
    </div>
  );
}

function DecksPage() {
  useTitle('Decks');
  const state = useData(getDecksList, []);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorMessage message={state.error} />;

  return (
    <section>
      <h2>Decks</h2>
      <DecksFacts decks={state.data} />
      <ul className="deck-tiles">
        {state.data.map(({ id, name, matchWinPercent, card }) => (
          <li key={id}>
            <Link to={`/deck/${id}`} className="deck-tile" title={card ? `${card.name}, art by ${card.artist}` : undefined}>
              <span className="deck-tile-art">{card && <img src={cardArt(card.id)} alt={card.name} loading="lazy" />}</span>
              <span className="deck-tile-name">{name}</span>
              <span className="deck-tile-info">winrate {formatPercent(matchWinPercent)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default DecksPage;
