// C is colorless (the diamond symbol).
const MANA_LETTERS = new Set(['W', 'U', 'B', 'R', 'G', 'C']);

function ManaPips({ colors }: { colors: string }) {
  if (!colors) return null;
  if (colors === '?') return <span className="mana-unknown">?</span>;

  const chars = colors.split('').filter((char) => MANA_LETTERS.has(char.toUpperCase()));
  if (chars.length === 0) return <span className="mana-unknown">{colors}</span>;

  return (
    <span className="mana-pips">
      {chars.map((char, index) => {
        const upper = char.toUpperCase();
        const isSplash = char !== upper;
        return (
          <img
            key={`${upper}-${index}`}
            className={isSplash ? 'mana-pip mana-pip-splash' : 'mana-pip'}
            src={`${import.meta.env.BASE_URL}resources/mana/${upper.toLowerCase()}.svg`}
            alt={upper}
            title={isSplash ? `${upper} (splash)` : upper}
          />
        );
      })}
    </span>
  );
}

export default ManaPips;
