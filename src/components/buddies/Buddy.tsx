import { BuddyCheeks, BuddyEyes, BuddyMouth } from './BuddyFace';
import { BuddyOutfit, hasLeaf } from './BuddyOutfit';
import type { Mood } from './moods';

/** Orange, then lemon, then lime once a group has more than four people. */
const FRUITS = [
  { skin: '#F39A2E', shade: '#DD7416' },
  { skin: '#F7C948', shade: '#DFA21F' },
  { skin: '#A9C95F', shade: '#7FA33C' },
];

type Props = { number: number; happy?: boolean; mood?: Mood };

/** A study buddy: one citrus character per person, told apart by what they wear. */
export function Buddy({ number, happy }: Props) {
  return (
    <svg className="pal" viewBox="-62 -80 124 132" aria-hidden="true">
      <BuddyBody number={number} happy={happy} />
    </svg>
  );
}

/** The drawing on its own, for use inside a bigger picture. */
export function BuddyBody({ number, happy, mood }: Props) {
  const { skin, shade } = FRUITS[Math.floor(number / 4) % FRUITS.length];
  return (
    <g>
      <circle r="50" fill={shade} />
      <path d="M-50 0A50 50 0 1 1 33 37.6A58 58 0 0 1 -50 0Z" fill={skin} />
      <Shine />
      {hasLeaf(number) && <StemAndLeaf />}
      <BuddyEyes happy={happy} mood={mood} />
      <BuddyMouth mood={mood} />
      <BuddyCheeks />
      <BuddyOutfit number={number} />
    </g>
  );
}

const Shine = () => (
  <path
    d="M-35 -17A39 39 0 0 1 -18 -34"
    fill="none"
    stroke="#fff"
    strokeOpacity=".5"
    strokeWidth="6"
    strokeLinecap="round"
  />
);

const StemAndLeaf = () => (
  <>
    <path
      d="M0 -47C1 -54 3 -58 7 -62"
      stroke="#47622B"
      strokeWidth="5"
      fill="none"
      strokeLinecap="round"
    />
    <path d="M4 -55C10 -74 30 -77 44 -68C37 -53 19 -47 4 -55Z" fill="#6E9440" />
    <path d="M8 -57C18 -63 27 -66 38 -67" stroke="#47622B" strokeWidth="2" fill="none" />
  </>
);
