import type { ReactNode } from 'react';

type Fact = { value: ReactNode; note?: ReactNode };

// Card with several facts side by side; goes into <div className="fact-cards">.
export function FactsCard({ label, facts }: { label: string; facts: (Fact & { key: string })[] }) {
  return (
    <div className="fact-card">
      <span className="fact-card-label">{label}</span>
      <div className="fact-card-facts">
        {facts.map(({ key, value, note }) => (
          <div key={key} className="fact-card-fact">
            <span className="fact-card-value">{value}</span>
            {note && <span className="fact-card-note">{note}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

function FactCard({ label, note, children }: { label: string; note?: ReactNode; children: ReactNode }) {
  return <FactsCard label={label} facts={[{ key: label, value: children, note }]} />;
}

export default FactCard;
