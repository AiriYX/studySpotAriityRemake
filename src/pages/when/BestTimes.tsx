import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { byStart, type BestTime } from '../../lib/bestTimes';
import { SESSION_LENGTHS } from '../../lib/config';
import type { Session, StartTime } from '../../lib/types';
import { usePlanner } from '../../state/PlannerContext';
import { TimeOption } from './TimeOption';

const FEW = 4;
const MANY = 8;

type Props = { session: Session | null; bestTimes: BestTime[] };

/** The top times as cards, earliest first. The chosen time always has a card, even if it isn't a top one. */
export function BestTimes({ session, bestTimes }: Props) {
  const { plan, choice, choose } = usePlanner();
  const [showMore, setShowMore] = useState(false);

  const hasHours = Object.values(plan.free).some(slots => slots.length > 0);
  if (!session && !hasHours) {
    return (
      <section className="best" aria-label="Best times">
        <h2>Best times</h2>
        <p>
          Mark some free hours above, or import your schedule, and your best times show up here.
        </p>
      </section>
    );
  }

  const isChosen = (time: StartTime) => time.day === session?.day && time.hour === session.hour;
  const limit = showMore ? MANY : FEW;
  const topTimes: StartTime[] = bestTimes.slice(0, limit);
  const isMissing = session && !topTimes.some(isChosen);
  const options = isMissing ? [session, ...topTimes.slice(0, limit - 1)] : topTimes;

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
        {[...options].sort(byStart).map(({ day, hour }) => (
          <TimeOption
            key={day + hour}
            session={{ day, hour, len: choice.len }}
            isChosen={isChosen({ day, hour })}
            onChoose={() => choose({ time: { day, hour } })}
          />
        ))}
      </div>
      {session ? (
        <a className="btn" href="#/where">
          Choose a place <ArrowRight size={19} />
        </a>
      ) : (
        <p>
          Nobody is free these 7 days for {choice.len} hr. Try a shorter session or mark more hours.
        </p>
      )}
    </section>
  );
}
