import type { CSSProperties } from 'react';
import { CAMPUS_TIME_ZONE } from './config';

/** Sunrise and sunset as decimal hours: 16.5 is 4:30 PM. */
export type SunTimes = { rise: number; set: number };

/** `dark` runs from 0 (day) to 1 (night). */
export type Sky = { dark: number; isNight: boolean; top: string; horizon: string };

/**
 * The sky works in "sky hours", where the sun always rises at 6 and sets at 18.
 * The real day is stretched to fit, so sunset looks right in every season.
 */
const SKY_SUNRISE = 6;
const SKY_SUNSET = 18;

const SKY_COLORS = [
  { hour: 0, top: '#0E2C3A', horizon: '#1D5260', dark: 1 },
  { hour: 5, top: '#0E2C3A', horizon: '#2A5C6B', dark: 1 },
  { hour: 5.6, top: '#CFCDEF', horizon: '#FFD3AE', dark: 0.15 },
  { hour: 7.5, top: '#CFE6F5', horizon: '#FFEBCF', dark: 0 },
  { hour: 9, top: '#CFE6F5', horizon: '#CFE6F5', dark: 0 },
  { hour: 16, top: '#CFE6F5', horizon: '#D9E9F2', dark: 0 },
  { hour: 18.2, top: '#CBC5EC', horizon: '#FFC59A', dark: 0.12 },
  { hour: 18.8, top: '#2C5070', horizon: '#A0707A', dark: 0.75 },
  { hour: 20, top: '#0E2C3A', horizon: '#1D5260', dark: 1 },
  { hour: 24, top: '#0E2C3A', horizon: '#1D5260', dark: 1 },
];

/** The sky's colours at a sky hour, blended between the two nearest rows above. */
export function skyAt(skyHour: number): Sky {
  const hour = Math.max(0, Math.min(23.99, skyHour));
  const nextIndex = SKY_COLORS.findIndex(row => row.hour > hour);
  const before = SKY_COLORS[nextIndex - 1];
  const after = SKY_COLORS[nextIndex];
  const progress = (hour - before.hour) / (after.hour - before.hour);
  const dark = before.dark + (after.dark - before.dark) * progress;
  return {
    dark,
    isNight: dark > 0.45,
    top: mixColors(before.top, after.top, progress),
    horizon: mixColors(before.horizon, after.horizon, progress),
  };
}

export const skyStyle = (sky: Sky): CSSProperties => ({
  background: `linear-gradient(${sky.top} 25%, ${sky.horizon} 92%)`,
  color: sky.isNight ? '#FFFBEF' : undefined,
});

/** Real clock time -> sky hour. */
export function toSkyHour(clock: number, { rise, set }: SunTimes) {
  return skipMurkyMinutes(stretchToSkyHour(clock, { rise, set }));
}

function stretchToSkyHour(clock: number, { rise, set }: SunTimes) {
  if (clock < rise) return (clock / rise) * SKY_SUNRISE;
  if (clock < set) {
    return SKY_SUNRISE + ((clock - rise) / (set - rise)) * (SKY_SUNSET - SKY_SUNRISE);
  }
  return SKY_SUNSET + ((clock - set) / (24 - set)) * (24 - SKY_SUNSET);
}

/** For a few minutes at dawn and dusk the sky is too mid-toned to read text on. */
function skipMurkyMinutes(hour: number) {
  if (hour > 5 && hour < 5.6) return 5.6;
  if (hour > 18.3 && hour < 18.55) return 18.3;
  if (hour >= 18.55 && hour < 18.8) return 18.8;
  return hour;
}

/** Sky hour -> real clock time. */
export function toClockTime(skyHour: number, { rise, set }: SunTimes) {
  if (skyHour < SKY_SUNRISE) return (skyHour / SKY_SUNRISE) * rise;
  if (skyHour < SKY_SUNSET) {
    return rise + ((skyHour - SKY_SUNRISE) / (SKY_SUNSET - SKY_SUNRISE)) * (set - rise);
  }
  return set + ((skyHour - SKY_SUNSET) / (24 - SKY_SUNSET)) * (24 - set);
}

/** The time on campus right now as a decimal hour, wherever the visitor is. */
export function campusClock() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: CAMPUS_TIME_ZONE,
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const read = (type: string) => Number(parts.find(part => part.type === type)!.value);
  return read('hour') + read('minute') / 60;
}

/** The time on this device as a decimal hour. */
export function deviceClock() {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
}

/** Blends two hex colours. An amount of 0 gives `from`, 1 gives `to`. */
export function mixColors(from: string, to: string, amount: number) {
  const a = channels(from);
  const b = channels(to);
  return `rgb(${a.map((value, i) => Math.round(value + (b[i] - value) * amount)).join(',')})`;
}

/** "#FF8000" -> [255, 128, 0] */
const channels = (hex: string) => [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16));
