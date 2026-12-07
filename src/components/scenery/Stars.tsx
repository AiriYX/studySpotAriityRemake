const STAR_COUNT = 46;

/** Scattered by multiplying rather than at random, so the stars stay put between redraws. */
const starStyle = (i: number) => ({
  left: `${(i * 61.8) % 100}%`,
  top: `${(i * 37.3) % 74}%`,
  scale: `${0.5 + (i % 5) / 4}`,
  animationDelay: `${-(i % 7) * 0.6}s`,
});

export function Stars({ dark }: { dark: number }) {
  if (dark < 0.05) return null;
  return (
    <div className="stars" style={{ opacity: dark }} aria-hidden="true">
      {Array.from({ length: STAR_COUNT }, (_, i) => (
        <i key={i} style={starStyle(i)} />
      ))}
    </div>
  );
}
