import { useMemo } from 'react';
import { findBestTimes, whoIsFree } from '../lib/bestTimes';
import { LAST_HOUR } from '../lib/config';
import { dayKeyFromToday, hoursText, weekdayText } from '../lib/dates';
import type { Session, Spot } from '../lib/types';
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
    () => findBestTimes(plan, days, len, forecast, favoriteSpot),
    [plan, week, len, forecast],
  );

  const chosenTime = choice.time && days.includes(choice.time.day) ? choice.time : null;
  const pickedTime = chosenTime ?? bestTimes[0];
  // Seat estimates need some time to go by, even before anyone has marked an hour.
  const start = pickedTime ?? { day: days[1], hour: 14 };
  const session: Session = { day: start.day, hour: Math.min(start.hour, LAST_HOUR - len), len };

  return {
    days,
    bestTimes,
    session,
    /** False until someone marks a free hour. Until then `session` is only a stand-in. */
    hasTime: !!pickedTime,
    /** "Thursday, 4 to 6 PM" */
    sessionText: `${weekdayText(session.day)}, ${hoursText(session)}`,
    weather: sessionWeather(forecast, session),
    peopleFree: whoIsFree(plan, session),
    spot: plan.spots.find(spot => spot.id === choice.spot) ?? favoriteSpot,
  };
}
