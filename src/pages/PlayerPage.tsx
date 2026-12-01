import { useParams } from 'react-router-dom';
import { formatDate, formatPercent, formatRecord, getPlayerById } from '../lib/data';
import { useTitle } from '../lib/useTitle';
import { trophyRow } from '../lib/trophyRow';
import DeckLink from '../components/DeckLink';
import EventName from '../components/EventName';
import FactCard from '../components/FactCard';
import ManaPips from '../components/ManaPips';
import PageHead from '../components/PageHead';
import { ErrorMessage, Loading } from '../components/Status';
import Trophies from '../components/Trophies';
import WinrateBadge from '../components/WinrateBadge';
import { useData } from '../lib/useData';

function PlayerPage() {
  const { id } = useParams();
  const state = useData(() => (id ? getPlayerById(id) : Promise.resolve(undefined)), [id]);

  useTitle(state.status === 'ready' ? state.data?.name : undefined);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorMessage message={state.error} />;
  const player = state.data;
  if (!player) return <ErrorMessage message="Player not found" back={{ to: '/players', label: 'All players' }} />;

  const { favoriteDeck, deckStats, events } = player;

  return (
    <section>
      <PageHead card={player.card} title={player.name}>
        <FactCard label="Events">{events.length}</FactCard>
        <FactCard label="Matches" note={`${formatPercent(player.matchWinPercent)} winrate`}>
          {formatRecord(player.match)}
        </FactCard>
        {player.golds + player.silvers > 0 && (
          <FactCard label="Trophies">
            <Trophies golds={player.golds} silvers={player.silvers} />
          </FactCard>
        )}
        {favoriteDeck && (
          <FactCard
            label={deckStats.length > 1 ? 'Favorite deck' : 'Deck'}
            note={deckStats.length > 1 && `played ${favoriteDeck.played} of ${events.length}`}
          >
            <DeckLink deck={favoriteDeck} /> <ManaPips colors={favoriteDeck.colors} />
          </FactCard>
        )}
        <FactCard label="Last played">{formatDate(events[0].date)}</FactCard>
      </PageHead>

      {deckStats.length > 1 && (
        <>
          <h3>Decks</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Deck Name</th>
                  <th>Deck Colors</th>
                  <th>Played</th>
                  <th>Best Place</th>
                  <th>Match</th>
                  <th>Winrate</th>
                </tr>
              </thead>
              <tbody>
                {deckStats.map(({ deck, played, bestRank, match, matchWinPercent }) => (
                  <tr key={deck.name}>
                    <td>
                      <DeckLink deck={deck} />
                    </td>
                    <td>
                      <ManaPips colors={deck.colors} />
                    </td>
                    <td>{played}</td>
                    <td>{bestRank}</td>
                    <td>{formatRecord(match)}</td>
                    <td>
                      <WinrateBadge value={matchWinPercent} />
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
              <th>Deck Name</th>
              <th>Deck Colors</th>
              <th>Points</th>
              <th>Place</th>
              <th>Match</th>
            </tr>
          </thead>
          <tbody>
            {events.map((row) => (
              <tr key={`${row.eventId}-${row.date}`} className={trophyRow(row.rank)}>
                <td>
                  <EventName event={{ id: row.eventId, name: row.eventName, place: row.place }} />
                </td>
                <td>{formatDate(row.date)}</td>
                <td>
                  <DeckLink deck={row.deck} />
                </td>
                <td>
                  <ManaPips colors={row.deck.colors} />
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

export default PlayerPage;
