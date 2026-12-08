// Place search by Google. The key needs "Places API (New)" turned on in Google Cloud.

import { CAMPUS } from './config';
import { loadGoogleMaps } from './map/googleMap';
import { roughly, toPlaceKind, type Place, type PlaceMatch } from './places';
import type { LatLng } from './types';

/** About 4 km each way, then 40 km when there's little close by. */
const SEARCH_DEGREES = [0.035, 0.35];
const ENOUGH_MATCHES = 3;
const MAX_MATCHES = 5;
const MAX_NAME = 60;

async function loadPlacesLibrary() {
  await loadGoogleMaps();
  return (await google.maps.importLibrary('places')) as google.maps.PlacesLibrary;
}

/** Google bills everything typed up to a pick as one search, if it shares a token. */
let searchToken: google.maps.places.AutocompleteSessionToken | undefined;

const boxAround = ({ lat, lng }: LatLng, reach: number) => ({
  north: lat + reach,
  south: lat - reach,
  east: lng + reach,
  west: lng - reach,
});

/** Walkable places come first, then the rest of the city. */
export async function searchGoogle(query: string, me: LatLng | null): Promise<PlaceMatch[]> {
  const { AutocompleteSuggestion, AutocompleteSessionToken } = await loadPlacesLibrary();
  searchToken ??= new AutocompleteSessionToken();
  const near = roughly(me ?? CAMPUS);
  const matches = new Map<string, PlaceMatch>();
  for (const reach of SEARCH_DEGREES) {
    const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
      input: query,
      locationRestriction: boxAround(near, reach),
      origin: near,
      language: 'en',
      sessionToken: searchToken,
    });
    const found = suggestions.flatMap(({ placePrediction }) => placePrediction ?? []);
    for (const prediction of closestBranchFirst(found)) {
      if (!matches.has(prediction.placeId)) matches.set(prediction.placeId, toMatch(prediction));
    }
    if (matches.size >= ENOUGH_MATCHES) break;
  }
  return [...matches.values()].slice(0, MAX_MATCHES);
}

const nameOf = (prediction: google.maps.places.PlacePrediction) =>
  (prediction.mainText ?? prediction.text).text;

/** Keeps Google's order, except that places with the same name go by distance. */
function closestBranchFirst(predictions: google.maps.places.PlacePrediction[]) {
  const names = predictions.map(nameOf);
  return [...predictions].sort(
    (a, b) =>
      names.indexOf(nameOf(a)) - names.indexOf(nameOf(b)) ||
      (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0),
  );
}

function toMatch(prediction: google.maps.places.PlacePrediction): PlaceMatch {
  const key = prediction.placeId;
  const name = nameOf(prediction).slice(0, MAX_NAME);
  const address = prediction.secondaryText?.text ?? '';

  async function load(): Promise<Place> {
    const { place } = await prediction.toPlace().fetchFields({ fields: ['location'] });
    searchToken = undefined;
    if (!place.location) throw new Error('This place has no location');
    return { key, name, address, kind: toPlaceKind(prediction.types), ...place.location.toJSON() };
  }
  return { key, name, address, load };
}

/** Cafés and libraries around a point, closest first. */
export async function nearbyOnGoogle(near: LatLng, radiusKm: number): Promise<Place[]> {
  const { Place } = await loadPlacesLibrary();
  const { places } = await Place.searchNearby({
    fields: ['displayName', 'location', 'shortFormattedAddress', 'types', 'businessStatus'],
    locationRestriction: { center: roughly(near), radius: radiusKm * 1000 },
    includedPrimaryTypes: ['cafe', 'coffee_shop', 'library'],
    rankPreference: 'DISTANCE',
    maxResultCount: 20,
    language: 'en',
  });
  return places.flatMap(place => {
    if (!place.displayName || !place.location || place.businessStatus !== 'OPERATIONAL') return [];
    return {
      key: place.id,
      name: place.displayName.slice(0, MAX_NAME),
      address: place.shortFormattedAddress ?? '',
      kind: toPlaceKind(place.types ?? []),
      ...place.location.toJSON(),
    };
  });
}
