// Place search by Photon (OpenStreetMap data). Needs no key, so it's used when there's no Google one.

import { CAMPUS } from './config';
import { metersBetween, roughly, toPlaceKind, type Place, type PlaceMatch } from './places';
import type { LatLng } from './types';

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

/** Closer places come first. */
export async function searchPhoton(
  query: string,
  me: LatLng | null,
  signal: AbortSignal,
): Promise<PlaceMatch[]> {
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
  return toPlaces(features)
    .slice(0, 5)
    .map(place => ({
      key: place.key,
      name: place.name,
      address: place.address || place.kind,
      load: async () => place,
    }));
}

/** Cafés and libraries around a point, closest first. */
export async function nearbyOnPhoton(near: LatLng, radiusKm: number): Promise<Place[]> {
  const { lat, lng } = roughly(near);
  const url = new URL('https://photon.komoot.io/reverse');
  url.search = new URLSearchParams([
    ['lat', String(lat)],
    ['lon', String(lng)],
    ['radius', String(radiusKm)],
    ['limit', '30'],
    ['lang', 'en'],
    ['osm_tag', 'amenity:cafe'],
    ['osm_tag', 'amenity:library'],
  ]).toString();
  const response = await fetch(url);
  if (!response.ok) throw new Error('Place search failed');
  return toPlaces((await response.json()).features);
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
    kind: toPlaceKind([info.osm_value]),
    lat,
    lng,
  };
}
