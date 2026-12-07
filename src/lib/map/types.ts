import type { LatLng, Spot } from '../types';

/** What the pins need from a map, whichever provider draws it. */
export type MapEngine = {
  /** Where a place sits inside the map, in pixels. Null while the map is loading. */
  toPixels(place: LatLng): { x: number; y: number } | null;
  center(): LatLng;
  panTo(place: LatLng): void;
  zoomBy(steps: number): void;
  destroy(): void;
};

/** Draws a map in the element. `onMove` runs whenever the pins need to be redrawn. */
export type StartMap = (
  element: HTMLElement,
  spots: Spot[],
  onMove: () => void,
) => Promise<MapEngine>;
