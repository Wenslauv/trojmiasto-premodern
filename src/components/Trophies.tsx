import type { ReactNode } from 'react';

function Trophy({ place, count }: { place: 1 | 2; count: number }) {
  return (
    <span className={`trophy trophy-${place}`} title={`${place === 1 ? '1st' : '2nd'} place: ${count}`}>
      <span className={`trophy-mark trophy-mark-${place}`}>{place}</span>×{count}
    </span>
  );
}

// Numbers of first and second places; nothing when there are none.
function Trophies({ golds, silvers = 0 }: { golds: number; silvers?: number }): ReactNode {
  if (golds + silvers === 0) return null;
  return (
    <span className="trophies">
      {golds > 0 && <Trophy place={1} count={golds} />}
      {silvers > 0 && <Trophy place={2} count={silvers} />}
    </span>
  );
}

export default Trophies;
