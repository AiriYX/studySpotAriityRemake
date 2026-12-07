import { useEffect, useState } from 'react';
import { dayKey, slotKey, timeText } from '../lib/dates';
import { campusClock, toClockTime, toSkyHour } from '../lib/sky';
import { fallingNow } from '../lib/weather';
import { usePlanner } from './PlannerContext';

const ONE_MINUTE = 60_000;

export type LiveSky = ReturnType<typeof useLiveSky>;

/** The sky over campus right now, until someone drags the sun to another time. */
export function useLiveSky() {
  const { forecast, sunTimes } = usePlanner();
  const [clock, setClock] = useState(campusClock);
  const [draggedHour, setDraggedHour] = useState<number | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setClock(campusClock()), ONE_MINUTE);
    return () => clearInterval(timer);
  }, []);

  const weatherNow = forecast?.[slotKey(dayKey(new Date()), Math.floor(clock))];
  const liveHour = toSkyHour(clock, sunTimes);
  const isLive = draggedHour === null;

  return {
    liveHour,
    hour: draggedHour ?? liveHour,
    isLive,
    label: isLive
      ? `Live sky: ${timeText(Math.floor(clock * 60))} in New York${weatherNow ? `, ${weatherNow.temp}°` : ''}`
      : timeText(toNearestQuarterHour(toClockTime(draggedHour, sunTimes))),
    falling: fallingNow(weatherNow),
    dragTo: setDraggedHour,
    backToNow: () => setDraggedHour(null),
  };
}

/** A decimal hour -> minutes after midnight, rounded to 15. */
const toNearestQuarterHour = (clock: number) => Math.round(clock * 4) * 15;
