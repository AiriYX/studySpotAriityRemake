import { CloudRain, Snowflake } from 'lucide-react';
import { hourText, weekdayText } from '../../lib/dates';
import { rainOrSnow } from '../../lib/weather';
import { usePlanner } from '../../state/PlannerContext';
import { useSession } from '../../state/useSession';

/** Only shows when it's likely to be wet. Offers a dry time that suits just as many people. */
export function WeatherWarning() {
  const { choose } = usePlanner();
  const { session, hasTime, weather, bestTimes, peopleFree } = useSession();
  if (!hasTime || !weather?.wet) return null;

  const dryTime = bestTimes.find(time => !time.isWet && time.freeCount >= peopleFree.length);
  return (
    <div className="warn" role="status">
      {weather.snow ? <Snowflake size={24} /> : <CloudRain size={24} />}
      <div>
        <b>
          {rainOrSnow(weather)} likely at {hourText(session.hour)}
        </b>
        {dryTime ? (
          <button onClick={() => choose({ time: { day: dryTime.day, hour: dryTime.hour } })}>
            Switch to {weekdayText(dryTime.day)}, {hourText(dryTime.hour)}
          </button>
        ) : (
          <span>Dress for the walk over.</span>
        )}
      </div>
    </div>
  );
}
