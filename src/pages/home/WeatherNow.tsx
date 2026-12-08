import { WeatherIcon } from '../../components/WeatherIcon';
import { hourKind, WEATHER_NAMES, type HourWeather } from '../../lib/weather';
import { usePlanner } from '../../state/PlannerContext';

type Props = { weather: HourWeather | undefined; isNight: boolean };

/** "38° and clear near you" */
export function WeatherNow({ weather, isNight }: Props) {
  const { forecastIsForMe } = usePlanner();
  if (!weather) return null;
  const kind = hourKind(weather);
  return (
    <p className="weather-now">
      <WeatherIcon kind={kind} size={19} isNight={isNight} />
      {weather.temp}° and {WEATHER_NAMES[kind].toLowerCase()}{' '}
      {forecastIsForMe ? 'near you' : 'on campus'}
    </p>
  );
}
