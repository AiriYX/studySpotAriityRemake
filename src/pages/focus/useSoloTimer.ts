import { useEffect, useState } from 'react';
import { playChime, unlockAudio } from '../../lib/sound';

const FIRST_MINUTES = 25;
const BREAK_MINUTES = 5;
const TICK_MS = 250;

/** Your own timer, run with the buttons: a focus session, then a break. */
export function useSoloTimer(onFocusFinished: () => void) {
  const [focusMinutes, setFocusMinutes] = useState(FIRST_MINUTES);
  const [isBreak, setIsBreak] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(FIRST_MINUTES * 60);
  /** The clock time it runs out, or null while it's stopped. */
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [isDone, setIsDone] = useState(false);

  const totalSeconds = (isBreak ? BREAK_MINUTES : focusMinutes) * 60;

  // Measures against the clock, so it stays right even if the tab is asleep for a while.
  useEffect(() => {
    if (endsAt === null) return;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft(seconds);
      if (seconds === 0) finish();
    };
    tick();
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, [endsAt]);

  function finish() {
    setEndsAt(null);
    setIsDone(true);
    playChime();
    if (!isBreak) onFocusFinished();
  }

  function reset(minutes: number, isBreak: boolean) {
    setIsBreak(isBreak);
    setSecondsLeft(minutes * 60);
    setEndsAt(null);
    setIsDone(false);
  }

  function countDown(seconds: number) {
    unlockAudio(); // so the chime can ring later
    setEndsAt(Date.now() + seconds * 1000);
  }

  return {
    clock: {
      focusMinutes,
      isBreak,
      isRunning: endsAt !== null,
      isDone,
      isStarted: secondsLeft < totalSeconds,
      isWaiting: false,
      secondsLeft,
      totalSeconds,
    },
    buttons: {
      start: () => countDown(secondsLeft),
      pause: () => setEndsAt(null),
      startOver: () => reset(isBreak ? BREAK_MINUTES : focusMinutes, isBreak),
      setUpFocus: (minutes = focusMinutes) => {
        setFocusMinutes(minutes);
        reset(minutes, false);
      },
      startBreak: () => {
        reset(BREAK_MINUTES, true);
        countDown(BREAK_MINUTES * 60);
      },
    },
  };
}

/** What a timer shows. The group's timer has the same shape. */
export type TimerClock = ReturnType<typeof useSoloTimer>['clock'];
