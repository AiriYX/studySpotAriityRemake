import { CloudRain, Snowflake, Sun } from 'lucide-react';
import { BuddyRow } from '../../components/buddies/BuddyRow';
import { whoIsFree } from '../../lib/bestTimes';
import { hoursText, weekdayText } from '../../lib/dates';
import type { Session } from '../../lib/types';
import { sessionWeather, type SessionWeather } from '../../lib/weather';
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
            <WeatherIcon weather={weather} />
            {weather.temp}°
          </em>
        )}
      </span>
      <b>{hoursText(session)}</b>
      <span>
        {free.length === groupSize ? 'Everyone’s free' : `${free.length} of ${groupSize} free`}
        <BuddyRow people={free} />
      </span>
    </button>
  );
}

function WeatherIcon({ weather }: { weather: SessionWeather }) {
  if (!weather.wet) return <Sun size={17} />;
  return weather.snow ? <Snowflake size={17} /> : <CloudRain size={17} />;
}
