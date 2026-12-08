import type { Session } from '../../lib/types';

export const TOGETHER_FOCUS_MINUTES = 25;
export const TOGETHER_BREAK_MINUTES = 5;

/** When the group's session starts and ends, as clock times on this device. */
export type SessionWindow = { startsAt: number; endsAt: number };

/** Where the group is right now: before the start, in a focus or break block, or past the end. */
export type TogetherPhase =
  | { kind: 'waiting'; secondsLeft: number }
  | { kind: 'focus' | 'break'; secondsLeft: number; totalSeconds: number; block: number }
  | { kind: 'over' };

/** Turns a decided session ("2026-12-10", hour 16, 2 hours) into start and end times. */
export function sessionWindow({ day, hour, len }: Session): SessionWindow | null {
  const [year, month, date] = day.split('-').map(Number);
  const startsAt = new Date(year, month - 1, date, hour).getTime();
  if (Number.isNaN(startsAt)) return null;
  return { startsAt, endsAt: startsAt + len * 60 * 60 * 1000 };
}

/**
 * Works out the phase from the clock alone, so everyone with the same session
 * sees the same thing, even if they open the page halfway through.
 */
export function togetherPhase({ startsAt, endsAt }: SessionWindow, now: number): TogetherPhase {
  if (now < startsAt) return { kind: 'waiting', secondsLeft: Math.ceil((startsAt - now) / 1000) };
  if (now >= endsAt) return { kind: 'over' };

  const focusSeconds = TOGETHER_FOCUS_MINUTES * 60;
  const cycleSeconds = focusSeconds + TOGETHER_BREAK_MINUTES * 60;
  const elapsed = Math.floor((now - startsAt) / 1000);
  const block = Math.floor(elapsed / cycleSeconds);
  const into = elapsed % cycleSeconds;

  const kind = into < focusSeconds ? 'focus' : 'break';
  const blockEnd = kind === 'focus' ? focusSeconds : cycleSeconds;
  // The last block is cut short if the session ends in the middle of it.
  const secondsLeft = Math.min(blockEnd - into, Math.ceil((endsAt - now) / 1000));
  const totalSeconds = kind === 'focus' ? focusSeconds : cycleSeconds - focusSeconds;
  return { kind, secondsLeft, totalSeconds, block };
}
