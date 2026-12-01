import { formatPercent, formatRecord, getPlayersList } from '../lib/data';
import { bestWinrate, matchesCount, mostTrophies, trophyScore } from '../lib/leaders';
import { colorSortKey } from '../lib/sort';
import { useTitle } from '../lib/useTitle';
import DeckLink from '../components/DeckLink';
import FactCard from '../components/FactCard';
import ManaPips from '../components/ManaPips';
import PlayerLink from '../components/PlayerLink';
import SortableTable, { type ColumnDef } from '../components/SortableTable';
import { ErrorMessage, Loading } from '../components/Status';
import Trophies from '../components/Trophies';
import WinrateBadge from '../components/WinrateBadge';
import { useData } from '../lib/useData';
import type { PlayerListItem } from '../types';

type Column = 'name' | 'events' | 'trophies' | 'match' | 'winrate' | 'deck' | 'colors';

function FavoriteDeckCell({ deck }: { deck: PlayerListItem['favoriteDeck'] }) {
  if (!deck) return <span className="muted">—</span>;
  return (
    <>
      <DeckLink deck={deck} /> <span className="muted">×{deck.played}</span>
    </>
  );
}

const COLUMNS: ColumnDef<PlayerListItem, Column>[] = [
  { key: 'name', label: 'Player', firstDirection: 'asc', value: (p) => p.name, cell: (p) => <PlayerLink id={p.id} name={p.name} /> },
  { key: 'events', label: 'Events', firstDirection: 'desc', value: (p) => p.eventsCount, cell: (p) => p.eventsCount },
  {
    key: 'trophies',
    label: 'Trophies',
    firstDirection: 'desc',
    value: trophyScore,
    cell: (p) => <Trophies golds={p.golds} silvers={p.silvers} />,
  },
  { key: 'match', label: 'Match', firstDirection: 'desc', value: matchesCount, cell: (p) => formatRecord(p.match) },
  {
    key: 'winrate',
    label: 'Winrate',
    firstDirection: 'desc',
    value: (p) => p.matchWinPercent,
    cell: (p) => <WinrateBadge value={p.matchWinPercent} />,
  },
  {
    key: 'deck',
    label: 'Favorite Deck',
    firstDirection: 'asc',
    value: (p) => p.favoriteDeck?.name ?? null,
    cell: (p) => <FavoriteDeckCell deck={p.favoriteDeck} />,
  },
  {
    key: 'colors',
    label: 'Colors',
    firstDirection: 'asc',
    value: (p) => colorSortKey(p.favoriteDeck?.colors ?? ''),
    cell: (p) => <ManaPips colors={p.favoriteDeck?.colors ?? ''} />,
  },
];

// players.json already comes ordered by events, then winrate, then name; that order matches
// "Events, descending" and breaks ties for every other column.
const DEFAULT_SORT = { column: 'events', direction: 'desc' } as const;

function Leaders({ players }: { players: PlayerListItem[] }) {
  const trophies = mostTrophies(players);
  const winrate = bestWinrate(players);

  return (
    <div className="fact-cards list-facts">
      <FactCard label="Players" note={`${players.filter((p) => p.eventsCount > 1).length} played more than once`}>
        {players.length}
      </FactCard>
      {trophies && (
        <FactCard label="Most trophies" note={<Trophies golds={trophies.golds} silvers={trophies.silvers} />}>
          <PlayerLink id={trophies.id} name={trophies.name} />
        </FactCard>
      )}
      {winrate && (
        <FactCard label="Best winrate" note={`${formatPercent(winrate.matchWinPercent)} (${formatRecord(winrate.match)})`}>
          <PlayerLink id={winrate.id} name={winrate.name} />
        </FactCard>
      )}
    </div>
  );
}

function PlayersPage() {
  useTitle('Players');
  const state = useData(getPlayersList, []);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorMessage message={state.error} />;

  return (
    <section>
      <h2>Players</h2>
      <Leaders players={state.data} />
      <SortableTable columns={COLUMNS} rows={state.data} defaultSort={DEFAULT_SORT} rowPath={(player) => `/player/${player.id}`} />
    </section>
  );
}

export default PlayersPage;
