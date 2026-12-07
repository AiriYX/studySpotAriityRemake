import type { Mood } from './moods';

const INK = '#173B3C';
const line = {
  fill: 'none',
  stroke: INK,
  strokeWidth: 4.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export function BuddyEyes({ happy, mood }: { happy?: boolean; mood?: Mood }) {
  return (
    <g className="eyes" fill={INK}>
      <EyeShapes happy={happy} mood={mood} />
    </g>
  );
}

function EyeShapes({ happy, mood }: { happy?: boolean; mood?: Mood }) {
  if (mood === 'sleep') return <path d="M-23 -4Q-16 4 -9 -4M9 -4Q16 4 23 -4" {...line} />;
  if (mood === 'rush') return <path d="M-22 -11L-10 -4L-22 3M22 -11L10 -4L22 3" {...line} />;
  if (mood === 'shake') return <StaringEyes />;
  if (happy || mood === 'dance') {
    return <path d="M-23 -1Q-16 -10 -9 -1M9 -1Q16 -10 23 -1" {...line} />;
  }
  return <RoundEyes size={mood === 'idea' ? 7.5 : 5.5} />;
}

const StaringEyes = () =>
  [-16, 16].map(x => (
    <g key={x}>
      <circle cx={x} cy="-4" r="10" fill="#fff" stroke={INK} strokeWidth="3" />
      <circle cx={x} cy="-4" r="3" fill={INK} />
    </g>
  ));

const RoundEyes = ({ size }: { size: number }) => (
  <>
    <circle cx="-16" cy="-3" r={size} />
    <circle cx="16" cy="-3" r={size} />
    <circle cx="-14" cy="-5" r={size / 3} fill="#fff" />
    <circle cx="18" cy="-5" r={size / 3} fill="#fff" />
  </>
);

export function BuddyMouth({ mood }: { mood?: Mood }) {
  switch (mood) {
    case 'sleep':
      return <ellipse cy="13" rx={4.5} ry={4.5} fill={INK} />;
    case 'rush':
      return <ellipse cy="13" rx={8} ry={6} fill={INK} />;
    case 'dance':
    case 'idea':
      return <path d="M-10 8H10Q8 21 0 21Q-8 21 -10 8Z" fill={INK} />;
    case 'shake':
      return <path d="M-11 17L-6 12L-1 17L4 12L9 17" {...line} strokeWidth="3.5" />;
    default:
      return <path d="M-7 8Q0 16 7 8" {...line} strokeWidth="3.5" />;
  }
}

export const BuddyCheeks = () => (
  <>
    <ellipse cx="-28" cy="9" rx="7" ry="4.5" fill="#D7520A" opacity=".45" />
    <ellipse cx="28" cy="9" rx="7" ry="4.5" fill="#D7520A" opacity=".45" />
  </>
);
