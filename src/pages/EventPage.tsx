import { Link, useParams } from 'react-router-dom';
import { formatDate, formatRecord, getEventById } from '../lib/data';
import { trophyRow } from '../lib/trophyRow';
import { useTitle } from '../lib/useTitle';
import DeckLink from '../components/DeckLink';
import FactCard from '../components/FactCard';
import ManaPips from '../components/ManaPips';
import PageHead from '../components/PageHead';
import PlayerLink from '../components/PlayerLink';
import { ErrorMessage, Loading } from '../components/Status';
import VenueMark from '../components/VenueMark';
import { useData } from '../lib/useData';
import type { EventLink } from '../types';

function NeighbourLink({ event, label }: { event: EventLink; label: string }) {
  return (
    <Link className="link-btn" to={`/event/${event.id}`} title={event.name}>
      {label}
    </Link>
  );
}

function EventPage() {
  const { id } = useParams();
  const state = useData(() => (id ? getEventById(id) : Promise.resolve(undefined)), [id]);
  useTitle(state.status === 'ready' ? state.data && `${state.data.name}, ${formatDate(state.data.date)}` : undefined);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorMessage message={state.error} />;
  const event = state.data;
  if (!event) return <ErrorMessage message="Event not found" back={{ to: '/events', label: 'All events' }} />;

  const { winner, previous, next } = event;

  return (
    <section>
      <PageHead
        card={event.card}
        title={
          <>
            <VenueMark place={event.place} className="page-head-mark" />
            {event.name}
          </>
        }
      >
        <FactCard label="Date">{formatDate(event.date)}</FactCard>
        <FactCard label="Place" note={event.place && event.location}>
          {event.place ?? event.location}
        </FactCard>
        <FactCard label="Players">{event.standings.length}</FactCard>
        <FactCard
          label="Winner"
          note={
            <span className="fact-card-deck">
              <DeckLink deck={winner.deck} /> <ManaPips colors={winner.deck.colors} />
            </span>
          }
        >
          <PlayerLink id={winner.playerId} name={winner.playerName} />
        </FactCard>
      </PageHead>

      <div className="section-head">
        <h3>Standings</h3>
        <span className="section-head-links">
          {previous && <NeighbourLink event={previous} label={`← ${formatDate(previous.date)}`} />}
          {next && <NeighbourLink event={next} label={`${formatDate(next.date)} →`} />}
        </span>
      </div>
      <div className="table-wrap trophy-table">
        <table>
          <thead>
            <tr>
              <th>Place</th>
              <th>Player</th>
              <th>Deck Name</th>
              <th>Deck Colors</th>
              <th>Points</th>
              <th>Match</th>
            </tr>
          </thead>
          <tbody>
            {event.standings.map((row) => (
              <tr key={row.playerId} className={trophyRow(row.rank)}>
                <td>{row.rank}</td>
                <td>
                  <PlayerLink id={row.playerId} name={row.playerName} />
                </td>
                <td>
                  <DeckLink deck={row.deck} />
                </td>
                <td>
                  <ManaPips colors={row.deck.colors} />
                </td>
                <td>{row.points}</td>
                <td>{formatRecord(row.match)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default EventPage;
