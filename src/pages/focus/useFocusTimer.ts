import { useEffect, useRef, useState } from 'react';
import { dayKey } from '../../lib/dates';
import { playChime, unlockAudio } from '../../lib/sound';
import { readJson, writeJson } from '../../lib/storage';

export const FOCUS_MINUTES = [15, 25, 50];
const FIRST_MINUTES = 25;
const BREAK_MINUTES = 5;
const FINISHED_KEY = 'studyspot-eaten';

/** Counts down a study session, then a break, and remembers how many you finished today. */
export function useFocusTimer() {
  const [focusMinutes, setFocusMinutes] = useState(FIRST_MINUTES);
  const [isBreak, setIsBreak] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(FIRST_MINUTES * 60);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [isDone, setIsDone] = useState(false);
  const [finishedToday, setFinishedToday] = useState(readFinishedToday);

  const isRunning = endsAt !== null;
  const totalSeconds = (isBreak ? BREAK_MINUTES : focusMinutes) * 60;
  const timeText = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;

  // Measures against the clock, so it stays right even if the tab is asleep for a while.
  useEffect(() => {
    if (endsAt === null) return;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft(seconds);
      if (seconds === 0) finish();
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [endsAt]);

  useTabTitle(isRunning ? `${timeText} ${isBreak ? 'break' : 'focus'}` : null);

  function finish() {
    setEndsAt(null);
    setIsDone(true);
    playChime();
    if (!isBreak) setFinishedToday(addFinishedToday());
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
    focusMinutes,
    isBreak,
    isRunning,
    isDone,
    isStarted: secondsLeft < totalSeconds,
    shareLeft: isDone ? 0 : secondsLeft / totalSeconds,
    timeText,
    finishedToday,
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
  };
}

/** Shows the time left in the browser tab, and puts the old title back afterwards. */
function useTabTitle(title: string | null) {
  const usualTitle = useRef(document.title);
  useEffect(() => {
    document.title = title ?? usualTitle.current;
  }, [title]);
  useEffect(
    () => () => {
      document.title = usualTitle.current;
    },
    [],
  );
}

function readFinishedToday() {
  const saved = readJson<{ day: string; n: number }>(localStorage, FINISHED_KEY);
  return saved?.day === dayKey(new Date()) ? Number(saved.n) || 0 : 0;
}

function addFinishedToday() {
  const count = readFinishedToday() + 1;
  writeJson(localStorage, FINISHED_KEY, { day: dayKey(new Date()), n: count });
  return count;
}
