import type { ReactNode } from 'react';

// Card with one fact; goes into <div className="fact-cards">.
function FactCard({ label, note, children }: { label: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div className="fact-card">
      <span className="fact-card-label">{label}</span>
      <span className="fact-card-value">{children}</span>
      {note && <span className="fact-card-note">{note}</span>}
    </div>
  );
}

export default FactCard;
