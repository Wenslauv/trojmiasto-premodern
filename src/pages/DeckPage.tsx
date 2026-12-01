import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { cardArt } from '../lib/cardArt';
import { formatDate, formatRecord, getDeckById } from '../lib/data';
import { trophyRow } from '../lib/trophyRow';
import EventName from '../components/EventName';
import ManaPips from '../components/ManaPips';
import { ErrorMessage, Loading } from '../components/Status';
import Trophy from '../components/Trophy';
import WinrateBadge from '../components/WinrateBadge';
import { useData } from '../lib/useData';

function Fact({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div className="deck-fact">
      <span className="deck-fact-label">{label}</span>
      <span className="deck-fact-value">{children}</span>
      {note && <span className="deck-fact-note">{note}</span>}
    </div>
  );
}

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

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorMessage message={state.error} />;
  const deck = state.data;
  if (!deck) return <ErrorMessage message="Deck not found" />;

  const { card, pilots, results } = deck;

  return (
    <section>
      <div className={card ? 'deck-head deck-head-with-art' : 'deck-head'}>
        {card && (
          <figure className="deck-head-figure">
            <div className="deck-head-art">
              <img src={cardArt(card.id)} alt={card.name} />
            </div>
            <figcaption>
              {card.name}, art by {card.artist}
            </figcaption>
          </figure>
        )}
        <div>
          <h2 className="deck-head-name">
            {deck.name} <ManaPips colors={deck.colors} />
          </h2>
          <div className="deck-facts">
            <Fact label="Played" note={`${deck.playedPercent.toFixed(1)}% of all decks`}>
              {deck.played}
            </Fact>
            <Fact label="Matches" note={`${deck.matchWinPercent.toFixed(2)}% winrate`}>
              {formatRecord(deck.match)}
            </Fact>
            {pilots.length > 1 ? (
              <Fact label="Pilots">{pilots.length}</Fact>
            ) : (
              <Fact label="Pilot">
                <PlayerLink player={pilots[0]} />
              </Fact>
            )}
            {deck.golds + deck.silvers > 0 && (
              <Fact label="Trophies">
                {deck.golds > 0 && <Trophy place={1} count={deck.golds} />}
                {deck.silvers > 0 && <Trophy place={2} count={deck.silvers} />}
              </Fact>
            )}
            <Fact label="Last played">{formatDate(results[0].date)}</Fact>
          </div>
        </div>
      </div>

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
      <div className="table-wrap trophy-table deck-results">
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
