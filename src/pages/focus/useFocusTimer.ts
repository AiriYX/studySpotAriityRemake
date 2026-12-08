import { useEffect, useState } from 'react';
import { twoDigits } from '../../lib/dates';
import { addFinishedToday, readFinishedToday } from '../../lib/finishedToday';
import type { SessionWindow } from './togetherPhase';
import { useGroupTimer } from './useGroupTimer';
import { useSoloTimer, type TimerClock } from './useSoloTimer';
import { useTabTitle } from './useTabTitle';

export const FOCUS_MINUTES = [15, 25, 50];

/** Your own timer, or the group's when you pass their session. Counts what you finish today. */
export function useFocusTimer(groupSession: SessionWindow | null) {
  const [finishedToday, setFinishedToday] = useState(readFinishedToday);
  const countFinished = () => setFinishedToday(addFinishedToday());

  const solo = useSoloTimer(countFinished);
  const groupClock = useGroupTimer(groupSession, countFinished);
  const clock = groupClock ?? solo.clock;
  const timeText = clockText(clock.secondsLeft);

  // A solo timer that was running is paused when the group's clock takes over.
  const isTogether = groupSession !== null;
  useEffect(() => {
    if (isTogether) solo.buttons.pause();
  }, [isTogether]);

  useTabTitle(tabTitle(clock, timeText));

  return { ...clock, ...solo.buttons, shareLeft: shareLeft(clock), timeText, finishedToday };
}

/** How much of the clementine is uneaten, from 0 to 1. */
function shareLeft({ isDone, isWaiting, secondsLeft, totalSeconds }: TimerClock) {
  if (isDone) return 0;
  return isWaiting ? 1 : secondsLeft / totalSeconds;
}

function tabTitle({ isRunning, isBreak, isWaiting }: TimerClock, timeText: string) {
  if (isRunning) return `${timeText} ${isBreak ? 'break' : 'focus'}`;
  return isWaiting ? `${timeText} until start` : null;
}

/** 4:05 under an hour, 1:04:05 from an hour up (the wait before a session can be long). */
function clockText(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = twoDigits(seconds % 60);
  return hours ? `${hours}:${twoDigits(minutes)}:${rest}` : `${minutes}:${rest}`;
}
