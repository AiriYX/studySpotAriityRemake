import { daysUntil, parseDay, shortWeekdayText, timeText } from '../../lib/dates';
import { dueMood, type DueItem } from '../../lib/due';
import { dayWeather } from '../../lib/weather';
import { usePlanner } from '../../state/PlannerContext';
import { DayWeather } from './DayWeather';
import type { WeekDay, WeekEvent } from './useWeek';

const MAX_CHIPS = 3;

/** One day: its date and weather, then what's on. */
export function DayCard({ day, events, due }: WeekDay) {
  const { forecast } = usePlanner();
  const isToday = daysUntil(day) === 0;
  const chips = [
    ...due.map(item => <DueChip key={item.id} item={item} />),
    ...events.map(event => <EventChip key={event.from + event.title} event={event} />),
  ];
  const hiddenCount = chips.length - MAX_CHIPS;

  return (
    <li className={`day-card ${isToday ? 'today' : ''}`}>
      <div className="day-name">
        <span>{isToday ? 'Today' : shortWeekdayText(day)}</span>
        <b>{parseDay(day).getDate()}</b>
      </div>
      <DayWeather weather={dayWeather(forecast, day)} />
      <div className="day-chips">
        {chips.slice(0, MAX_CHIPS)}
        {hiddenCount > 0 && <small>{hiddenCount} more</small>}
      </div>
    </li>
  );
}

const DueChip = ({ item }: { item: DueItem }) => (
  <p className={`chip mood-${dueMood(item)}`}>
    <b>{item.title}</b>
    <span>{item.kind} due</span>
  </p>
);

const EventChip = ({ event }: { event: WeekEvent }) => (
  <p className={`chip ${event.isStudy ? 'study' : ''}`}>
    <b>{event.title}</b>
    <span>{timeText(event.from)}</span>
  </p>
);
