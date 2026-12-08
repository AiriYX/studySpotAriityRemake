const OUTFITS = ['leaf', 'headphones', 'hat', 'glasses'] as const;
const outfitOf = (number: number) => OUTFITS[number % OUTFITS.length];

/** Everyone has a leaf except the one whose hat covers it. */
export const hasLeaf = (number: number) => outfitOf(number) !== 'hat';

export function BuddyOutfit({ number }: { number: number }) {
  switch (outfitOf(number)) {
    case 'headphones':
      return <Headphones />;
    case 'hat':
      return <WinterHat />;
    case 'glasses':
      return <Glasses />;
    default:
      return null;
  }
}

const Headphones = () => (
  <g>
    <path d="M-47 -6A47 47 0 0 1 47 -6" fill="none" stroke="#37868A" strokeWidth="7" />
    <rect x="-58" y="-14" width="16" height="30" rx="8" fill="#37868A" />
    <rect x="42" y="-14" width="16" height="30" rx="8" fill="#37868A" />
  </g>
);

const WinterHat = () => (
  <g>
    <path d="M-46 -22C-44 -66 44 -66 46 -22Z" fill="#8FC3E6" />
    <rect className="hat-trim" x="-50" y="-30" width="100" height="15" rx="7.5" fill="#FFFBEF" />
    <circle className="hat-trim" cy="-60" r="10" fill="#FFFBEF" />
  </g>
);

const Glasses = () => (
  <g fill="#ffffff40" stroke="#174B4C" strokeWidth="4">
    <circle cx="-16" cy="-3" r="13" />
    <circle cx="16" cy="-3" r="13" />
    <path d="M-3 -4Q0 -7 3 -4M-29 -5L-45 -9M29 -5L45 -9" fill="none" />
  </g>
);
