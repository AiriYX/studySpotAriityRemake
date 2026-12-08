import { useEffect, useRef, useState } from 'react';
import type { LatLng } from '../lib/types';

const QUICK: PositionOptions = { timeout: 15_000, maximumAge: 10 * 60_000 };
const EXACT: PositionOptions = { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 };

/**
 * Where you are, for the weather and the map. The browser asks for permission first.
 * `me` is null until it knows, and stays null if you say no. It's never saved or shared
 * with the group. Nobody is asked while `isOn` is false.
 */
export function useMyLocation(isOn: boolean, say: (message: string) => void) {
  const [me, setMe] = useState<LatLng | null>(null);
  const isOnNow = useRef(isOn);
  isOnNow.current = isOn;

  function onFound({ coords }: GeolocationPosition) {
    if (isOnNow.current) setMe({ lat: coords.latitude, lng: coords.longitude });
  }

  // Look once, quietly. The app works without it.
  useEffect(() => {
    if (isOn) navigator.geolocation?.getCurrentPosition(onFound, () => {}, QUICK);
    else setMe(null);
  }, [isOn]);

  /** For a button: looks again, and explains if it doesn't work. */
  function findMe() {
    if (!navigator.geolocation) return say('This browser can’t share your location.');
    navigator.geolocation.getCurrentPosition(onFound, error => say(problemText(error)), EXACT);
  }

  /** Keeps up with you as you walk. Returns a function that stops it. */
  function followMe() {
    const watchId = navigator.geolocation?.watchPosition(onFound, () => {}, EXACT);
    return () => {
      if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
    };
  }

  return { me, findMe, followMe };
}

function problemText({ code, PERMISSION_DENIED }: GeolocationPositionError) {
  if (code !== PERMISSION_DENIED) return 'Couldn’t find you. Try again in a moment.';
  if (isSafari() && location.protocol === 'http:') {
    return 'Location is blocked. Safari may only share it on https pages, so try Chrome here.';
  }
  return 'Location is blocked. Allow it for this site in your browser settings.';
}

/** Other browsers have "Safari" in their name too. */
const isSafari = () =>
  /safari/i.test(navigator.userAgent) &&
  !/chrome|chromium|crios|fxios|android/i.test(navigator.userAgent);
