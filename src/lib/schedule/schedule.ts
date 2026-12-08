import { HOURS } from '../config';
import { dayKey, dayKeyFromToday, daysFromToday, isPast, slotKey } from '../dates';
import { readJson, removeKey, writeJson } from '../storage';
import type { BusyTime, FoundEvent, Schedule, WeeklyTime } from './types';

const SCHEDULE_KEY = 'studyspot-schedule';
const MAX_DAYS_AHEAD = 200;
const DAYS_ON_CALENDAR = 14;

const scheduleKey = (userId?: string) => (userId ? `${SCHEDULE_KEY}-${userId}` : SCHEDULE_KEY);

export function loadSchedule(userId?: string): Schedule | null {
  const saved = readJson<Schedule>(localStorage, scheduleKey(userId));
  return Array.isArray(saved?.events) ? saved : null;
}

export const saveSchedule = (schedule: Schedule, userId?: string) =>
  writeJson(localStorage, scheduleKey(userId), schedule);

export const deleteSchedule = (userId?: string) => removeKey(localStorage, scheduleKey(userId));

export const byStartTime = (a: BusyTime, b: BusyTime) =>
  a.day.localeCompare(b.day) || a.from - b.from;

/** Turns the reviewed list into dated events. Weekly classes repeat until `lastDay`. */
export function toBusyTimes(found: FoundEvent[], lastDay: string): BusyTime[] {
  return found
    .filter(event => event.included)
    .flatMap(event =>
      event.dates
        ? event.dates.map(date => ({ ...date, title: event.title }))
        : repeatWeekly(event.title, event.weekly, lastDay),
    )
    .sort(byStartTime);
}

function repeatWeekly(title: string, { days, from, to }: WeeklyTime, lastDay: string) {
  const busy: BusyTime[] = [];
  if (to <= from) return busy;
  for (let i = 0; i < MAX_DAYS_AHEAD; i++) {
    const date = daysFromToday(i);
    const day = dayKey(date);
    if (day > lastDay) break;
    if (days.includes(date.getDay())) busy.push({ title, day, from, to });
  }
  return busy;
}

/** Every open hour of the next two weeks that no class touches, as slot keys. */
export function freeSlotsAround({ events, start, end }: Schedule): string[] {
  const days = Array.from({ length: DAYS_ON_CALENDAR }, (_, i) => dayKeyFromToday(i));
  return days.flatMap(day => {
    const busy = events.filter(event => event.day === day);
    const hasClass = (hour: number) =>
      busy.some(event => event.from < (hour + 1) * 60 && event.to > hour * 60);
    return HOURS.filter(
      hour => hour >= start && hour < end && !isPast(day, hour) && !hasClass(hour),
    ).map(hour => slotKey(day, hour));
  });
}
