import type { EventItem } from '../types';

// Square venue marks in public/resources.
const VENUE_MARKS: Partial<Record<NonNullable<EventItem['place']>, string>> = {
  SideQuest: 'sidequest-mark.svg',
  Futurex: 'futurex-mark.svg',
};

// Nothing for a venue without a mark.
function VenueMark({ place, className }: { place: EventItem['place']; className: string }) {
  const mark = place && VENUE_MARKS[place];
  if (!mark) return null;
  return <img className={className} src={`${import.meta.env.BASE_URL}resources/${mark}`} alt="" />;
}

export default VenueMark;
