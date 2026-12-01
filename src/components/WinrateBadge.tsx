import { formatPercent } from '../lib/format';

function tone(value: number): string {
  if (value > 55) return 'winrates-good';
  if (value < 45) return 'winrates-bad';
  return 'winrates-neutral';
}

function WinrateBadge({ value }: { value: number }) {
  return <span className={`winrate-badge ${tone(value)}`}>{formatPercent(value)}</span>;
}

export default WinrateBadge;
