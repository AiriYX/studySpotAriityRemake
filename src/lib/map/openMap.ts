import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { boundsOf, MAP_COLORS } from './theme';
import type { LatLng } from '../types';
import type { StartMap } from './types';

const MAX_ZOOM = 15.5;
const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

/** The default map: OpenFreeMap, which needs no key. */
export const startOpenMap: StartMap = async (element, places, padding, onMove) => {
  const [{ Map }, style] = await Promise.all([import('maplibre-gl'), loadThemedStyle()]);
  const map = new Map({
    container: element,
    style,
    bounds: corners(places),
    fitBoundsOptions: { padding, maxZoom: MAX_ZOOM },
    attributionControl: { compact: false },
    dragRotate: false,
    pitchWithRotate: false,
  });
  map.touchZoomRotate.disableRotation();
  map.on('move', onMove);
  map.on('resize', onMove);

  return {
    toPixels: place => map.project([place.lng, place.lat]),
    center: () => map.getCenter(),
    fit: (places, padding) =>
      map.fitBounds(corners(places), { padding, maxZoom: MAX_ZOOM, duration: 600 }),
    panBy: (x, y) => map.panBy([x, y], { duration: 500 }),
    zoomBy: steps => map.zoomTo(map.getZoom() + steps),
    destroy: () => map.remove(),
  };
};

function corners(places: LatLng[]): [[number, number], [number, number]] {
  const { west, south, east, north } = boundsOf(places);
  return [
    [west, south],
    [east, north],
  ];
}

/** Repaints the map in our colours before it first draws. */
async function loadThemedStyle() {
  const response = await fetch(STYLE_URL);
  if (!response.ok) throw new Error('Map style failed');
  const style: StyleSpecification = await response.json();
  for (const layer of style.layers) {
    layer.paint = { ...layer.paint, ...paintFor(layer) } as typeof layer.paint;
  }
  return style;
}

function paintFor({ id, type }: LayerSpecification) {
  const { text, land, water, park, road, roadEdge, building } = MAP_COLORS;
  if (type === 'background') return { 'background-color': land };
  if (type === 'symbol') {
    return { 'text-color': text, 'text-opacity': 0.65, 'text-halo-color': land };
  }
  if (type === 'fill') {
    if (/water/.test(id)) return { 'fill-color': water };
    if (/park|wood/.test(id)) return { 'fill-color': park, 'fill-opacity': 1 };
    return { 'fill-color': /building|residential/.test(id) ? building : land };
  }
  if (type === 'line') {
    if (/highway|tunnel/.test(id)) return { 'line-color': /casing/.test(id) ? roadEdge : road };
    if (/^waterway/.test(id)) return { 'line-color': water };
  }
  return {};
}
