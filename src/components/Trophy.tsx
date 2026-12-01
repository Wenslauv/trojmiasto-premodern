// Number of first or second places.
function Trophy({ place, count }: { place: 1 | 2; count: number }) {
  return (
    <span className="trophy" title={`${place === 1 ? '1st' : '2nd'} place: ${count}`}>
      <span className={`trophy-mark trophy-mark-${place}`}>{place}</span>×{count}
    </span>
  );
}

export default Trophy;
