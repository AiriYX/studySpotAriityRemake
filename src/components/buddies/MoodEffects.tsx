import type { Mood } from './moods';

/** What floats around a buddy in each mood. */
export function MoodEffects({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'sleep':
      return <SleepyLetters />;
    case 'shake':
      return <ShakeLines />;
    case 'rush':
      return <SpeedLinesAndSweat />;
    case 'dance':
      return <MusicNotes />;
    case 'idea':
      return <LightBulb />;
  }
}

const SleepyLetters = () => (
  <g className="zzz" fill="currentColor">
    <text x="44" y="-38" fontSize="16">
      z
    </text>
    <text x="53" y="-52" fontSize="21">
      z
    </text>
    <text x="64" y="-68" fontSize="27">
      Z
    </text>
  </g>
);

const ShakeLines = () => (
  <g className="buzz" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
    <path d="M-58 -34q-8 9 0 18M-68 -40q-12 15 0 30M58 -34q8 9 0 18M68 -40q12 15 0 30" />
  </g>
);

const SpeedLinesAndSweat = () => (
  <g>
    <path
      className="dash"
      d="M-64 -26H-100M-66 -6H-118M-62 14H-96"
      stroke="#fff"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path className="sweat" d="M42 -46C34 -35 35 -28 42 -28C49 -28 50 -35 42 -46Z" fill="#4F9FD0" />
  </g>
);

const MusicNotes = () => (
  <g className="notes" fill="currentColor">
    <path d="M-58 -50v-26l20 -5v26a7 5 0 1 1 -4 -4.500v-14l-12 3v20a7 5 0 1 1 -4 -4.500Z" />
    <path d="M52 -62v-28q10 3 11 14q-4 -5 -7 -5v20a7 5 0 1 1 -4 -4.500Z" />
  </g>
);

const LightBulb = () => (
  <g transform="translate(-44 12) scale(.85)">
    <g className="bulb">
      <circle cy="-92" r="15" fill="#FFD75E" />
      <path d="M-6 -78H6V-70H-6Z" fill="#174B4C" />
      <path
        d="M0 -116V-124M-21 -108L-27 -114M21 -108L27 -114M-25 -90H-33M25 -90H33"
        stroke="#F39A2E"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </g>
  </g>
);
