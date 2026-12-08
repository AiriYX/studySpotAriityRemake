import { ForecastSource } from '../../components/ForecastSource';
import { usePlanner } from '../../state/PlannerContext';

/** Where the forecast comes from, or a way to try again. */
export function ForecastNote() {
  const { forecast, forecastFailed, reloadForecast } = usePlanner();
  if (!forecast && forecastFailed) {
    return (
      <p className="forecast-note" role="status">
        The weather didn’t load.{' '}
        <button className="text" onClick={reloadForecast}>
          Try again
        </button>
      </p>
    );
  }
  return (
    <p className="forecast-note">
      <ForecastSource />
    </p>
  );
}
