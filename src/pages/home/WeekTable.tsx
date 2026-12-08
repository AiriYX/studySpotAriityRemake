import { DayCard } from './DayCard';
import { ForecastNote } from './ForecastNote';
import { ScheduleButtons } from './ScheduleButtons';
import { useWeek } from './useWeek';

/** The next 7 days as cards lying on the green tablecloth, each under its own forecast. */
export function WeekTable() {
  const week = useWeek();
  return (
    <section className="week-table" aria-labelledby="week-title">
      <div className="week-inner">
        <div className="week-head">
          <h2 id="week-title">Your week</h2>
          <ScheduleButtons />
        </div>
        <ol>
          {week.map(weekDay => (
            <DayCard key={weekDay.day} {...weekDay} />
          ))}
        </ol>
        <ForecastNote />
      </div>
    </section>
  );
}
