import { Link, useParams } from 'react-router-dom';
import { formatDate, formatRecord, getEventById } from '../lib/data';
import { useTitle } from '../lib/useTitle';
import DeckLink from '../components/DeckLink';
import ManaPips from '../components/ManaPips';
import { ErrorMessage, Loading } from '../components/Status';
import { useData } from '../lib/useData';

function EventPage() {
  const { id } = useParams();
  const state = useData(() => (id ? getEventById(id) : Promise.resolve(undefined)), [id]);

  useTitle(state.status === 'ready' ? state.data && `${state.data.name}, ${formatDate(state.data.date)}` : undefined);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorMessage message={state.error} />;
  const eventData = state.data;
  if (!eventData) return <ErrorMessage message="Event not found" back={{ to: '/events', label: 'All events' }} />;

  return (
    <section>
      <h2>{eventData.name}</h2>
      <div className="facts">
        <p>Date: {formatDate(eventData.date)}</p>
        <p>Players: {eventData.standings.length}</p>
        <p>Location: {eventData.location}</p>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Place</th>
              <th>Name</th>
              <th>Points</th>
              <th>Matches</th>
              <th>Deck Name</th>
              <th>Deck Colors</th>
            </tr>
          </thead>
          <tbody>
            {eventData.standings.map((row) => (
              <tr key={row.playerId}>
                <td>{row.rank}</td>
                <td>
                  <Link className="link-btn" to={`/player/${row.playerId}`}>
                    {row.playerName}
                  </Link>
                </td>
                <td>{row.points}</td>
                <td>{formatRecord(row.match)}</td>
                <td>
                  <DeckLink deck={row.deck} />
                </td>
                <td>
                  <ManaPips colors={row.deck.colors} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default EventPage;
