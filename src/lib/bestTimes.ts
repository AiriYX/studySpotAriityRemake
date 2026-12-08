import { HOURS, LAST_HOUR } from './config';
import { isPast, slotKey } from './dates';
import type { Plan, Session, StartTime } from './types';
import { sessionWeather, type Forecast } from './weather';

/** People who are free for the whole session. */
export function whoIsFree(plan: Plan, { day, hour, len }: Session) {
  const slots = Array.from({ length: len }, (_, i) => slotKey(day, hour + i));
  return plan.people.filter(person => slots.every(slot => plan.free[person.id]?.includes(slot)));
}

export const everyoneIsFree = (plan: Plan, time: StartTime) =>
  whoIsFree(plan, { ...time, len: 1 }).length === plan.people.length;

export type BestTime = StartTime & { freeCount: number; isWet: boolean };

export const byStart = (a: StartTime, b: StartTime) =>
  a.day.localeCompare(b.day) || a.hour - b.hour;

/** Times that suit the most people, earliest first. No overlaps, and none where nobody is free. */
export function findBestTimes(
  plan: Plan,
  days: string[],
  len: number,
  forecast: Forecast | null,
): BestTime[] {
  const openHours = HOURS.filter(hour => hour + len <= LAST_HOUR);
  const ranked = days
    .flatMap(day => openHours.filter(hour => !isPast(day, hour)).map(hour => ({ day, hour, len })))
    .map(session => ({
      day: session.day,
      hour: session.hour,
      freeCount: whoIsFree(plan, session).length,
      isWet: !!sessionWeather(forecast, session)?.wet,
    }))
    .filter(time => time.freeCount > 0)
    .sort((a, b) => b.freeCount - a.freeCount || byStart(a, b));

  const best: BestTime[] = [];
  for (const time of ranked) {
    const overlaps = best.some(
      other => other.day === time.day && Math.abs(other.hour - time.hour) < len,
    );
    if (!overlaps) best.push(time);
  }
  return best;
}

/** What to pick for people: the earliest top time, skipping rain if another suits as many. */
export const suggestTime = (bestTimes: BestTime[]): BestTime | undefined =>
  bestTimes.find(time => !time.isWet && time.freeCount === bestTimes[0].freeCount) ?? bestTimes[0];
