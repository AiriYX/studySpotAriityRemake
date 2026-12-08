import { useEffect, useRef, useState } from 'react';
import type { LatLng } from '../../lib/types';
import { usePlanner } from '../../state/PlannerContext';

const OPTIONS: PositionOptions = { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 };

/**
 * Follows where you are while the map is open. The browser asks for permission first.
 * `me` is null until it knows, and stays null if you say no. It's never saved or shared
 * with the group.
 */
export function useMyLocation() {
  const { say } = usePlanner();
  const [me, setMe] = useState<LatLng | null>(null);
  const watchId = useRef<number | null>(null);

  function stop() {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
  }

  /** `explain` shows a message if it doesn't work. */
  function start(explain: boolean) {
    if (!navigator.geolocation) {
      if (explain) say('This browser can’t share your location.');
      return;
    }
    stop();
    watchId.current = navigator.geolocation.watchPosition(
      ({ coords }) => setMe({ lat: coords.latitude, lng: coords.longitude }),
      ({ code, PERMISSION_DENIED }) => {
        if (!explain) return;
        explain = false; // once is enough
        say(
          code === PERMISSION_DENIED
            ? 'Location is blocked. Allow it for this site in your browser settings.'
            : 'Couldn’t find you. Try again in a moment.',
        );
      },
      OPTIONS,
    );
  }

  useEffect(() => {
    start(false);
    return stop;
  }, []);

  return { me, findMe: () => start(true) };
}
