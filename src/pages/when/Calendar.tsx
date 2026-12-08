import { ImportSchedule } from '../../components/import-schedule/ImportSchedule';
import { Buddy } from '../../components/buddies/Buddy';
import { PersonPicker } from '../../components/PersonPicker';
import type { Session } from '../../lib/types';
import { usePlanner } from '../../state/PlannerContext';
import { CalendarGrid } from './CalendarGrid';
import { CalendarLegend } from './CalendarLegend';
import { WeatherLegend } from './WeatherLegend';
import { WeekSwitcher } from './WeekSwitcher';

/** The heatmap card: toolbar on top, the week in the middle, the colour and weather keys below. */
export function Calendar({ days, session }: { days: string[]; session: Session | null }) {
  const { actor, buddyNumber } = usePlanner();
  return (
    <section className="card cal" aria-label="Calendar">
      <div className="bar">
        <p className="tip">
          <Buddy number={buddyNumber(actor)} />
          <span>Drag over the hours you’re free</span>
          <PersonPicker />
        </p>
        <ImportSchedule look="button">Import schedule</ImportSchedule>
        <WeekSwitcher />
      </div>
      <CalendarGrid days={days} session={session} />
      <CalendarLegend hasSession={!!session} />
      <WeatherLegend />
    </section>
  );
}
