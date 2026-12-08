import { dayKeyFromToday } from '../../lib/dates';
import type { DueItem } from '../../lib/due';
import { byStartTime } from '../../lib/schedule/schedule';
import type { BusyTime } from '../../lib/schedule/types';
import type { Plan } from '../../lib/types';
import { usePlanner } from '../../state/PlannerContext';

const WEEK = [0, 1, 2, 3, 4, 5, 6];

export type WeekEvent = BusyTime & { isStudy?: boolean };
export type WeekDay = { day: string; events: WeekEvent[]; due: DueItem[] };

/** The next 7 days, each with its classes, study session and due dates. */
export function useWeek(): WeekDay[] {
  const { plan, schedule, due } = usePlanner();
  const session = nextSession(plan);
  const classes = (schedule?.events ?? []).filter(isStillAhead);
  const events: WeekEvent[] = session ? [session, ...classes] : classes;

  return WEEK.map(dayKeyFromToday).map(day => ({
    day,
    events: events.filter(event => event.day === day).sort(byStartTime),
    due: due.upcoming.filter(item => item.day === day),
  }));
}

/** The group's confirmed session, until it's over. */
export function nextSession({ decided, group }: Plan): WeekEvent | null {
  if (!decided) return null;
  const session = {
    title: group,
    place: decided.spot.name,
    day: decided.day,
    from: decided.hour * 60,
    to: (decided.hour + decided.len) * 60,
    isStudy: true,
  };
  return isStillAhead(session) ? session : null;
}

function isStillAhead({ day, to }: BusyTime) {
  const now = new Date();
  const today = dayKeyFromToday(0);
  return day > today || (day === today && to > now.getHours() * 60 + now.getMinutes());
}
