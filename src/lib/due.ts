// Exams, quizzes, homework and assignments the student is counting down to. Saved in this browser.

import { dayKeyFromToday, daysUntil } from './dates';
import { readJson, writeJson } from './storage';

const DUE_KEY = 'studyspot-due';
/** Anything this close gets a highlighted card and a reminder banner. */
const SOON_DAYS = 3;

export const DUE_KINDS = ['Exam', 'Quiz', 'Homework', 'Assignment'] as const;
export type DueKind = (typeof DUE_KINDS)[number];

export type DueItem = { id: string; title: string; kind: DueKind; day: string };

const isDueItem = (item: any): item is DueItem =>
  typeof item?.id === 'string' &&
  typeof item.title === 'string' &&
  DUE_KINDS.includes(item.kind) &&
  /^\d{4}-\d{2}-\d{2}$/.test(item.day);

export function loadDue(): DueItem[] {
  const saved = readJson<unknown>(localStorage, DUE_KEY);
  return Array.isArray(saved) ? saved.filter(isDueItem) : [];
}

export const saveDue = (items: DueItem[]) => writeJson(localStorage, DUE_KEY, items);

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
