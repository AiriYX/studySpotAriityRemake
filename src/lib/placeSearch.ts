// Finds places with Google when there is a Maps key, and with Photon when there isn't.

import { nearbyOnGoogle, searchGoogle } from './googlePlaces';
import { hasGoogleKey } from './map/googleMap';
import { nearbyOnPhoton, searchPhoton } from './photonPlaces';
import type { Place } from './places';
import type { LatLng } from './types';

const GIVE_UP_MS = 8000;

/** So a service that never answers shows as failed, instead of searching forever. */
function orGiveUp<T>(answer: Promise<T>): Promise<T> {
  const tooSlow = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('Place search took too long')), GIVE_UP_MS);
  });
  return Promise.race([answer, tooSlow]);
}

/** Matches for what you typed. */
export const searchPlaces = (query: string, me: LatLng | null, signal: AbortSignal) =>
  orGiveUp(hasGoogleKey ? searchGoogle(query, me) : searchPhoton(query, me, signal));

const NEARBY_KM = [1.5, 6]; // look further out only when there's little close by
const ENOUGH_PLACES = 3;

/** Cafés and libraries around a point, closest first. */
export async function nearbyStudyPlaces(near: LatLng) {
  const findNearby = hasGoogleKey ? nearbyOnGoogle : nearbyOnPhoton;
  let places: Place[] = [];
  for (const radius of NEARBY_KM) {
    places = await orGiveUp(findNearby(near, radius));
    if (places.length >= ENOUGH_PLACES) break;
  }
  return places;
}
