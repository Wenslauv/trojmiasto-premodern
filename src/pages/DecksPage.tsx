import { Link } from 'react-router-dom';
import { cardArt } from '../lib/cardArt';
import { getDecksList } from '../lib/data';
import { useTitle } from '../lib/useTitle';
import { ErrorMessage, Loading } from '../components/Status';
import Trophies from '../components/Trophies';
import { useData } from '../lib/useData';

function DecksPage() {
  useTitle('Decks');
  const state = useData(getDecksList, []);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorMessage message={state.error} />;

  return (
    <section>
      <h2>Decks</h2>
      <ul className="deck-tiles">
        {state.data.map(({ id, name, played, golds, card }) => (
          <li key={id}>
            <Link to={`/deck/${id}`} className="deck-tile" title={card ? `${card.name}, art by ${card.artist}` : undefined}>
              <span className="deck-tile-art">{card && <img src={cardArt(card.id)} alt={card.name} loading="lazy" />}</span>
              <span className="deck-tile-name">{name}</span>
              <span className="deck-tile-info">
                <span>played {played}</span>
                <Trophies golds={golds} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default DecksPage;
