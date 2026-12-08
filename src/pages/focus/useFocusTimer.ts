import { useEffect, useRef, useState } from 'react';
import { dayKey } from '../../lib/dates';
import { playChime, unlockAudio } from '../../lib/sound';
import { readJson, writeJson } from '../../lib/storage';
import {
  TOGETHER_FOCUS_MINUTES,
  togetherPhase,
  type SessionWindow,
} from './togetherPhase';

export const FOCUS_MINUTES = [15, 25, 50];
const FIRST_MINUTES = 25;
const BREAK_MINUTES = 5;
const FINISHED_KEY = 'studyspot-eaten';

/**
 * Counts down a study session, then a break, and remembers how many you finished today.
 * Pass the group's session to study together: then the phase comes from the clock
 * instead of from the buttons, and everyone with the same session sees the same time.
 */
export function useFocusTimer(together: SessionWindow | null = null) {
  const [focusMinutes, setFocusMinutes] = useState(FIRST_MINUTES);
  const [isBreak, setIsBreak] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(FIRST_MINUTES * 60);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [isDone, setIsDone] = useState(false);
  const [finishedToday, setFinishedToday] = useState(readFinishedToday);
  const [, redraw] = useState(0);

  const isTogether = together !== null;
  const isRunning = endsAt !== null;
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
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [endsAt]);

  // Studying together: the page redraws often, and each draw reads the clock.
  const startsAtTogether = together?.startsAt;
  const endsAtTogether = together?.endsAt;
  useEffect(() => {
    if (startsAtTogether === undefined) return;
    const timer = setInterval(() => redraw(n => n + 1), 250);
    return () => clearInterval(timer);
  }, [startsAtTogether, endsAtTogether]);

  // A solo timer that was running is paused when the group's clock takes over.
  useEffect(() => {
    if (isTogether) setEndsAt(null);
  }, [isTogether]);

  const phase = together ? togetherPhase(together, Date.now()) : null;
  const live = phase?.kind === 'focus' || phase?.kind === 'break' ? phase : null;
  const waiting = phase?.kind === 'waiting' ? phase : null;

  // Chime when the group's phase changes, and count a clementine when a focus block ends.
  // The first look at the session doesn't count, so joining late is quiet.
  const phaseKey = !phase
    ? ''
    : phase.kind === 'over' || phase.kind === 'waiting'
      ? phase.kind
      : `${phase.block}-${phase.kind}`;
  const lastKey = useRef('');
  useEffect(() => {
    const before = lastKey.current;
    lastKey.current = phaseKey;
    if (!before || !phaseKey || before === phaseKey) return;
    if (phaseKey !== 'waiting') playChime();
    if (before.endsWith('focus')) setFinishedToday(addFinishedToday());
  }, [phaseKey]);

  const shownBreak = isTogether ? live?.kind === 'break' : isBreak;
  const shownDone = isTogether ? phase?.kind === 'over' : isDone;
  const shownRunning = isTogether ? live !== null : isRunning;
  const shownSeconds = isTogether ? (live?.secondsLeft ?? waiting?.secondsLeft ?? 0) : secondsLeft;
  const shownTotal = isTogether
    ? (live?.totalSeconds ?? TOGETHER_FOCUS_MINUTES * 60)
    : totalSeconds;
  const timeText = clock(shownSeconds);

  useTabTitle(
    shownRunning
      ? `${timeText} ${shownBreak ? 'break' : 'focus'}`
      : waiting
        ? `${timeText} until start`
        : null,
  );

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
    focusMinutes: isTogether ? TOGETHER_FOCUS_MINUTES : focusMinutes,
    isBreak: shownBreak,
    isRunning: shownRunning,
    isDone: shownDone,
    isStarted: isTogether ? live !== null : secondsLeft < totalSeconds,
    shareLeft: shownDone ? 0 : waiting ? 1 : shownSeconds / shownTotal,
    timeText,
    finishedToday,
    /** True while the group's clock is in charge. The solo buttons don't apply then. */
    isTogether,
    /** True before the group's session has begun. */
    isWaiting: waiting !== null,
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

/** 4:05 under an hour, 1:04:05 from an hour up (the wait before a session can be long). */
function clock(seconds: number) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours
    ? `${hours}:${pad(minutes)}:${pad(seconds % 60)}`
    : `${minutes}:${pad(seconds % 60)}`;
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
