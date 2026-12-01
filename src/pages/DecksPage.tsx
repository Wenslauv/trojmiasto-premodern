import { getDecksList } from '../lib/data';
import { ErrorMessage, Loading } from '../components/Status';
import { useData } from '../lib/useData';

const art = (cardId: string) => `${import.meta.env.BASE_URL}resources/cards/original/${cardId}.jpg`;

function DecksPage() {
  const state = useData(getDecksList, []);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorMessage message={state.error} />;

  return (
    <section>
      <h2>Decks</h2>
      <ul className="deck-tiles">
        {state.data.map(({ name, card }) => (
          <li key={name} className="deck-tile" title={card ? `${card.name}, art by ${card.artist}` : undefined}>
            <span className="deck-tile-art">{card && <img src={art(card.id)} alt={card.name} loading="lazy" />}</span>
            <span className="deck-tile-name">{name}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default DecksPage;
