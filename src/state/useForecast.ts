import { useEffect, useState } from 'react';
import type { SunTimes } from '../lib/sky';
import { loadForecast, type Forecast } from '../lib/weather';

const USUAL_SUN_TIMES: SunTimes = { rise: 7, set: 17.5 };

/** Loads the weather once. The app works without it. */
export function useForecast() {
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [sunTimes, setSunTimes] = useState(USUAL_SUN_TIMES);

  useEffect(() => {
    const request = new AbortController();
    loadForecast(request.signal)
      .then(result => {
        setForecast(result.forecast);
        if (result.sunTimes) setSunTimes(result.sunTimes);
      })
      .catch(() => {});
    return () => request.abort();
  }, []);

  return { forecast, sunTimes };
}
