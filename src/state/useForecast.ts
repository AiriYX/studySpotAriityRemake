import { useEffect, useState } from 'react';
import type { SunTimes } from '../lib/sky';
import { loadForecast, type Forecast } from '../lib/weather';

const USUAL_SUN_TIMES: SunTimes = { rise: 7, set: 17.5 };
const REFRESH_MS = 30 * 60 * 1000;

/** Loads the weather and keeps it fresh. The app works without it. */
export function useForecast() {
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [sunTimes, setSunTimes] = useState(USUAL_SUN_TIMES);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    const load = () => {
      setFailed(false);
      loadForecast(request.signal)
        .then(result => {
          setForecast(result.forecast);
          if (result.sunTimes) setSunTimes(result.sunTimes);
        })
        .catch(() => {
          if (!request.signal.aborted) setFailed(true);
        });
    };
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      clearInterval(timer);
      request.abort();
    };
  }, [attempt]);

  return { forecast, sunTimes, failed, reload: () => setAttempt(count => count + 1) };
}
