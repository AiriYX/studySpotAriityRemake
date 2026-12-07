import { CAMPUS } from './config';
import { slotKey } from './dates';
import type { SunTimes } from './sky';
import type { Session } from './types';

/** `rainChance` is a percentage. `code` is a WMO weather code. */
export type HourWeather = { temp: number; rainChance: number; code: number };
/** Slot key -> weather for that hour. */
export type Forecast = Record<string, HourWeather>;
export type SessionWeather = { temp: number; wet: boolean; snow: boolean };

const WET_CHANCE = 45;
const FIRST_WET_CODE = 51; // drizzle; everything below is sun, cloud or fog
const FREEZING = 31;

/** Forecast from Open-Meteo, which needs no key. */
export async function loadForecast(signal: AbortSignal) {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: String(CAMPUS.lat),
    longitude: String(CAMPUS.lng),
    hourly: 'temperature_2m,precipitation_probability,weather_code',
    daily: 'sunrise,sunset',
    temperature_unit: 'fahrenheit',
    timezone: 'auto',
    forecast_days: '15',
  }).toString();

  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Forecast failed');
  const { hourly, daily } = await response.json();
  return { forecast: toForecast(hourly), sunTimes: toSunTimes(daily) };
}

function toForecast(hourly: any): Forecast {
  const forecast: Forecast = {};
  hourly.time.forEach((time: string, i: number) => {
    if (hourly.temperature_2m[i] == null) return;
    const day = time.slice(0, 10); // times look like "2026-12-10T16:00"
    const hour = Number(time.slice(11, 13));
    forecast[slotKey(day, hour)] = {
      temp: Math.round(hourly.temperature_2m[i]),
      rainChance: hourly.precipitation_probability[i] ?? 0,
      code: hourly.weather_code[i] ?? 0,
    };
  });
  return forecast;
}

function toSunTimes(daily: any): SunTimes | null {
  const toHour = (time?: string) =>
    time ? Number(time.slice(11, 13)) + Number(time.slice(14, 16)) / 60 : NaN;
  const rise = toHour(daily?.sunrise?.[0]);
  const set = toHour(daily?.sunset?.[0]);
  return rise > 0 && set > rise ? { rise, set } : null;
}

const isSnowCode = (code: number) => (code >= 71 && code <= 77) || code === 85 || code === 86;

/** What is falling right now, if anything. */
export function fallingNow(hour: HourWeather | undefined): 'rain' | 'snow' | null {
  if (!hour || hour.code < FIRST_WET_CODE) return null;
  return isSnowCode(hour.code) ? 'snow' : 'rain';
}

/** The wettest hour of a session decides whether we call it wet. */
export function sessionWeather(
  forecast: Forecast | null,
  { day, hour, len }: Session,
): SessionWeather | null {
  const hours = Array.from({ length: len }, (_, i) => forecast?.[slotKey(day, hour + i)]).filter(
    weather => weather !== undefined,
  );
  if (!hours.length) return null;
  const temp = hours[0].temp;
  const wet = hours.some(weather => weather.rainChance >= WET_CHANCE);
  const snow = hours.some(weather => isSnowCode(weather.code)) || (wet && temp <= FREEZING);
  return { temp, wet, snow };
}

export const rainOrSnow = (weather: SessionWeather) => (weather.snow ? 'Snow' : 'Rain');
