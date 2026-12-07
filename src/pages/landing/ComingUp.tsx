import type { Ref } from 'react';
import { Buddy } from '../../components/buddies/Buddy';
import { ImportSchedule } from '../../components/import-schedule/ImportSchedule';
import { friendlyDayText, timeText } from '../../lib/dates';
import { usePlanner } from '../../state/PlannerContext';
import type { UpcomingItem } from './useUpcoming';

type Props = { ref: Ref<HTMLElement>; items: UpcomingItem[]; isExample: boolean };

/** The next few things on the calendar, and where to drop a class schedule. */
export function ComingUp({ ref, items, isExample }: Props) {
  const { schedule, forgetSchedule } = usePlanner();
  return (
    <section className="soon" ref={ref} aria-label="Coming up">
      <div className="soon-head">
        <h2>Coming up</h2>
        {isExample && <small>Example week</small>}
      </div>

      {items.length ? (
        <ul>
          {items.map(item => (
            <UpcomingCard key={item.day + item.from + item.title} item={item} />
          ))}
        </ul>
      ) : (
        <p>Nothing on the calendar. A good time to plan something.</p>
      )}

      <div className="give">
        <ImportSchedule look="dropzone">
          <b>{schedule ? 'Replace my schedule' : 'Add your class schedule'}</b>
          <span>Drop an .ics or PDF here, or tap to choose. We’ll work out when you’re free.</span>
        </ImportSchedule>
        {schedule && (
          <button className="text" onClick={forgetSchedule}>
            Remove my schedule
          </button>
        )}
      </div>
    </section>
  );
}

const BLANK_LINE = ' '; // keeps cards the same height when there's no place

const UpcomingCard = ({ item }: { item: UpcomingItem }) => (
  <li className={item.isStudy ? 'study' : ''}>
    <span>{friendlyDayText(item.day)}</span>
    <b>{timeText(item.from)}</b>
    <span className="what">{item.title}</span>
    <span className="what">{item.place || BLANK_LINE}</span>
    {item.isStudy && <Buddy number={0} happy />}
  </li>
);
