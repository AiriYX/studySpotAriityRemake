import { WEATHER_NAMES, type dayWeather, type WeatherKind } from '../../lib/weather';

type Props = { weather: ReturnType<typeof dayWeather> };

/** A small weather picture with the day's high. Blank until the forecast loads. */
export function DayWeather({ weather }: Props) {
  if (!weather) return <p className="day-forecast" />;
  const { kind, high, rainChance } = weather;
  const isWet = kind === 'rain' || kind === 'snow';
  return (
    <p className="day-forecast">
      <svg viewBox="8 4 56 46" aria-hidden="true">
        <WeatherPicture kind={kind} />
      </svg>
      <span className="sr">{WEATHER_NAMES[kind]}, high of </span>
      {high}°
      {isWet && (
        <small>
          {rainChance}%<span className="sr"> chance</span>
        </small>
      )}
    </p>
  );
}

// Drawn in the site's own colours: clementine, pastel blue and dark green.

function WeatherPicture({ kind }: { kind: WeatherKind }) {
  if (kind === 'clear') return <circle cx="36" cy="27" r="16" fill="#F39A2E" />;
  return (
    <>
      {kind === 'cloudy' && <circle cx="48" cy="17" r="11" fill="#F39A2E" />}
      <path d="M20 39a10 10 0 0 1 0-20a16 16 0 0 1 29-4a12 12 0 0 1 3 24Z" fill="#8FC3E6" />
      {kind === 'rain' && <path d="M24 41l-3 7M37 41l-3 7M50 41l-3 7" />}
      {kind === 'snow' && <path d="M22 46h.1M36 46h.1M50 46h.1" />}
    </>
  );
}
