import { useState } from 'react';
import { Buddy } from '../../components/buddies/Buddy';

/** Tap to switch between rain with an umbrella and sunshine. */
export function WeatherDemo() {
  const [isRaining, setIsRaining] = useState(true);
  return (
    <article>
      <button
        className={`demo wet ${isRaining ? '' : 'sunny'}`}
        aria-label="Try it: change the weather"
        aria-pressed={isRaining}
        onClick={() => setIsRaining(!isRaining)}
      >
        <span className={isRaining ? 'drops' : 'sun'} />
        <span className="brolly">
          {isRaining && <Umbrella />}
          <Buddy number={3} happy={!isRaining} />
        </span>
      </button>
      <h2>Beat the rain</h2>
      <p>If it’s going to pour, you’ll know early, with a dry time to switch to.</p>
      <small>{isRaining ? 'Tap to clear the sky.' : 'Tap to make it rain.'}</small>
    </article>
  );
}

const Umbrella = () => (
  <svg viewBox="0 0 160 80" aria-hidden="true">
    <path
      d="M6 76A74 74 0 0 1 154 76Q142 62 129 76Q117 62 104 76Q92 62 80 76Q68 62 56 76Q43 62 31 76Q18 62 6 76Z"
      fill="#174B4C"
    />
    <path d="M80 2V-6" stroke="#174B4C" strokeWidth="5" />
  </svg>
);
