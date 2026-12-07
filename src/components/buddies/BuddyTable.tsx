import { useState } from 'react';
import { Campus } from '../scenery/Campus';
import { MOOD_LINES, nextMood, type Mood } from './moods';
import { SeatedBuddy } from './SeatedBuddy';
import { TableTop } from './TableTop';
import { useTableTalk } from './useTableTalk';

const SCENE_WIDTH = 640;

type Props = {
  /** Which buddies are coming, by number. */
  buddies: number[];
  lines?: string[];
  happy?: boolean;
  /** The mood everyone starts in. Clicking a buddy changes theirs. */
  mood?: Mood;
  /** Late at night, every other buddy nods off. */
  sleepy?: boolean;
  /** How dark the campus behind them is, from 0 to 1. */
  dark?: number;
};

/** Everyone who is coming hops in and sits down at the linen-covered table. */
export function BuddyTable({ buddies, lines = [], happy, mood, sleepy, dark = 0 }: Props) {
  const [clickedMoods, setClickedMoods] = useState<Record<number, Mood | undefined>>({});
  const { talk, interrupt } = useTableTalk(lines, buddies.length);

  const gap = Math.min(128, 560 / Math.max(buddies.length, 1));
  const size = Math.min(1.1, gap / 112);
  const firstX = SCENE_WIDTH / 2 - (gap * (buddies.length - 1)) / 2;
  const seatX = (seat: number) => firstX + seat * gap;

  function moodAt(seat: number) {
    const dozing = sleepy && seat % 2 === 0 ? 'sleep' : undefined;
    return clickedMoods[buddies[seat]] ?? mood ?? dozing;
  }

  function changeMood(seat: number) {
    const next = nextMood(moodAt(seat));
    setClickedMoods(current => ({ ...current, [buddies[seat]]: next }));
    interrupt(seat, next ? MOOD_LINES[next] : 'Back to work');
  }

  return (
    <div className="table">
      <Campus dark={dark} />
      <div className="stage">
        <svg viewBox={`0 100 ${SCENE_WIDTH} 216`} role="group" aria-label="Study buddies">
          {buddies.map((number, seat) => (
            <SeatedBuddy
              key={number}
              number={number}
              seat={seat}
              x={seatX(seat)}
              size={size}
              entersFrom={seat < buddies.length / 2 ? 'left' : 'right'}
              happy={happy}
              mood={moodAt(seat)}
              onClick={() => changeMood(seat)}
            />
          ))}
          <TableTop />
        </svg>
        {talk && talk.seat < buddies.length && (
          <span
            key={`${talk.seat}${talk.text}`}
            aria-hidden="true"
            className={`bubble ${bubbleSide(talk.seat, buddies.length)}`}
            style={{ left: `${(seatX(talk.seat) / SCENE_WIDTH) * 100}%` }}
          >
            {talk.text}
          </span>
        )}
      </div>
    </div>
  );
}

/** Bubbles at either end lean inward so they stay on small screens. */
function bubbleSide(seat: number, seats: number) {
  if (seats < 2) return '';
  if (seat === 0) return 'start';
  return seat === seats - 1 ? 'end' : '';
}
