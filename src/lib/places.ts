import { CAMPUS } from './config';
import type { LatLng, PlaceKind, Spot } from './types';

const METERS_PER_DEGREE = 111320;
const WALKING_METERS_PER_MINUTE = 80;
const STREETS_DETOUR = 1.3; // streets are longer than a straight line

function walkMinutes(place: LatLng) {
  const north = (place.lat - CAMPUS.lat) * METERS_PER_DEGREE;
  const east =
    (place.lng - CAMPUS.lng) * METERS_PER_DEGREE * Math.cos((CAMPUS.lat * Math.PI) / 180);
  return Math.round((Math.hypot(east, north) * STREETS_DETOUR) / WALKING_METERS_PER_MINUTE);
}

export function walkText(place: LatLng) {
  const minutes = walkMinutes(place);
  if (minutes < 2) return 'on campus';
  if (minutes > 90) return 'far away';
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

/** Place search by Photon (OpenStreetMap data, no key), kept to the area around campus. */
export async function searchPlaces(query: string, signal: AbortSignal): Promise<Place[]> {
  const { lat, lng } = CAMPUS;
  const url = new URL('https://photon.komoot.io/api/');
  url.search = new URLSearchParams({
    q: query,
    lat: String(lat),
    lon: String(lng),
    zoom: '14',
    location_bias_scale: '0.1',
    bbox: [lng - 0.2, lat - 0.15, lng + 0.2, lat + 0.15].join(),
    limit: '12',
    lang: 'en',
  }).toString();

  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Place search failed');
  const { features } = await response.json();
  const places: Place[] = features.filter((f: any) => f.properties.name).map(toPlace);

  const isFirstOfItsName = (place: Place, index: number) =>
    places.findIndex(p => p.name === place.name && p.address === place.address) === index;
  return places.filter(isFirstOfItsName).slice(0, 5);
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
