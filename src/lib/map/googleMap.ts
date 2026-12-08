import { CAMPUS } from '../config';
import { boundsOf, MAP_COLORS } from './theme';
import type { StartMap } from './types';

const API_KEY: string | undefined = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
export const hasGoogleKey = !!API_KEY;

type GoogleCallbacks = { studyspotMapReady?: () => void; gm_authFailure?: () => void };
const callbacks = window as unknown as GoogleCallbacks;

/** Google calls this when the key is wrong or not allowed on this site. */
export const onGoogleKeyRejected = (callback: () => void) => {
  callbacks.gm_authFailure = callback;
};

let loading: Promise<void> | undefined;

/** Adds Google's script to the page once. */
export function loadGoogleMaps() {
  loading ??= new Promise<void>((resolve, reject) => {
    callbacks.studyspotMapReady = resolve;
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(API_KEY!)}&loading=async&callback=studyspotMapReady`;
    script.onerror = () => reject(new Error('Google Maps did not load'));
    document.head.append(script);
  });
  return loading;
}

/** Used instead of the open map when there is an API key. */
export const startGoogleMap: StartMap = async (element, places, padding, onMove) => {
  await loadGoogleMaps();
  const map = new google.maps.Map(element, {
    center: CAMPUS,
    zoom: 14,
    disableDefaultUI: true,
    clickableIcons: false,
    isFractionalZoomEnabled: true, // fits the pins snugly instead of jumping a whole step out
    gestureHandling: 'greedy', // the page doesn't scroll, so one finger can move the map
    backgroundColor: MAP_COLORS.land,
    styles: mapStyles(),
  });
  map.fitBounds(boundsOf(places), padding);
  map.addListener('bounds_changed', onMove);

  // Google only shares pixel positions through an overlay, so add an empty one.
  class PinOverlay extends google.maps.OverlayView {
    onAdd() {}
    onRemove() {}
    draw() {
      onMove();
    }
  }
  const overlay = new PinOverlay();
  overlay.setMap(map);

  return {
    toPixels: place =>
      overlay.getProjection()?.fromLatLngToContainerPixel(new google.maps.LatLng(place)) ?? null,
    center: () => map.getCenter()!.toJSON(),
    fit: (places, padding) => map.fitBounds(boundsOf(places), padding),
    panBy: (x, y) => map.panBy(x, y),
    zoomBy: steps => map.setZoom((map.getZoom() ?? 14) + steps),
    destroy: () => {
      overlay.setMap(null);
      element.replaceChildren();
    },
  };
};

function mapStyles(): google.maps.MapTypeStyle[] {
  const paint = (featureType: string, elementType: string, color: string) => ({
    featureType,
    elementType,
    stylers: [{ color }],
  });
  return [
    paint('landscape', 'geometry', MAP_COLORS.land),
    paint('water', 'geometry', MAP_COLORS.water),
    paint('poi.park', 'geometry', MAP_COLORS.park),
    paint('road', 'geometry.fill', MAP_COLORS.road),
    paint('road', 'geometry.stroke', MAP_COLORS.roadEdge),
    paint('all', 'labels.text.fill', '#55797A'),
    // Hide Google's own markers so the study spots stand out.
    { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
    { featureType: 'transit', stylers: [{ visibility: 'off' }] },
    { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  ];
}
