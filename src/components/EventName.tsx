import { Link } from 'react-router-dom';
import type { EventItem, EventsIndexItem } from '../types';

// Square venue marks in public/resources; without one the slot stays empty, so names line up.
const VENUE_MARKS: Partial<Record<NonNullable<EventItem['place']>, string>> = {
  SideQuest: 'sidequest-mark.svg',
  Futurex: 'futurex-mark.svg',
};

function EventName({ event }: { event: Pick<EventsIndexItem, 'id' | 'name' | 'place'> }) {
  const mark = event.place && VENUE_MARKS[event.place];
  return (
    <Link className="link-btn event-name" to={`/event/${event.id}`}>
      {mark ? (
        <img className="event-mark" src={`${import.meta.env.BASE_URL}resources/${mark}`} alt="" />
      ) : (
        <span className="event-mark" />
      )}
      {event.name}
    </Link>
  );
}

export default EventName;
