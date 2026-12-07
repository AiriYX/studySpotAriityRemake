import type ICAL from 'ical.js';
import { dayKey, daysFromToday } from '../dates';
import { newId } from '../text';
import { byStartTime } from './schedule';
import type { BusyTime, FoundEvent } from './types';

const DAYS_AHEAD = 120;
const MAX_REPEATS = 5000;
const MAX_DATES_PER_EVENT = 400;
const MIDNIGHT = 24 * 60;

type CalendarEvent = { title: string; place: string; start: Date; end: Date };

/** Reads an .ics file, the format Google, Apple and Outlook calendars export. */
export async function readCalendarFile(text: string): Promise<FoundEvent[]> {
  const { default: ical } = await import('ical.js');
  const from = daysFromToday(0);
  const until = daysFromToday(DAYS_AHEAD);
  const datesByTitle = new Map<string, BusyTime[]>();

  try {
    for (const event of listEvents(ical, text, until)) {
      const title = event.title.slice(0, 60);
      const dates = datesByTitle.get(title) ?? [];
      const room = MAX_DATES_PER_EVENT - dates.length;
      dates.push(...splitByDay({ ...event, title }, from, until).slice(0, Math.max(0, room)));
      if (dates.length) datesByTitle.set(title, dates);
    }
  } catch {
    throw new Error('That calendar file couldn’t be read. Try exporting it again.');
  }

  if (!datesByTitle.size) throw new Error('No upcoming events in that calendar.');
  return [...datesByTitle].map(([title, dates]) => ({
    id: newId(),
    included: true,
    title,
    dates: dates.sort(byStartTime),
  }));
}

/** Every event in the file, with repeating ones written out until the given date. */
function* listEvents(ical: typeof ICAL, text: string, until: Date): Generator<CalendarEvent> {
  const calendar = new ical.Component(ical.parse(text));
  for (const zone of calendar.getAllSubcomponents('vtimezone')) ical.TimezoneService.register(zone);

  for (const component of calendar.getAllSubcomponents('vevent')) {
    const event = new ical.Event(component);
    const isAllDay = !event.startDate || event.startDate.isDate; // these don't block study time
    if (event.isRecurrenceException() || isAllDay || !blocksTime(component)) continue;

    if (!event.isRecurring()) {
      yield toCalendarEvent(event, event.startDate, event.endDate);
      continue;
    }

    const repeats = event.iterator();
    let time = repeats.next();
    for (let count = 0; time && count < MAX_REPEATS; count++) {
      if (time.toJSDate() > until) break;
      const { item, startDate, endDate } = event.getOccurrenceDetails(time);
      if (blocksTime(item.component)) yield toCalendarEvent(item, startDate, endDate);
      time = repeats.next();
    }
  }
}

/** Skips events that were cancelled or that the owner marked as "free". */
const blocksTime = (component: ICAL.Component) =>
  component.getFirstPropertyValue('status') !== 'CANCELLED' &&
  component.getFirstPropertyValue('transp') !== 'TRANSPARENT';

const toCalendarEvent = (event: ICAL.Event, start: ICAL.Time, end: ICAL.Time): CalendarEvent => ({
  title: event.summary || 'Busy',
  place: event.location || '',
  start: start.toJSDate(),
  end: end.toJSDate(),
});

/** Splits an event at midnight so each part blocks its own day. */
function splitByDay({ title, place, start, end }: CalendarEvent, from: Date, until: Date) {
  const parts: BusyTime[] = [];
  for (let partStart = start; partStart < end;) {
    const midnight = new Date(
      partStart.getFullYear(),
      partStart.getMonth(),
      partStart.getDate() + 1,
    );
    const endsToday = end < midnight;
    const partEnd = endsToday ? end : midnight;
    if (partEnd > from && partStart < until) {
      parts.push({
        title,
        day: dayKey(partStart),
        from: minutesIntoDay(partStart),
        to: endsToday ? minutesIntoDay(end) : MIDNIGHT,
        place: place.slice(0, 60) || undefined,
      });
    }
    partStart = midnight;
  }
  return parts;
}

const minutesIntoDay = (date: Date) => date.getHours() * 60 + date.getMinutes();
