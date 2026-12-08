// Exams, quizzes, assignments and projects the student is counting down to.

import { dayKeyFromToday, daysUntil } from './dates';
import { readJson, removeKey, writeJson } from './storage';

/** Anything this close gets a highlighted card and a reminder banner. */
const SOON_DAYS = 3;

export const DUE_KINDS = ['Exam', 'Quiz', 'Assignment', 'Project'] as const;
export type DueKind = (typeof DUE_KINDS)[number];

export type DueItem = { id: string; title: string; kind: DueKind; day: string };

export const isDueItem = (item: any): item is DueItem =>
  typeof item?.id === 'string' &&
  item.id.length > 0 &&
  item.id.length <= 60 &&
  typeof item.title === 'string' &&
  item.title.trim().length > 0 &&
  item.title.length <= 60 &&
  DUE_KINDS.includes(item.kind) &&
  typeof item.day === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(item.day) &&
  Number.isFinite(Date.parse(`${item.day}T12:00:00Z`)) &&
  new Date(`${item.day}T12:00:00Z`).toISOString().slice(0, 10) === item.day;

export function loadDue(key: string): DueItem[] {
  const saved = readJson<unknown>(localStorage, key);
  return Array.isArray(saved) ? saved.filter(isDueItem) : [];
}

export const saveDue = (items: DueItem[], key: string) => writeJson(localStorage, key, items);
export const clearDue = (key: string) => removeKey(localStorage, key);

/** Everything due today or later, soonest first. */
export const upcomingDue = (items: DueItem[]) =>
  items
    .filter(item => item.day >= dayKeyFromToday(0))
    .sort((a, b) => a.day.localeCompare(b.day) || a.title.localeCompare(b.title));

export const isDueSoon = (item: DueItem) => daysUntil(item.day) <= SOON_DAYS;

/** "Due today", "1 day left", "3 days left" */
export function timeLeftText(day: string) {
  const days = daysUntil(day);
  if (days === 0) return 'Due today';
  return days === 1 ? '1 day left' : `${days} days left`;
}

export type DueMood = 'today' | 'soon' | 'later';

/** Picks the card colour and the face on the fruit. */
export function dueMood(item: DueItem): DueMood {
  if (daysUntil(item.day) === 0) return 'today';
  return isDueSoon(item) ? 'soon' : 'later';
}

/** "Today!", "1 day", "3 days" */
export function shortTimeLeft(day: string) {
  const days = daysUntil(day);
  if (days === 0) return 'Today!';
  return days === 1 ? '1 day' : `${days} days`;
}

// "See all" in the popout asks the home page to scroll to the countdown.
let wallRequested = false;

export const askForDueWall = () => {
  wallRequested = true;
};

export function takeDueWallRequest() {
  const requested = wallRequested;
  wallRequested = false;
  return requested;
}
