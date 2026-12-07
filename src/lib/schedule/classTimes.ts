// Finds days and times in text like "MoWe 2:00PM - 3:15PM" or "TR 11-12:15".

/** One day, from "Wednesdays" down to "W". Longer spellings come first so they win. */
const DAY = [
  '(?:Mondays?|Tuesdays?|Wednesdays?|Thursdays?|Fridays?|Saturdays?|Sundays?',
  'Thurs|Tues|Thur|Mon|Tue|Wed|Thu|Fri|Sat|Sun|MON|TUE|WED|THU|FRI|SAT|SUN',
  'Mo|Tu|We|Th|Fr|Sa|Su|M|T|W|R|F)',
].join('|');
const DAYS = `${DAY}(?:[\\s,/&.]*${DAY})*`;
const DAYS_AT_END = new RegExp(`(?:^|[\\s(:|,])(${DAYS})[\\s,:.|]*$`);
const DAYS_AT_START = new RegExp(`^[\\s,:|(]*(${DAYS})(?![A-Za-z])`);

/** A column heading in a week grid: "Mon", "Monday 12/7", "Tue Dec 8". */
const DAY_HEADING = /^(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?(\s+[\d/]+|\s+[a-z]{3}\s+\d+)?$/i;

const TIME_RANGE = new RegExp(
  [
    /(?<startHour>\d{1,2})(?::(?<startMinute>\d{2}))?\s*(?<startHalf>[ap])?\.?(?:m\.?)?/,
    /\s*(?:-|–|—|to)\s*/,
    /(?<endHour>\d{1,2})(?::(?<endMinute>\d{2}))?\s*(?:(?<endHalf>[ap])\.?m?\.?)?/,
    /(?![\w/])/,
  ]
    .map(part => part.source)
    .join(''),
  'gi',
);

const HALF_DAY = 12 * 60;

/** Times in minutes after midnight, plus the text on either side. */
export type TimeRange = { from: number; to: number; before: string; after: string };

export function findTimeRanges(text: string): TimeRange[] {
  return [...text.matchAll(TIME_RANGE)].flatMap(match => {
    const range = toMinutes(match.groups!);
    if (!range) return [];
    const before = text.slice(0, match.index);
    const after = text.slice(match.index + match[0].length);
    return [{ ...range, before, after }];
  });
}

/** Works out AM or PM when it's missing. Returns null if the numbers can't be a class. */
function toMinutes(parts: Record<string, string | undefined>) {
  const { startMinute, endMinute } = parts;
  const startHalf = parts.startHalf?.toLowerCase();
  const endHalf = parts.endHalf?.toLowerCase();
  if (!startMinute && !endMinute && !startHalf && !endHalf) return null; // "2-3" could be anything

  const startHour = Number(parts.startHour);
  const endHour = Number(parts.endHour);
  if (startHour > 23 || endHour > 23) return null;
  if (Number(startMinute ?? 0) > 59 || Number(endMinute ?? 0) > 59) return null;

  const to = toMinuteOfDay(endHour, endMinute, endHalf ?? (startHalf === 'p' ? 'p' : undefined));
  let from = toMinuteOfDay(startHour, startMinute, startHalf ?? endHalf);
  if (!startHalf && from >= to) from -= HALF_DAY; // "11 - 12:15 PM" starts in the morning
  return from >= 0 && to > from && to - from <= HALF_DAY ? { from, to } : null;
}

function toMinuteOfDay(hour: number, minute = '0', half?: string) {
  return to24Hour(hour, half) * 60 + Number(minute);
}

function to24Hour(hour: number, half?: string) {
  if (half) return (hour % 12) + (half === 'p' ? 12 : 0);
  return hour >= 1 && hour <= 7 ? hour + 12 : hour; // classes rarely start at 3 AM
}

/** Days written right before or after a time. `lead` is the text in front of both. */
export function findDaysBeside({ before, after }: TimeRange) {
  const daysBefore = before.match(DAYS_AT_END);
  if (daysBefore) return { days: toDays(daysBefore[1]), lead: before.slice(0, daysBefore.index) };
  const daysAfter = after.match(DAYS_AT_START);
  if (daysAfter) return { days: toDays(daysAfter[1]), lead: before };
  return null;
}

/** "MoWe" -> [1, 3] */
const toDays = (text: string) =>
  uniqueSorted((text.match(new RegExp(DAY, 'g')) ?? []).map(toDayNumber));

export const isDayHeading = (text: string) => DAY_HEADING.test(text.trim());

/** Sunday is 0. Many schools write Thursday as "R". */
export function toDayNumber(name: string) {
  const text = name.trim().toLowerCase();
  if (text === 'r' || text.startsWith('th')) return 4;
  if (text.startsWith('su')) return 0;
  if (text.startsWith('sa')) return 6;
  return 'smtwrf'.indexOf(text[0]);
}

export const uniqueSorted = (days: number[]) => [...new Set(days)].sort();
