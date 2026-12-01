import { useMemo, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatPercent, formatRecord, getPlayersList } from '../lib/data';
import { bestWinrate, matchesCount, mostTrophies, trophyScore } from '../lib/leaders';
import DeckLink from '../components/DeckLink';
import FactCard from '../components/FactCard';
import ManaPips from '../components/ManaPips';
import SortableHeader from '../components/SortableHeader';
import { rowClick } from '../lib/rowClick';
import { colorSortKey, sortRows, type SortDirection, type SortValue } from '../lib/sort';
import { useTableSort } from '../lib/useTableSort';
import { useTitle } from '../lib/useTitle';
import { ErrorMessage, Loading } from '../components/Status';
import Trophies from '../components/Trophies';
import WinrateBadge from '../components/WinrateBadge';
import { useData } from '../lib/useData';
import type { PlayerListItem } from '../types';

type Column = 'name' | 'events' | 'trophies' | 'match' | 'winrate' | 'deck' | 'colors';

type ColumnDef = {
  key: Column;
  label: string;
  // Direction of the first click on the header; the second click reverses it.
  firstDirection: SortDirection;
  value: (player: PlayerListItem) => SortValue;
  cell: (player: PlayerListItem) => ReactNode;
};

function PlayerLink({ player }: { player: PlayerListItem }) {
  return (
    <Link className="link-btn" to={`/player/${player.id}`}>
      {player.name}
    </Link>
  );
}

function FavoriteDeckCell({ deck }: { deck: PlayerListItem['favoriteDeck'] }) {
  if (!deck) return <span className="muted">—</span>;
  return (
    <>
      <DeckLink deck={deck} /> <span className="muted">×{deck.played}</span>
    </>
  );
}

// Columns in display order: header and cell come from the same entry, so reordering is one move here.
const COLUMNS: ColumnDef[] = [
  { key: 'name', label: 'Player', firstDirection: 'asc', value: (p) => p.name, cell: (p) => <PlayerLink player={p} /> },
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

const FIRST_DIRECTION = Object.fromEntries(COLUMNS.map((c) => [c.key, c.firstDirection])) as Record<Column, SortDirection>;

// players.json already comes ordered by events, then winrate, then name; that order matches
// "Events, descending" and breaks ties for every other column.
const DEFAULT_SORT = { column: 'events', direction: 'desc' } as const;

function Leaders({ players }: { players: PlayerListItem[] }) {
  const trophies = mostTrophies(players);
  const winrate = bestWinrate(players);

  return (
    <div className="fact-cards players-leaders">
      <FactCard label="Players" note={`${players.filter((p) => p.eventsCount > 1).length} played more than once`}>
        {players.length}
      </FactCard>
      {trophies && (
        <FactCard label="Most trophies" note={<Trophies golds={trophies.golds} silvers={trophies.silvers} />}>
          <PlayerLink player={trophies} />
        </FactCard>
      )}
      {winrate && (
        <FactCard label="Best winrate" note={`${formatPercent(winrate.matchWinPercent)} (${formatRecord(winrate.match)})`}>
          <PlayerLink player={winrate} />
        </FactCard>
      )}
    </div>
  );
}

function PlayersPage() {
  useTitle('Players');
  const state = useData(getPlayersList, []);
  const navigate = useNavigate();
  const { sort, toggle } = useTableSort<Column>(FIRST_DIRECTION, DEFAULT_SORT);

  const players = state.status === 'ready' ? state.data : null;
  const sorted = useMemo(() => {
    if (!players) return [];
    const column = COLUMNS.find((c) => c.key === sort.column) ?? COLUMNS[0];
    return sortRows(players, column.value, sort.direction);
  }, [players, sort.column, sort.direction]);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorMessage message={state.error} />;

  return (
    <section>
      <h2>Players</h2>
      <Leaders players={state.data} />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <SortableHeader key={column.key} column={column.key} label={column.label} sort={sort} onSort={toggle} />
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((player) => (
              <tr key={player.id} className="clickable-row" onClick={rowClick(() => navigate(`/player/${player.id}`))}>
                {COLUMNS.map((column) => (
                  <td key={column.key}>{column.cell(player)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default PlayersPage;
