/** One class or event on one day. Times are minutes after midnight. */
export type BusyTime = { title: string; day: string; from: number; to: number; place?: string };

/** A class that repeats every week. Days run from 0 (Sunday) to 6. */
export type WeeklyTime = { days: number[]; from: number; to: number };

/**
 * Something found in a file, shown for review before it is saved.
 * PDFs give weekly classes. Calendar files give exact dates.
 */
export type FoundEvent = { id: string; included: boolean; title: string } & (
  { weekly: WeeklyTime; dates?: undefined } | { dates: BusyTime[]; weekly?: undefined }
);

/** A saved schedule. `start` and `end` are the hours the student is willing to study between. */
export type Schedule = { events: BusyTime[]; start: number; end: number };
