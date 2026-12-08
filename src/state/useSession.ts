import { useMemo } from 'react';
import { findBestTimes, suggestTime, whoIsFree } from '../lib/bestTimes';
import { LAST_HOUR } from '../lib/config';
import { dayKeyFromToday, hoursText, isPast, weekdayText } from '../lib/dates';
import type { Session, Spot, StartTime } from '../lib/types';
import { rankSpots } from '../lib/votes';
import { sessionWeather } from '../lib/weather';
import { usePlanner } from './PlannerContext';

/** The time and place being looked at: the visitor's own pick, or else the best one. */
export function useSession() {
  const { plan, choice, forecast } = usePlanner();
  const { len, week } = choice;

  const days = Array.from({ length: 7 }, (_, i) => dayKeyFromToday(week * 7 + i));
  const favoriteSpot: Spot | undefined = rankSpots(plan)[0];
  const bestTimes = useMemo(
    () => findBestTimes(plan, days, len, forecast),
    [plan, week, len, forecast],
  );

  const toSession = ({ day, hour }: StartTime): Session => ({
    day,
    hour: Math.min(hour, LAST_HOUR - len),
    len,
  });

  /** A picked time only counts while somebody is still free for it. */
  function stillWorks(time: StartTime) {
    const session = toSession(time);
    return (
      days.includes(session.day) &&
      !isPast(session.day, session.hour) &&
      whoIsFree(plan, session).length > 0
    );
  }

  const pickedTime = choice.time && stillWorks(choice.time) ? choice.time : suggestTime(bestTimes);
  // Seat estimates need some time to go by, even before anyone has marked an hour.
  const session = toSession(pickedTime ?? { day: days[1], hour: 14 });

  return {
    days,
    bestTimes,
    session,
    /** False until someone is free for long enough. Until then `session` is only a stand-in. */
    hasTime: !!pickedTime,
    /** "Thursday, 4 to 6 PM" */
    sessionText: `${weekdayText(session.day)}, ${hoursText(session)}`,
    weather: sessionWeather(forecast, session),
    peopleFree: whoIsFree(plan, session),
    spot: plan.spots.find(spot => spot.id === choice.spot) ?? favoriteSpot,
  };
}
