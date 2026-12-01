import { Link, useParams } from 'react-router-dom';
import { formatDate, formatPercent, formatRecord, getDeckById } from '../lib/data';
import { useTitle } from '../lib/useTitle';
import { trophyRow } from '../lib/trophyRow';
import EventName from '../components/EventName';
import FactCard from '../components/FactCard';
import ManaPips from '../components/ManaPips';
import PageHead from '../components/PageHead';
import { ErrorMessage, Loading } from '../components/Status';
import Trophies from '../components/Trophies';
import WinrateBadge from '../components/WinrateBadge';
import { useData } from '../lib/useData';

function PlayerLink({ player }: { player: { playerId: string; playerName: string } }) {
  return (
    <Link className="link-btn" to={`/player/${player.playerId}`}>
      {player.playerName}
    </Link>
  );
}

function DeckPage() {
  const { id } = useParams();
  const state = useData(() => (id ? getDeckById(id) : Promise.resolve(undefined)), [id]);

  useTitle(state.status === 'ready' ? state.data?.name : undefined);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorMessage message={state.error} />;
  const deck = state.data;
  if (!deck) return <ErrorMessage message="Deck not found" back={{ to: '/decks', label: 'All decks' }} />;

  const { pilots, results } = deck;

  return (
    <section>
      <PageHead
        card={deck.card}
        title={
          <>
            {deck.name} <ManaPips colors={deck.colors} />
          </>
        }
      >
        <FactCard label="Played" note={`${formatPercent(deck.playedPercent)} of all decks`}>
          {deck.played}
        </FactCard>
        <FactCard label="Matches" note={`${formatPercent(deck.matchWinPercent)} winrate`}>
          {formatRecord(deck.match)}
        </FactCard>
        {pilots.length > 1 ? (
          <FactCard label="Pilots">{pilots.length}</FactCard>
        ) : (
          <FactCard label="Pilot">
            <PlayerLink player={pilots[0]} />
          </FactCard>
        )}
        {deck.golds + deck.silvers > 0 && (
          <FactCard label="Trophies">
            <Trophies golds={deck.golds} silvers={deck.silvers} />
          </FactCard>
        )}
        <FactCard label="Last played">{formatDate(results[0].date)}</FactCard>
      </PageHead>

      {pilots.length > 1 && (
        <>
          <h3>Pilots</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Played</th>
                  <th>Best Place</th>
                  <th>Match</th>
                  <th>Winrate</th>
                </tr>
              </thead>
              <tbody>
                {pilots.map((pilot) => (
                  <tr key={pilot.playerId}>
                    <td>
                      <PlayerLink player={pilot} />
                    </td>
                    <td>{pilot.played}</td>
                    <td>{pilot.bestRank}</td>
                    <td>{formatRecord(pilot.match)}</td>
                    <td>
                      <WinrateBadge value={pilot.matchWinPercent} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h3>Results</h3>
      <div className="table-wrap trophy-table">
        <table>
          <thead>
            <tr>
              <th>Event</th>
              <th>Date</th>
              <th>Player</th>
              <th>Points</th>
              <th>Place</th>
              <th>Match</th>
            </tr>
          </thead>
          <tbody>
            {results.map((row) => (
              <tr key={`${row.eventId}-${row.playerId}`} className={trophyRow(row.rank)}>
                <td>
                  <EventName event={{ id: row.eventId, name: row.eventName, place: row.place }} />
                </td>
                <td>{formatDate(row.date)}</td>
                <td>
                  <PlayerLink player={row} />
                </td>
                <td>{row.points}</td>
                <td>{row.rankDisplay}</td>
                <td>{formatRecord(row.match)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default DeckPage;
