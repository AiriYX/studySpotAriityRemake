import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import type { Map as LibreMap, StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { CAMPUS, type LatLng, type Spot } from './plan';

/** What the pins need from a map, whichever provider draws it. */
type Engine = { project(p: LatLng): { x: number; y: number } | null; center(): LatLng; pan(p: LatLng): void; zoom(by: number): void; destroy(): void };
type Start = (el: HTMLElement, spots: Spot[], moved: () => void) => Promise<Engine>;
export type MapHandle = { center(): LatLng | null };

const INK = '#174B4C', LAND = '#FAF6E9', WATER = '#A9D3EE', PARK = '#CBDDB9', ROAD = '#FFFFFF', EDGE = '#E5DFCB', BLOCK = '#F0EAD8';
const KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
const box = (list: LatLng[], spots = list.length ? list : [CAMPUS]) => ({ west: Math.min(...spots.map(s => s.lng)), east: Math.max(...spots.map(s => s.lng)), south: Math.min(...spots.map(s => s.lat)), north: Math.max(...spots.map(s => s.lat)) });
const ROOM = { top: 80, bottom: 40, left: 40, right: 190 }; // pin names sit to the right

/** OpenFreeMap's light style, repainted in our colours before the map first draws. */
async function themedStyle() {
  const r = await fetch('https://tiles.openfreemap.org/styles/positron');
  if (!r.ok) throw new Error('map style');
  const style = await r.json() as StyleSpecification;
  for (const l of style.layers) {
    const set = (paint: object) => { l.paint = { ...l.paint, ...paint } as typeof l.paint; };
    if (l.type === 'background') set({ 'background-color': LAND });
    else if (l.type === 'fill') {
      const green = /park|wood/.test(l.id);
      set({ 'fill-color': /water/.test(l.id) ? WATER : green ? PARK : /building|residential/.test(l.id) ? BLOCK : LAND, ...(green && { 'fill-opacity': 1 }) });
    } else if (l.type === 'line' && /highway|tunnel/.test(l.id)) set({ 'line-color': /casing/.test(l.id) ? EDGE : ROAD });
    else if (l.type === 'line' && /^waterway/.test(l.id)) set({ 'line-color': WATER });
    else if (l.type === 'symbol') set({ 'text-color': INK, 'text-opacity': 0.65, 'text-halo-color': LAND });
  }
  return style;
}

const openMap: Start = async (el, spots, moved) => {
  const [{ Map }, style] = await Promise.all([import('maplibre-gl'), themedStyle()]);
  const b = box(spots);
  const map: LibreMap = new Map({ container: el, style, bounds: [[b.west, b.south], [b.east, b.north]], fitBoundsOptions: { padding: ROOM, maxZoom: 15.5 }, attributionControl: { compact: false }, dragRotate: false, pitchWithRotate: false, cooperativeGestures: matchMedia('(max-width: 959px)').matches });
  map.touchZoomRotate.disableRotation();
  map.on('move', moved); map.on('resize', moved);
  return {
    project: p => map.project([p.lng, p.lat]), center: () => map.getCenter(),
    pan: p => map.panTo([p.lng, p.lat], { duration: 500 }), zoom: by => map.zoomTo(map.getZoom() + by), destroy: () => map.remove(),
  };
};

let google_: Promise<void> | undefined;
const loadGoogle = (key: string) => google_ ??= new Promise<void>((ok, fail) => {
  const w = window as unknown as Record<string, () => void>, s = document.createElement('script');
  w.studyspotMapReady = ok;
  s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&loading=async&callback=studyspotMapReady`;
  s.onerror = () => fail(new Error('Google Maps did not load'));
  document.head.append(s);
});
const googleMap: Start = async (el, spots, moved) => {
  await loadGoogle(KEY!);
  const paint = (featureType: string, elementType: string, color: string) => ({ featureType, elementType, stylers: [{ color }] });
  const map = new google.maps.Map(el, {
    disableDefaultUI: true, clickableIcons: false, center: CAMPUS, zoom: 14, backgroundColor: LAND,
    styles: [paint('landscape', 'geometry', LAND), paint('water', 'geometry', WATER), paint('poi.park', 'geometry', PARK), paint('road', 'geometry.fill', ROAD), paint('road', 'geometry.stroke', EDGE), paint('all', 'labels.text.fill', '#55797A'), { featureType: 'poi.business', stylers: [{ visibility: 'off' }] }],
  });
  map.fitBounds(box(spots), ROOM);
  class Pins extends google.maps.OverlayView { onAdd() {} onRemove() {} draw() { moved(); } }
  const pins = new Pins();
  pins.setMap(map);
  map.addListener('bounds_changed', moved);
  return {
    project: p => pins.getProjection()?.fromLatLngToContainerPixel(new google.maps.LatLng(p)) ?? null,
    center: () => map.getCenter()!.toJSON(), pan: p => map.panTo(p), zoom: by => map.setZoom((map.getZoom() ?? 14) + by),
    destroy: () => { pins.setMap(null); el.replaceChildren(); },
  };
};

export function SpotMap({ spots, selected, pin, ref, children }: { spots: Spot[]; selected?: Spot; pin: (s: Spot) => ReactNode; ref: Ref<MapHandle>; children?: ReactNode }) {
  const el = useRef<HTMLDivElement>(null), engine = useRef<Engine | null>(null), first = useRef(true);
  const [, redraw] = useState(0), [useGoogle, setUseGoogle] = useState(!!KEY), [failed, setFailed] = useState(false);
  useImperativeHandle(ref, () => ({ center: () => engine.current?.center() ?? null }), []);

  useEffect(() => {
    let gone = false;
    const moved = () => { if (!gone) redraw(n => n + 1); };
    (window as unknown as { gm_authFailure: () => void }).gm_authFailure = () => setUseGoogle(false); // bad key: use the open map
    (useGoogle ? googleMap : openMap)(el.current!, spots, moved).then(e => { if (gone) e.destroy(); else { engine.current = e; moved(); } })
      .catch(() => { if (!gone) { if (useGoogle) setUseGoogle(false); else setFailed(true); } });
    return () => { gone = true; engine.current?.destroy(); engine.current = null; };
  }, [useGoogle]); // the map starts once; pins follow the live list

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!selected) return;
    const p = engine.current?.project(selected), b = el.current!;
    if (p && (p.x < 40 || p.y < 60 || p.x > b.clientWidth - 215 || p.y > b.clientHeight - 40)) engine.current!.pan(selected);
  }, [selected?.id]);

  // Where pins bunch up, only some keep their name showing: the selected one first.
  const named: { x: number; y: number }[] = [], crowded = new Set<string>();
  for (const s of [...spots].sort((a, b) => +(b.id === selected?.id) - +(a.id === selected?.id))) {
    const p = engine.current?.project(s);
    if (p && named.some(n => Math.abs(n.y - p.y) < 26 && Math.abs(n.x - p.x) < 190)) crowded.add(s.id); else if (p) named.push(p);
  }

  return <div className="map">
    <div ref={el} className="canvas" />
    <div className="pins">{spots.map(s => {
      const p = engine.current?.project(s);
      return p && <div key={s.id} className={`at ${crowded.has(s.id) ? 'crowded' : ''}`} style={{ transform: `translate(${p.x}px,${p.y}px)`, zIndex: s.id === selected?.id ? 2 : 1 }}>{pin(s)}</div>;
    })}</div>
    {failed && <p className="mapfail">The map can’t load here. You can still compare spots in the list.</p>}
    <div className="zoom"><button aria-label="Zoom in" onClick={() => engine.current?.zoom(1)}>+</button><button aria-label="Zoom out" onClick={() => engine.current?.zoom(-1)}>−</button></div>
    {children}
  </div>;
}
