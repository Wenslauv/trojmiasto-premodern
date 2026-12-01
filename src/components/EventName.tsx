import { Link } from 'react-router-dom';
import type { EventsIndexItem } from '../types';
import VenueMark from './VenueMark';

// Without a venue mark its slot stays empty, so names line up.
function EventName({ event }: { event: Pick<EventsIndexItem, 'id' | 'name' | 'place'> }) {
  return (
    <Link className="link-btn event-name" to={`/event/${event.id}`}>
      <span className="event-mark">
        <VenueMark place={event.place} className="event-mark-image" />
      </span>
      {event.name}
    </Link>
  );
}

export default EventName;
