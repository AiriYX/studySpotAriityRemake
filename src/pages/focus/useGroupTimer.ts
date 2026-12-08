import { useEffect, useRef, useState } from 'react';
import { playChime } from '../../lib/sound';
import {
  TOGETHER_FOCUS_MINUTES,
  togetherPhase,
  type SessionWindow,
  type TogetherPhase,
} from './togetherPhase';
import type { TimerClock } from './useSoloTimer';

const TICK_MS = 250;

/**
 * The group's timer. It has no buttons: the phase comes from the clock, so everyone
 * with the same session sees the same time. Null when you're studying solo.
 */
export function useGroupTimer(
  session: SessionWindow | null,
  onFocusFinished: () => void,
): TimerClock | null {
  // The page redraws often, and each draw reads the clock.
  const [, redraw] = useState(0);
  const startsAt = session?.startsAt;
  const endsAt = session?.endsAt;
  useEffect(() => {
    if (startsAt === undefined) return;
    const timer = setInterval(() => redraw(n => n + 1), TICK_MS);
    return () => clearInterval(timer);
  }, [startsAt, endsAt]);

  const phase = session && togetherPhase(session, Date.now());

  // Chime when the phase changes, and count a clementine when a focus block ends.
  // The first look at the session doesn't count, so joining late is quiet.
  const name = phase ? phaseName(phase) : '';
  const lastName = useRef('');
  useEffect(() => {
    const before = lastName.current;
    lastName.current = name;
    if (!before || !name || before === name) return;
    if (name !== 'waiting') playChime();
    if (before.endsWith('focus')) onFocusFinished();
  }, [name]);

  return phase && toClock(phase);
}

/** "waiting", "over", or a numbered block like "2-focus". */
const phaseName = (phase: TogetherPhase) =>
  'block' in phase ? `${phase.block}-${phase.kind}` : phase.kind;

function toClock(phase: TogetherPhase): TimerClock {
  const isInBlock = 'block' in phase;
  return {
    focusMinutes: TOGETHER_FOCUS_MINUTES,
    isBreak: phase.kind === 'break',
    isRunning: isInBlock,
    isDone: phase.kind === 'over',
    isStarted: isInBlock,
    isWaiting: phase.kind === 'waiting',
    secondsLeft: phase.kind === 'over' ? 0 : phase.secondsLeft,
    totalSeconds: isInBlock ? phase.totalSeconds : TOGETHER_FOCUS_MINUTES * 60,
  };
}
