import { usePlanner } from '../state/PlannerContext';

/** Which place the forecast is for and who made it, with a way to switch to where you are. */
export function ForecastSource() {
  const { me, findMe, forecastIsForMe } = usePlanner();
  return (
    <small className="forecast-source">
      {forecastIsForMe ? 'Forecast for where you are, by ' : 'City College forecast by '}
      <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
        Open-Meteo
      </a>
      {!me && <button onClick={findMe}>Use my location</button>}
    </small>
  );
}
