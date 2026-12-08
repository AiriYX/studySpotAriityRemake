import type { LatLng } from '../types';
import type { MapPadding } from './theme';

/** What the pins need from a map, whichever provider draws it. */
export type MapEngine = {
  /** Where a place sits inside the map, in pixels. Null while the map is loading. */
  toPixels(place: LatLng): { x: number; y: number } | null;
  center(): LatLng;
  /** Zooms and moves so every place is in view. */
  fit(places: LatLng[], padding: MapPadding): void;
  /** Moves by this many pixels. */
  panBy(x: number, y: number): void;
  zoomBy(steps: number): void;
  destroy(): void;
};

/** Draws a map in the element. `onMove` runs whenever the pins need to be redrawn. */
export type StartMap = (
  element: HTMLElement,
  places: LatLng[],
  padding: MapPadding,
  onMove: () => void,
) => Promise<MapEngine>;
