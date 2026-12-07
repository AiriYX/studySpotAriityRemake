import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { boundsOf, MAP_COLORS, MAP_PADDING } from './theme';
import type { StartMap } from './types';

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

/** The default map: OpenFreeMap, which needs no key. */
export const startOpenMap: StartMap = async (element, spots, onMove) => {
  const [{ Map }, style] = await Promise.all([import('maplibre-gl'), loadThemedStyle()]);
  const { west, south, east, north } = boundsOf(spots);
  const map = new Map({
    container: element,
    style,
    bounds: [
      [west, south],
      [east, north],
    ],
    fitBoundsOptions: { padding: MAP_PADDING, maxZoom: 15.5 },
    attributionControl: { compact: false },
    dragRotate: false,
    pitchWithRotate: false,
    cooperativeGestures: matchMedia('(max-width: 959px)').matches, // lets phones scroll past it
  });
  map.touchZoomRotate.disableRotation();
  map.on('move', onMove);
  map.on('resize', onMove);

  return {
    toPixels: place => map.project([place.lng, place.lat]),
    center: () => map.getCenter(),
    panTo: place => map.panTo([place.lng, place.lat], { duration: 500 }),
    zoomBy: steps => map.zoomTo(map.getZoom() + steps),
    destroy: () => map.remove(),
  };
};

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
