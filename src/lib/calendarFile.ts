import { twoDigits } from './dates';
import { newId } from './text';
import type { Decided } from './types';

/** Saves the session as an .ics file, which Google, Apple and Outlook calendars all open. */
export function downloadCalendarFile(title: string, session: Decided) {
  const file = new Blob([calendarText(title, session)], { type: 'text/calendar' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'study-session.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function calendarText(title: string, { day, hour, len, spot }: Decided) {
  const timeAt = (h: number) => `${day.replace(/-/g, '')}T${twoDigits(h)}0000`;
  const createdAt = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Studyspot//EN',
    'BEGIN:VEVENT',
    `UID:${newId()}@studyspot`,
    `DTSTAMP:${createdAt}`,
    `DTSTART:${timeAt(hour)}`,
    `DTEND:${timeAt(hour + len)}`,
    `SUMMARY:${escapeText(title)}`,
    `LOCATION:${escapeText(spot.name)}`,
    `GEO:${spot.lat};${spot.lng}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/** Backslashes, semicolons and commas have a meaning in .ics files. */
const escapeText = (text: string) => text.replace(/([\;,])/g, '\\$1').replace(/\r?\n/g, ' ');
