import { parseDay } from './dates';
import type { PlaceKind, Session, Spot } from './types';

/**
 * SAMPLE DATA. Typical share of seats taken, from 0 to 100, at the busiest hour of a session.
 * Google's Places API has no popular-times field, so a real source (BestTime.app,
 * a campus occupancy feed, or check-ins from students) would replace this function.
 */
export function seatsTaken(spot: Spot, { day, hour, len }: Session) {
  const weekday = parseDay(day).getDay();
  const isWeekend = weekday === 0 || weekday === 6;
  const weekendFactor = !isWeekend ? 1 : spot.kind === 'Library' ? 0.6 : 1.1;
  const weekdayVariation = (weekday * 7) % 9;

  const hours = Array.from({ length: len }, (_, i) => hour + i);
  const levels = hours.map(h =>
    clamp(typicalCrowd(spot.kind, h) * weekendFactor + spotVariation(spot) + weekdayVariation),
  );
  return Math.round(Math.max(...levels) / 5) * 5;
}

export function seatsText(taken: number) {
  if (taken >= 80) return 'Packed';
  if (taken >= 55) return 'Filling up';
  return 'Plenty of seats';
}

function typicalCrowd(kind: PlaceKind, hour: number) {
  switch (kind) {
    case 'Library':
      return 18 + 62 * rush(hour, 14.5, 2.8) + 18 * rush(hour, 19, 1.5);
    case 'Café':
      return 22 + 62 * rush(hour, 10.5, 1.6) + 48 * rush(hour, 15.5, 2);
    case 'Outdoors':
      return 8 + 30 * rush(hour, 13, 2);
    default:
      return 25 + 35 * rush(hour, 15, 3);
  }
}

/** A bell curve: 1 at the peak hour, fading to 0 on either side. */
const rush = (hour: number, peak: number, width: number) =>
  Math.exp(-((hour - peak) ** 2) / (2 * width ** 2));

/** A steady number from -12 to 11 for each spot, so they don't all look alike. */
const spotVariation = (spot: Spot) =>
  ([...spot.id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 997, 7) % 24) - 12;

const clamp = (level: number) => Math.max(5, Math.min(97, level));
