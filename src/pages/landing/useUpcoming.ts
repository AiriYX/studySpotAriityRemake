import { dayKeyFromToday } from '../../lib/dates';
import { byStartTime } from '../../lib/schedule/schedule';
import type { BusyTime } from '../../lib/schedule/types';
import { usePlanner } from '../../state/PlannerContext';

const MAX_ITEMS = 3;

export type UpcomingItem = BusyTime & { isStudy?: boolean };

/** The next study session plus the next classes, or an example week for new visitors. */
export function useUpcoming(): { items: UpcomingItem[]; isExample: boolean } {
  const { plan, schedule } = usePlanner();
  const { decided } = plan;

  const studySession: UpcomingItem | null = decided
    ? {
        title: plan.group,
        place: decided.spot.name,
        day: decided.day,
        from: decided.hour * 60,
        to: (decided.hour + decided.len) * 60,
        isStudy: true,
      }
    : null;
  const study = studySession && isStillAhead(studySession) ? [studySession] : [];
  if (!study.length && !schedule) return { items: exampleWeek(), isExample: true };

  const classes = (schedule?.events ?? []).filter(isStillAhead).slice(0, MAX_ITEMS - study.length);
  return { items: [...study, ...classes].sort(byStartTime), isExample: false };
}

function isStillAhead({ day, to }: BusyTime) {
  const now = new Date();
  const today = dayKeyFromToday(0);
  return day > today || (day === today && to > now.getHours() * 60 + now.getMinutes());
}

const exampleWeek = (): UpcomingItem[] => [
  { title: 'CSC 220', place: 'NAC Building', day: dayKeyFromToday(1), from: 660, to: 735 },
  { title: 'BIO 101', place: 'Marshak Hall', day: dayKeyFromToday(2), from: 840, to: 915 },
  {
    title: 'Finals prep',
    place: 'City College Library',
    day: dayKeyFromToday(3),
    from: 960,
    to: 1080,
    isStudy: true,
  },
];
