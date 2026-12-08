import { BuddyRow } from '../../components/buddies/BuddyRow';
import { WeatherIcon } from '../../components/WeatherIcon';
import { whoIsFree } from '../../lib/bestTimes';
import { hoursText, weekdayText } from '../../lib/dates';
import type { Session } from '../../lib/types';
import { sessionWeather } from '../../lib/weather';
import { usePlanner } from '../../state/PlannerContext';

type Props = { session: Session; isChosen: boolean; onChoose: () => void };

/** A card with the day, the weather, the hours and who can come. */
export function TimeOption({ session, isChosen, onChoose }: Props) {
  const { plan, forecast } = usePlanner();
  const weather = sessionWeather(forecast, session);
  const free = whoIsFree(plan, session);
  const groupSize = plan.people.length;
  return (
    <button className="option" aria-pressed={isChosen} onClick={onChoose}>
      <span>
        {weekdayText(session.day)}
        {weather && (
          <em>
            <WeatherIcon kind={weather.kind} />
            {weather.temp}°
          </em>
        )}
      </span>
      <b>{hoursText(session)}</b>
      <span>
        {freeText(free.length, groupSize)}
        <BuddyRow people={free} />
      </span>
    </button>
  );
}

function freeText(freeCount: number, groupSize: number) {
  if (freeCount < groupSize) return `${freeCount} of ${groupSize} free`;
  return groupSize === 1 ? 'You’re free' : 'Everyone’s free';
}
