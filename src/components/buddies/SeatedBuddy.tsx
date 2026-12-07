import type { KeyboardEvent } from 'react';
import { BuddyBody } from './Buddy';
import { MoodEffects } from './MoodEffects';
import { MOOD_LABELS, type Mood } from './moods';

type Props = {
  number: number;
  seat: number;
  x: number;
  size: number;
  entersFrom: 'left' | 'right';
  happy?: boolean;
  mood?: Mood;
  onClick: () => void;
};

/** A buddy at the table. The nested groups each carry one animation: walk, hop, bob, then mood. */
export function SeatedBuddy({ number, seat, x, size, entersFrom, happy, mood, onClick }: Props) {
  const enterDelay = { animationDelay: `${seat * 0.28}s` };
  const bobDelay = { animationDelay: `${2 + seat * 0.35}s` };

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onClick();
  }

  return (
    <g transform={`translate(${x} ${250 - 42 * size})`}>
      <g className={`walk ${entersFrom}`} style={enterDelay}>
        <g className="hop" style={enterDelay}>
          <g className="bob" style={bobDelay}>
            <g transform={`scale(${size})`}>
              <g
                className={`buddy ${mood ?? ''}`}
                role="button"
                tabIndex={0}
                aria-label={`Buddy ${seat + 1}${mood ? `, ${MOOD_LABELS[mood]}` : ''}`}
                onMouseDown={event => event.preventDefault()} // no focus ring on click
                onClick={onClick}
                onKeyDown={onKeyDown}
              >
                <g className="act">
                  <BuddyBody number={number} happy={happy} mood={mood} />
                  {mood && <MoodEffects mood={mood} />}
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}
