import { HOURS, LAST_HOUR } from './config';
import { isPast, slotKey } from './dates';
import { seatsTaken } from './seats';
import type { Plan, Session, Spot, StartTime } from './types';
import { sessionWeather, type Forecast } from './weather';

/** People who are free for the whole session. */
export function whoIsFree(plan: Plan, { day, hour, len }: Session) {
  const slots = Array.from({ length: len }, (_, i) => slotKey(day, hour + i));
  return plan.people.filter(person => slots.every(slot => plan.free[person.id]?.includes(slot)));
}

export const everyoneIsFree = (plan: Plan, time: StartTime) =>
  whoIsFree(plan, { ...time, len: 1 }).length === plan.people.length;

export type BestTime = StartTime & { freeCount: number; isWet: boolean };

/** Ranks start times by most people free, then dry weather, then open seats. No overlaps. */
export function findBestTimes(
  plan: Plan,
  days: string[],
  len: number,
  forecast: Forecast | null,
  favoriteSpot: Spot | undefined,
): BestTime[] {
  const openHours = HOURS.filter(hour => hour + len <= LAST_HOUR);
  const ranked = days
    .flatMap(day => openHours.filter(hour => !isPast(day, hour)).map(hour => ({ day, hour, len })))
    .map(session => {
      const freeCount = whoIsFree(plan, session).length;
      const isWet = !!sessionWeather(forecast, session)?.wet;
      const crowding = favoriteSpot ? seatsTaken(favoriteSpot, session) / 5 : 0;
      const score = freeCount * 100 - (isWet ? 40 : 0) - crowding;
      return { day: session.day, hour: session.hour, freeCount, isWet, score };
    })
    .filter(time => time.freeCount > 0)
    .sort((a, b) => b.score - a.score);

  const best: BestTime[] = [];
  for (const time of ranked) {
    const overlaps = best.some(
      other => other.day === time.day && Math.abs(other.hour - time.hour) < len,
    );
    if (!overlaps) best.push(time);
  }
  return best;
}
