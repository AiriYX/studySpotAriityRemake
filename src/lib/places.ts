import { CAMPUS } from './config';
import type { LatLng, PlaceKind, Spot } from './types';

const METERS_PER_DEGREE = 111320;
const METERS_PER_MILE = 1609;
const WALKING_METERS_PER_MINUTE = 80;
const STREETS_DETOUR = 1.3; // streets are longer than a straight line

/** In a straight line. */
export function metersBetween(place: LatLng, from: LatLng) {
  const north = (place.lat - from.lat) * METERS_PER_DEGREE;
  const east = (place.lng - from.lng) * METERS_PER_DEGREE * Math.cos((from.lat * Math.PI) / 180);
  return Math.hypot(east, north);
}

/** How far to walk from you, or from campus when we don't know where you are. */
export function walkText(place: LatLng, me: LatLng | null) {
  const meters = metersBetween(place, me ?? CAMPUS);
  const minutes = Math.round((meters * STREETS_DETOUR) / WALKING_METERS_PER_MINUTE);
  if (minutes < 2) return me ? 'right by you' : 'on campus';
  if (minutes > 90) return `${Math.round(meters / METERS_PER_MILE)} miles away`;
  return `${minutes} min walk`;
}

export function googleMapsUrl(spot: Spot) {
  const query = spot.custom ? `${spot.lat},${spot.lng}` : `${spot.name}, New York`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** A search result that isn't on the group's list yet. */
export type Place = LatLng & { key: string; name: string; address: string; kind: PlaceKind };

/** A match while you type. Its exact location is only looked up once you pick it. */
export type PlaceMatch = { key: string; name: string; address: string; load: () => Promise<Place> };

/** Is this search result the same place as a spot we already have? */
export const isSamePlace = (spot: Spot, place: Place) =>
  spot.name.toLowerCase() === place.name.toLowerCase() &&
  Math.hypot(spot.lat - place.lat, spot.lng - place.lng) < 0.003;

/** Hides your exact spot from other services. 3 decimals is about 100 meters, 2 is about 1 km. */
export const roughly = ({ lat, lng }: LatLng, decimals = 3): LatLng => ({
  lat: Number(lat.toFixed(decimals)),
  lng: Number(lng.toFixed(decimals)),
});

const CAFE_TYPES = ['cafe', 'coffee', 'coffee_shop', 'bakery'];
const OUTDOOR_TYPES = ['park', 'garden', 'city_park'];

/** Sorts the types used by Google and OpenStreetMap into our four kinds. */
export function toPlaceKind(types: string[]): PlaceKind {
  if (types.includes('library')) return 'Library';
  if (types.some(type => CAFE_TYPES.includes(type))) return 'Café';
  if (types.some(type => OUTDOOR_TYPES.includes(type))) return 'Outdoors';
  return 'Other';
}
