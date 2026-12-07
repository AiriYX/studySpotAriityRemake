import { useState } from 'react';
import { OrangeFace } from '../../components/buddies/OrangeFace';

const FRIENDS = 4;
/** A tiny five-day week. Each block starts and lasts some number of rows out of five. */
const DAYS = [
  { start: 2, rows: 3 },
  { start: 1, rows: 2 },
  { start: 0, rows: 5 },
  { start: 3, rows: 2 },
  { start: 1, rows: 3 },
];
const MATCHING_DAY = 2;

/** Tap to add friends. Once all four are in, one day turns orange. */
export function CalendarDemo() {
  const [friends, setFriends] = useState(2);
  const everyoneIsIn = friends === FRIENDS;

  return (
    <article>
      <button
        className="demo weeks"
        aria-label="Try it: add a friend’s hours"
        onClick={() => setFriends((friends % FRIENDS) + 1)}
      >
        {DAYS.map(({ start, rows }, day) => {
          const isMatch = everyoneIsIn && day === MATCHING_DAY;
          return (
            <i key={day}>
              {day <= friends && (
                <b
                  className={isMatch ? 'all' : ''}
                  style={{ top: `${start * 20}%`, height: `${rows * 20}%` }}
                >
                  {isMatch && <OrangeFace />}
                </b>
              )}
            </i>
          );
        })}
      </button>
      <h2>Mark when you’re free</h2>
      <p>Import your classes or drag over your hours. Orange means everyone can make it.</p>
      <small>
        {everyoneIsIn ? 'All four are in!' : `${friends} of ${FRIENDS} friends in. Tap to add one.`}
      </small>
    </article>
  );
}
