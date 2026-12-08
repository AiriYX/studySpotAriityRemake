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

const EDGE = 28;
const ROOM_FOR_NAMES = 200; // pin names sit on the right

/** Space to leave around the pins, including any part of the map under the panel. */
export function mapPadding(map: HTMLElement, panel: HTMLElement | null) {
  const mapBox = map.getBoundingClientRect();
  const panelBox = panel?.getBoundingClientRect();
  const isOnTop = !!panelBox?.width && panelBox.top < mapBox.bottom - 1;
  const covered = isOnTop ? panelBox.right - mapBox.left : 0;
  return {
    top: 48,
    bottom: EDGE,
    left: covered + EDGE,
    right: Math.min(ROOM_FOR_NAMES, mapBox.width * 0.35),
  };
}
export type MapPadding = ReturnType<typeof mapPadding>;

const SMALLEST_BOX = 0.006; // degrees, so one lonely pin doesn't zoom in to the pavement

/** A box that holds every place. */
export function boundsOf(spots: LatLng[]) {
  const places = spots.length ? spots : [CAMPUS];
  const lats = places.map(place => place.lat);
  const lngs = places.map(place => place.lng);
  const [south, north] = widen(Math.min(...lats), Math.max(...lats));
  const [west, east] = widen(Math.min(...lngs), Math.max(...lngs));
  return { west, east, south, north };
}

function widen(low: number, high: number) {
  const extra = Math.max(0, SMALLEST_BOX - (high - low)) / 2;
  return [low - extra, high + extra];
}
