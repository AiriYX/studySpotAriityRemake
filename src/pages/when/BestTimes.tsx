import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import type { BestTime } from '../../lib/bestTimes';
import { SESSION_LENGTHS } from '../../lib/config';
import type { Session, StartTime } from '../../lib/types';
import { usePlanner } from '../../state/PlannerContext';
import { TimeOption } from './TimeOption';

const FEW = 4;
const MANY = 8;

type Props = { session: Session | null; bestTimes: BestTime[] };

/** The top times as cards. The chosen time always has a card, even if it isn't a top one. */
export function BestTimes({ session, bestTimes }: Props) {
  const { choice, choose } = usePlanner();
  const [showMore, setShowMore] = useState(false);

  if (!session) {
    return (
      <section className="best" aria-label="Best times">
        <h2>Best times</h2>
        <p>
          Mark some free hours above, or import your schedule, and your best times show up here.
        </p>
      </section>
    );
  }

  const isChosen = (time: StartTime) => time.day === session.day && time.hour === session.hour;
  const topTimes: StartTime[] = bestTimes.slice(0, showMore ? MANY : FEW);
  const options = topTimes.some(isChosen) ? topTimes : [session, ...topTimes.slice(0, -1)];

  return (
    <section className="best" aria-label="Best times">
      <div className="bar">
        <h2>Best times</h2>
        <div className="switch" role="group" aria-label="How long">
          {SESSION_LENGTHS.map(len => (
            <button key={len} aria-pressed={choice.len === len} onClick={() => choose({ len })}>
              {len} hr
            </button>
          ))}
        </div>
        {bestTimes.length > FEW && (
          <button className="text" onClick={() => setShowMore(!showMore)}>
            {showMore ? 'Fewer times' : 'More times'}
          </button>
        )}
      </div>
      <div className="options">
        {options.map(({ day, hour }) => (
          <TimeOption
            key={day + hour}
            session={{ day, hour, len: choice.len }}
            isChosen={isChosen({ day, hour })}
            onChoose={() => choose({ time: { day, hour } })}
          />
        ))}
      </div>
      <a className="btn" href="#/where">
        Choose a place <ArrowRight size={19} />
      </a>
    </section>
  );
}
