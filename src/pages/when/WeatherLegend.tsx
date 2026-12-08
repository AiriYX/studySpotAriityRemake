import { WeatherIcon } from '../../components/WeatherIcon';
import { WEATHER_NAMES, type WeatherKind } from '../../lib/weather';
import { usePlanner } from '../../state/PlannerContext';

const KINDS = Object.keys(WEATHER_NAMES) as WeatherKind[];

/** What the weather marks mean and where the forecast comes from. */
export function WeatherLegend() {
  const { forecast, forecastFailed, reloadForecast } = usePlanner();
  if (!forecast) {
    return (
      <div className="legend weather-key" role="status">
        {forecastFailed ? 'The weather didn’t load.' : 'Checking the weather…'}
        {forecastFailed && (
          <button className="text" onClick={reloadForecast}>
            Try again
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="legend weather-key">
      {KINDS.map(kind => (
        <span key={kind}>
          <WeatherIcon kind={kind} /> {WEATHER_NAMES[kind]}
        </span>
      ))}
      <span>
        <i className="mini wet-mini" /> Rain or snow likely
      </span>
      <small>
        City College forecast by{' '}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo
        </a>
      </small>
    </div>
  );
}
