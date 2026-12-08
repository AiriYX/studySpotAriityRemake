import { HOURS } from './config';
import { isPast, slotKey } from './dates';
import type { SunTimes } from './sky';
import type { LatLng, Session } from './types';

/** `rainChance` is a percentage. `code` is a WMO weather code. */
export type HourWeather = { temp: number; rainChance: number; code: number };
/** Slot key -> weather for that hour. */
export type Forecast = Record<string, HourWeather>;
export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'snow';
export type SessionWeather = { temp: number; wet: boolean; snow: boolean; kind: WeatherKind };

export const WEATHER_NAMES: Record<WeatherKind, string> = {
  clear: 'Clear',
  cloudy: 'Cloudy',
  rain: 'Rain',
  snow: 'Snow',
};

const WET_CHANCE = 45;
const FIRST_WET_CODE = 51; // drizzle; everything below is sun, cloud or fog
const FIRST_CLOUDY_CODE = 2; // 0 and 1 are clear
const FREEZING = 31;

/** Forecast from Open-Meteo, which needs no key. */
export async function loadForecast({ lat, lng }: LatLng, signal: AbortSignal) {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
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

export const isWetHour = (hour: HourWeather | undefined) => !!hour && hour.rainChance >= WET_CHANCE;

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
  return hours.length ? summarize(hours) : null;
}

function summarize(hours: HourWeather[]): SessionWeather {
  const temp = hours[0].temp;
  const wet = hours.some(isWetHour);
  const snow = hours.some(weather => isSnowCode(weather.code)) || (wet && temp <= FREEZING);
  const cloudyHours = hours.filter(weather => weather.code >= FIRST_CLOUDY_CODE);
  const dryKind = cloudyHours.length * 2 > hours.length ? 'cloudy' : 'clear';
  return { temp, wet, snow, kind: wet ? (snow ? 'snow' : 'rain') : dryKind };
}

/** The rest of the day during calendar hours, or the whole day once it's over. */
export function dayWeather(forecast: Forecast | null, day: string) {
  const hoursAhead = HOURS.filter(hour => !isPast(day, hour));
  const hours = (hoursAhead.length ? hoursAhead : HOURS)
    .map(hour => forecast?.[slotKey(day, hour)])
    .filter(weather => weather !== undefined);
  if (!hours.length) return null;
  return {
    kind: summarize(hours).kind,
    high: Math.max(...hours.map(weather => weather.temp)),
    rainChance: Math.max(...hours.map(weather => weather.rainChance)),
  };
}

/** What a single hour looks like. */
export const hourKind = (hour: HourWeather) => summarize([hour]).kind;

export const rainOrSnow = (weather: SessionWeather) => (weather.snow ? 'Snow' : 'Rain');
