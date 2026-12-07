import { Heart } from 'lucide-react';
import { useState } from 'react';

/** How full each pretend spot is, as a percentage. */
const SPOTS = [85, 30, 60];

/** Tap a pin to vote. The one with the most votes grows and turns orange. */
export function VotingDemo() {
  const [votes, setVotes] = useState([1, 2, 0]);
  const mostVotes = Math.max(...votes);
  const voteFor = (spot: number) =>
    setVotes(current => current.map((count, i) => (i === spot ? count + 1 : count)));

  return (
    <article>
      <div className="demo pins3">
        {SPOTS.map((percentFull, i) => (
          <button
            key={i}
            aria-label={`Vote for spot ${i + 1}, ${votes[i]} votes`}
            className={votes[i] === mostVotes ? 'top' : ''}
            onClick={() => voteFor(i)}
          >
            <FillingPin id={`d${i}`} percentFull={percentFull} />
            <b key={votes[i]}>
              <Heart size={16} fill="currentColor" /> {votes[i]}
            </b>
          </button>
        ))}
      </div>
      <h2>Vote on where</h2>
      <p>Type in your favorite spots, vote, and let the group’s top pick win.</p>
      <small>Tap a pin to vote.</small>
    </article>
  );
}

/** A map pin whose window fills up like a glass. */
const FillingPin = ({ id, percentFull }: { id: string; percentFull: number }) => (
  <svg className="pinart" viewBox="0 0 80 100" aria-hidden="true">
    <clipPath id={id}>
      <circle cx="40" cy="38" r="25" />
    </clipPath>
    <path d="M40 98C16 68 6 54 6 38A34 34 0 0 1 74 38C74 54 64 68 40 98Z" />
    <circle cx="40" cy="38" r="25" fill="#FFFBEF" />
    <rect
      clipPath={`url(#${id})`}
      x="10"
      y={63 - percentFull / 2}
      width="60"
      height="60"
      fill="#8FB9BF"
    />
  </svg>
);
