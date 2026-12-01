import { formatDate, getEventsIndex } from '../lib/data';
import { colorSortKey } from '../lib/sort';
import { useTitle } from '../lib/useTitle';
import DeckLink from '../components/DeckLink';
import EventName from '../components/EventName';
import FactCard from '../components/FactCard';
import ManaPips from '../components/ManaPips';
import PlayerLink from '../components/PlayerLink';
import SortableTable, { type ColumnDef } from '../components/SortableTable';
import { ErrorMessage, Loading } from '../components/Status';
import { useData } from '../lib/useData';
import type { EventsIndexItem } from '../types';

type Column = 'event' | 'date' | 'players' | 'winner' | 'deck' | 'colors';

const COLUMNS: ColumnDef<EventsIndexItem, Column>[] = [
  { key: 'event', label: 'Event', firstDirection: 'asc', value: (e) => e.name, cell: (e) => <EventName event={e} /> },
  { key: 'date', label: 'Date', firstDirection: 'desc', value: (e) => e.date, cell: (e) => formatDate(e.date) },
  { key: 'players', label: 'Players', firstDirection: 'desc', value: (e) => e.playersCount, cell: (e) => e.playersCount },
  {
    key: 'winner',
    label: 'Winner',
    firstDirection: 'asc',
    value: (e) => e.winner.playerName,
    cell: ({ winner }) => <PlayerLink id={winner.playerId} name={winner.playerName} />,
  },
  {
    key: 'deck',
    label: 'Deck Name',
    firstDirection: 'asc',
    value: (e) => e.winner.deck.name,
    cell: (e) => <DeckLink deck={e.winner.deck} />,
  },
  {
    key: 'colors',
    label: 'Deck Colors',
    firstDirection: 'asc',
    value: (e) => colorSortKey(e.winner.deck.colors),
    cell: (e) => <ManaPips colors={e.winner.deck.colors} />,
  },
];

// events-index.json already comes newest first.
const DEFAULT_SORT = { column: 'date', direction: 'desc' } as const;

function EventsFacts({ events }: { events: EventsIndexItem[] }) {
  if (events.length === 0) return null;
  const players = events.reduce((sum, event) => sum + event.playersCount, 0);
  return (
    <div className="fact-cards list-facts">
      <FactCard label="Events" note={`since ${formatDate(events[events.length - 1].date)}`}>
        {events.length}
      </FactCard>
      <FactCard label="Players per event" note="on average">
        {(players / events.length).toFixed(1)}
      </FactCard>
    </div>
  );
}

function EventsPage() {
  useTitle('Events');
  const state = useData(getEventsIndex, []);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorMessage message={state.error} />;

  return (
    <section>
      <h2>Events</h2>
      <EventsFacts events={state.data} />
      <SortableTable columns={COLUMNS} rows={state.data} defaultSort={DEFAULT_SORT} rowPath={(event) => `/event/${event.id}`} />
    </section>
  );
}

export default EventsPage;
