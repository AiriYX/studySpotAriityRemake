const SEGMENTS = 10;
const SEGMENT_ANGLE = (Math.PI * 2) / SEGMENTS;
const SEGMENT_GAP = 0.05;

const pointAt = (radius: number, angle: number) =>
  `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`;

/** One wedge, counting clockwise from the top. */
function segmentPath(i: number) {
  const start = -Math.PI / 2 + i * SEGMENT_ANGLE + SEGMENT_GAP;
  const end = start + SEGMENT_ANGLE - SEGMENT_GAP * 2;
  const tip = pointAt(7, (start + end) / 2);
  return `M${tip}L${pointAt(40, start)}A40 40 0 0 1 ${pointAt(40, end)}Z`;
}

/** A clementine slice. `left` is how much is uneaten, from 0 to 10 segments. */
export const OrangeSlice = ({ left = SEGMENTS }: { left?: number }) => (
  <svg className="slice" viewBox="-50 -50 100 100" aria-hidden="true">
    <circle r="49" fill="#E9801A" />
    <circle r="44.5" fill="#FFF3D6" />
    {Array.from({ length: SEGMENTS }, (_, i) => (
      <path
        key={i}
        className={i < SEGMENTS - left ? 'eaten' : ''}
        d={segmentPath(i)}
        fill="#FFB04A"
        stroke="#FFB04A"
        strokeWidth="2.500"
        strokeLinejoin="round"
      />
    ))}
  </svg>
);
