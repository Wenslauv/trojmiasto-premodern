import { useParams } from 'react-router-dom';
import { formatDate, formatRecord, getPlayerById, matchWinPercent } from '../lib/data';
import { trophyRow } from '../lib/trophyRow';
import DeckLink from '../components/DeckLink';
import EventName from '../components/EventName';
import ManaPips from '../components/ManaPips';
import { ErrorMessage, Loading } from '../components/Status';
import WinrateBadge from '../components/WinrateBadge';
import { useData } from '../lib/useData';

function formatRecordTotal(record: { wins: number; losses: number; draws: number }): string {
  return `total ${record.wins + record.losses + record.draws}`;
}

function PlayerPage() {
  const { id } = useParams();
  const state = useData(() => (id ? getPlayerById(id) : Promise.resolve(undefined)), [id]);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorMessage message={state.error} />;
  const player = state.data;
  if (!player) return <ErrorMessage message="Player not found" />;

  return (
    <section>
      <h2>{player.name}</h2>
      <div className="facts">
        <p>
          Overall winrate: <strong>{matchWinPercent(player.match).toFixed(2)}%</strong> ({formatRecord(player.match)})
        </p>
        <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          Favorite deck:{' '}
          {player.favoriteDeck ? (
            <>
              <strong>{player.favoriteDeck.name}</strong>
              <ManaPips colors={player.favoriteDeck.colors} />
            </>
          ) : (
            <strong>Unknown</strong>
          )}
        </p>
      </div>
      <div className="table-wrap trophy-table player-events">
        <table>
          <thead>
            <tr>
              <th>Event</th>
              <th>Date</th>
              <th>Points</th>
              <th>Place</th>
              <th>Deck Colors</th>
              <th>Deck Name</th>
              <th>Match</th>
            </tr>
          </thead>
          <tbody>
            {player.events.map((row) => (
              <tr key={`${row.eventId}-${row.date}`} className={trophyRow(row.rank)}>
                <td>
                  <EventName event={{ id: row.eventId, name: row.eventName, place: row.place }} />
                </td>
                <td>{formatDate(row.date)}</td>
                <td>{row.points}</td>
                <td>{row.rankDisplay}</td>
                <td>
                  <ManaPips colors={row.deck.colors} />
                </td>
                <td>
                  <DeckLink deck={row.deck} />
                </td>
                <td>{formatRecord(row.match)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Deck Performance</h3>
      <div className="deck-stats">
        {player.deckStats.map((deck) => (
          <div className="deck-stat-block" key={deck.deckName}>
            <span className="deck-stat-name">{deck.deckName}</span>
            <WinrateBadge value={deck.matchWinPercent} />
            <span className="deck-stat-record">
              {formatRecord(deck.match)} ({formatRecordTotal(deck.match)})
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default PlayerPage;
