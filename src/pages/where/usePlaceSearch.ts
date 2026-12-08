import { useEffect, useState } from 'react';
import type { PlaceMatch } from '../../lib/places';
import { searchPlaces } from '../../lib/placeSearch';
import type { LatLng } from '../../lib/types';

export const MIN_SEARCH_LENGTH = 3;
const TYPING_PAUSE_MS = 350;

/** Searches once you pause typing. `places` is null until results arrive. */
export function usePlaceSearch(query: string, me: LatLng | null) {
  const [places, setPlaces] = useState<PlaceMatch[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setPlaces(null);
    setFailed(false);
    if (query.length < MIN_SEARCH_LENGTH) return;

    const request = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const matches = await searchPlaces(query, me, request.signal);
        if (!request.signal.aborted) setPlaces(matches);
      } catch {
        if (request.signal.aborted) return; // they kept typing
        setFailed(true);
        setPlaces([]);
      }
    }, TYPING_PAUSE_MS);

    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [query]);

  return { places, failed };
}
