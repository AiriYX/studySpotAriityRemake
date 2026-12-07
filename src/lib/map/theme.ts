import { CAMPUS } from '../config';
import type { LatLng } from '../types';

export const MAP_COLORS = {
  text: '#174B4C',
  land: '#FAF6E9',
  water: '#A9D3EE',
  park: '#CBDDB9',
  road: '#FFFFFF',
  roadEdge: '#E5DFCB',
  building: '#F0EAD8',
};

/** Space around the pins. The right side is wide because pin names sit there. */
export const MAP_PADDING = { top: 80, bottom: 40, left: 40, right: 190 };

/** The smallest box that holds every spot. */
export function boundsOf(spots: LatLng[]) {
  const places = spots.length ? spots : [CAMPUS];
  const lats = places.map(place => place.lat);
  const lngs = places.map(place => place.lng);
  return {
    west: Math.min(...lngs),
    east: Math.max(...lngs),
    south: Math.min(...lats),
    north: Math.max(...lats),
  };
}
