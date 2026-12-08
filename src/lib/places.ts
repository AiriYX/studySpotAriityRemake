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

/** Is this search result the same place as a spot we already have? */
export const isSamePlace = (spot: Spot, place: Place) =>
  spot.name.toLowerCase() === place.name.toLowerCase() &&
  Math.hypot(spot.lat - place.lat, spot.lng - place.lng) < 0.003;

/** Hides your exact spot from other services. 3 decimals is about 100 meters, 2 is about 1 km. */
export const roughly = ({ lat, lng }: LatLng, decimals = 3): LatLng => ({
  lat: Number(lat.toFixed(decimals)),
  lng: Number(lng.toFixed(decimals)),
});

const SAME_REGION_METERS = 80_000;

/** The area to search: around you and campus, or just you when you're out of town. */
function searchArea(near: LatLng) {
  const corners = metersBetween(near, CAMPUS) < SAME_REGION_METERS ? [near, CAMPUS] : [near];
  const lats = corners.map(place => place.lat);
  const lngs = corners.map(place => place.lng);
  return [
    Math.min(...lngs) - 0.2,
    Math.min(...lats) - 0.15,
    Math.max(...lngs) + 0.2,
    Math.max(...lats) + 0.15,
  ].join();
}

/** Place search by Photon (OpenStreetMap data, no key). Closer places come first. */
export async function searchPlaces(
  query: string,
  me: LatLng | null,
  signal: AbortSignal,
): Promise<Place[]> {
  const near = roughly(me ?? CAMPUS);
  const { lat, lng } = near;
  const url = new URL('https://photon.komoot.io/api/');
  url.search = new URLSearchParams({
    q: query,
    lat: String(lat),
    lon: String(lng),
    zoom: '14',
    location_bias_scale: '0.1',
    bbox: searchArea(near),
    limit: '12',
    lang: 'en',
  }).toString();

  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Place search failed');
  const { features } = await response.json();
  return toPlaces(features).slice(0, 5);
}

const NEARBY_KM = [1.5, 6]; // look further out only when there's little close by
const ENOUGH_PLACES = 3;

/** Cafés and libraries around a point, closest first. Also from Photon. */
export async function nearbyStudyPlaces(near: LatLng): Promise<Place[]> {
  const { lat, lng } = roughly(near);
  let places: Place[] = [];
  for (const radius of NEARBY_KM) {
    const url = new URL('https://photon.komoot.io/reverse');
    url.search = new URLSearchParams([
      ['lat', String(lat)],
      ['lon', String(lng)],
      ['radius', String(radius)],
      ['limit', '30'],
      ['lang', 'en'],
      ['osm_tag', 'amenity:cafe'],
      ['osm_tag', 'amenity:library'],
    ]).toString();
    const response = await fetch(url);
    if (!response.ok) throw new Error('Place search failed');
    places = toPlaces((await response.json()).features);
    if (places.length >= ENOUGH_PLACES) break;
  }
  return places;
}

/** Skips places without a name and repeats. */
function toPlaces(features: any[]) {
  const places: Place[] = features.filter(f => f.properties.name).map(toPlace);
  const isFirstOfItsName = (place: Place, index: number) =>
    places.findIndex(p => p.name === place.name && p.address === place.address) === index;
  return places.filter(isFirstOfItsName);
}

function toPlace({ properties: info, geometry }: any): Place {
  const [lng, lat] = geometry.coordinates;
  const street = [info.housenumber, info.street].filter(Boolean).join(' ');
  return {
    key: `${info.osm_type}${info.osm_id}`,
    name: String(info.name).slice(0, 60),
    address: [street, info.district ?? info.city].filter(Boolean).join(', '),
    kind: toPlaceKind(info.osm_value),
    lat,
    lng,
  };
}

function toPlaceKind(type: string): PlaceKind {
  if (type === 'library') return 'Library';
  if (['cafe', 'coffee', 'bakery'].includes(type)) return 'Café';
  if (['park', 'garden'].includes(type)) return 'Outdoors';
  return 'Other';
}
