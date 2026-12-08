import { useEffect, useRef, useState, type RefObject } from 'react';
import { hasGoogleKey, onGoogleKeyRejected, startGoogleMap } from '../../lib/map/googleMap';
import { startOpenMap } from '../../lib/map/openMap';
import { mapPadding, type MapPadding } from '../../lib/map/theme';
import type { MapEngine } from '../../lib/map/types';
import { metersBetween } from '../../lib/places';
import type { LatLng, Spot } from '../../lib/types';

const NEARBY_METERS = 4000;

type Options = {
  canvas: RefObject<HTMLDivElement | null>;
  panel: RefObject<HTMLElement | null>;
  spots: Spot[];
  selected: Spot | undefined;
  me: LatLng | null;
};

/** Starts Google Maps when there's a key, and the open map otherwise or if Google fails. */
export function useMapEngine({ canvas, panel, spots, selected, me }: Options) {
  const [engine, setEngine] = useState<MapEngine | null>(null);
  const [useGoogle, setUseGoogle] = useState(hasGoogleKey);
  const [failed, setFailed] = useState(false);
  const [, redrawPins] = useState(0);
  const getPadding = () => mapPadding(canvas.current!, panel.current);

  // The map starts once. After that the pins follow the live list by themselves.
  useEffect(() => {
    let isClosed = false;
    let started: MapEngine | null = null;
    const onMove = () => {
      if (!isClosed) redrawPins(count => count + 1);
    };
    onGoogleKeyRejected(() => setUseGoogle(false));

    const start = useGoogle ? startGoogleMap : startOpenMap;
    start(canvas.current!, placesToShow(spots, me), getPadding(), onMove)
      .then(result => {
        if (isClosed) return result.destroy();
        started = result;
        setEngine(result);
      })
      .catch(() => {
        if (isClosed) return;
        if (useGoogle) setUseGoogle(false);
        else setFailed(true);
      });

    return () => {
      isClosed = true;
      started?.destroy();
      setEngine(null);
    };
  }, [useGoogle]);

  function showMe() {
    if (engine && me) engine.fit(placesToShow(spots, me), getPadding());
  }

  // Go to you once, as soon as both the map and your location are ready.
  const isLocated = !!me;
  useEffect(showMe, [engine, isLocated]);

  const isFirstSelection = useRef(true);
  useEffect(() => {
    if (isFirstSelection.current) {
      isFirstSelection.current = false;
      return;
    }
    if (selected && engine) bringIntoView(selected, engine, canvas.current!, getPadding());
  }, [selected?.id]);

  return { engine, failed, showMe };
}

/** You and any spots you could reasonably walk to, or every spot when we don't know where you are. */
function placesToShow(spots: Spot[], me: LatLng | null): LatLng[] {
  if (!me) return spots;
  return [me, ...spots.filter(spot => metersBetween(me, spot) < NEARBY_METERS)];
}

/** Slides the map if the pin or its name is cut off or under the panel. */
function bringIntoView(
  spot: Spot,
  engine: MapEngine,
  { clientWidth, clientHeight }: HTMLElement,
  { top, right, bottom, left }: MapPadding,
) {
  const point = engine.toPixels(spot);
  if (!point) return;
  const fitsAcross = point.x >= left && point.x <= clientWidth - right;
  const fitsDown = point.y >= top && point.y <= clientHeight - bottom;
  if (fitsAcross && fitsDown) return;
  const middle = { x: (left + clientWidth - right) / 2, y: (top + clientHeight - bottom) / 2 };
  engine.panBy(point.x - middle.x, point.y - middle.y);
}
