import type { Session } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;
export const twoDigits = (n: number) => String(n).padStart(2, '0');

// Days are stored as text like "2026-12-10".

export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;

export function parseDay(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
}

/** Midnight, `count` days from today. */
export function daysFromToday(count: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + count);
  return date;
}

export const dayKeyFromToday = (count: number) => dayKey(daysFromToday(count));

export const daysUntil = (day: string) =>
  Math.round((parseDay(day).getTime() - daysFromToday(0).getTime()) / DAY_MS);

// A slot is one hour on one day, like "2026-12-10@16".

export const slotKey = (day: string, hour: number) => `${day}@${hour}`;

export function parseSlot(slot: string) {
  const [day, hour] = slot.split('@');
  return { day, hour: Number(hour) };
}

export function isPast(day: string, hour: number) {
  const date = parseDay(day);
  date.setHours(hour);
  return date.getTime() < Date.now();
}

// Text shown to people.

/** 16 -> "4 PM" */
export const hourText = (hour: number) =>
  `${hour % 12 || 12} ${hour < 12 || hour === 24 ? 'AM' : 'PM'}`;

/** 16 for 2 hours -> "4 to 6 PM" */
export function hoursText({ hour, len }: Pick<Session, 'hour' | 'len'>) {
  const end = hour + len;
  const sameHalfOfDay = hour < 12 === end < 12;
  return `${sameHalfOfDay ? hour % 12 || 12 : hourText(hour)} to ${hourText(end)}`;
}

/** Minutes after midnight: 930 -> "3:30 PM" */
export function timeText(minutes: number) {
  const hour = Math.floor(minutes / 60) % 12 || 12;
  const minute = minutes % 60 ? `:${twoDigits(minutes % 60)}` : '';
  return `${hour}${minute} ${minutes % 1440 < 720 ? 'AM' : 'PM'}`;
}

/** "Thursday" */
export const weekdayText = (day: string) =>
  parseDay(day).toLocaleDateString('en-US', { weekday: 'long' });

/** "Thu" */
export const shortWeekdayText = (day: string) =>
  parseDay(day).toLocaleDateString('en-US', { weekday: 'short' });

/** "Thu, Dec 10" */
export const dateText = (day: string) =>
  parseDay(day).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/** "Today", "Tomorrow", or a short date. */
export function friendlyDayText(day: string) {
  if (day === dayKeyFromToday(0)) return 'Today';
  if (day === dayKeyFromToday(1)) return 'Tomorrow';
  return dateText(day);
}
