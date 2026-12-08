import { WeatherIcon } from '../../components/WeatherIcon';
import { parseDay, shortWeekdayText } from '../../lib/dates';
import { dayWeather, WEATHER_NAMES } from '../../lib/weather';
import { usePlanner } from '../../state/PlannerContext';
import { gridColumn } from './gridPosition';

type Props = { day: string; column: number; isChosen: boolean };

/** The weekday, the date and that day's weather. */
export function DayHeading({ day, column, isChosen }: Props) {
  const { forecast } = usePlanner();
  const weather = dayWeather(forecast, day);
  return (
    <div
      className={`day ${isChosen ? 'on' : ''}`}
      style={{ gridColumn: gridColumn(column), gridRow: 1 }}
    >
      <span>{shortWeekdayText(day)}</span>
      <b>{parseDay(day).getDate()}</b>
      {weather && (
        <span
          className="day-weather"
          role="img"
          aria-label={`${WEATHER_NAMES[weather.kind]}, high of ${weather.high}°`}
          title={`${WEATHER_NAMES[weather.kind]}, high of ${weather.high}°`}
        >
          <WeatherIcon kind={weather.kind} size={15} />
          {weather.high}°
        </span>
      )}
    </div>
  );
}
