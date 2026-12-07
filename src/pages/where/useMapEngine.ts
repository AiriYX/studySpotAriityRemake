import { useEffect, useRef, useState, type RefObject } from 'react';
import { hasGoogleKey, onGoogleKeyRejected, startGoogleMap } from '../../lib/map/googleMap';
import { startOpenMap } from '../../lib/map/openMap';
import type { MapEngine } from '../../lib/map/types';
import type { Spot } from '../../lib/types';

/** Starts Google Maps when there's a key, and the open map otherwise or if Google fails. */
export function useMapEngine(
  canvas: RefObject<HTMLDivElement | null>,
  spots: Spot[],
  selected: Spot | undefined,
) {
  const [engine, setEngine] = useState<MapEngine | null>(null);
  const [useGoogle, setUseGoogle] = useState(hasGoogleKey);
  const [failed, setFailed] = useState(false);
  const [, redrawPins] = useState(0);

  // The map starts once. After that the pins follow the live list by themselves.
  useEffect(() => {
    let isClosed = false;
    let started: MapEngine | null = null;
    const onMove = () => {
      if (!isClosed) redrawPins(count => count + 1);
    };
    onGoogleKeyRejected(() => setUseGoogle(false));

    const start = useGoogle ? startGoogleMap : startOpenMap;
    start(canvas.current!, spots, onMove)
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

  const isFirstSelection = useRef(true);
  useEffect(() => {
    if (isFirstSelection.current) {
      isFirstSelection.current = false;
      return;
    }
    if (selected && engine && !isInView(selected, engine, canvas.current!)) engine.panTo(selected);
  }, [selected?.id]);

  return { engine, failed };
}

/** True if the pin and its name, which sits to the right, are both inside the map. */
function isInView(spot: Spot, engine: MapEngine, { clientWidth, clientHeight }: HTMLElement) {
  const point = engine.toPixels(spot);
  if (!point) return true;
  const fitsAcross = point.x >= 40 && point.x <= clientWidth - 215;
  const fitsDown = point.y >= 60 && point.y <= clientHeight - 40;
  return fitsAcross && fitsDown;
}
