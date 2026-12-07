const PIECE_COUNT = 36;
const COLORS = ['#F39A2E', '#6E9440', '#FFFBEF', '#174B4C'];

function pieceStyle(i: number) {
  const isLeaf = i % 4 === 1;
  const isRound = i % 3 !== 0;
  return {
    left: `${(i * 37) % 100}%`,
    animationDelay: `${((i * 13) % 12) / 10}s`,
    animationDuration: `${2.6 + ((i * 7) % 10) / 6}s`,
    background: COLORS[i % COLORS.length],
    borderRadius: isLeaf ? '0 100% 0 100%' : isRound ? '50%' : '3px',
  };
}

/** A one-off shower of leaves and orange. */
export const Confetti = () => (
  <div className="confetti" aria-hidden="true">
    {Array.from({ length: PIECE_COUNT }, (_, i) => (
      <i key={i} style={pieceStyle(i)} />
    ))}
  </div>
);
