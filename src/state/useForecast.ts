import { useEffect, useState } from 'react';
import { CAMPUS } from '../lib/config';
import { roughly } from '../lib/places';
import type { SunTimes } from '../lib/sky';
import type { LatLng } from '../lib/types';
import { loadForecast, type Forecast } from '../lib/weather';

const USUAL_SUN_TIMES: SunTimes = { rise: 7, set: 17.5 };
const REFRESH_MS = 30 * 60 * 1000;

/** The weather where you are, or at City College when we don't know. Kept fresh. */
export function useForecast(me: LatLng | null) {
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [sunTimes, setSunTimes] = useState(USUAL_SUN_TIMES);
  /** Stays false until the forecast for your location has really arrived. */
  const [isForMe, setIsForMe] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Rounded, so walking around doesn't load it again and again.
  const { lat, lng } = roughly(me ?? CAMPUS, 2);
  const hasLocation = !!me;

  useEffect(() => {
    const request = new AbortController();
    const load = () => {
      setFailed(false);
      loadForecast({ lat, lng }, request.signal)
        .then(result => {
          setForecast(result.forecast);
          setIsForMe(hasLocation);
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
  }, [lat, lng, hasLocation, attempt]);

  return { forecast, isForMe, sunTimes, failed, reload: () => setAttempt(count => count + 1) };
}
