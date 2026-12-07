export type Person = { id: string; name: string };
export type Kind = 'Library' | 'Café' | 'Outdoors' | 'Other';
export type LatLng = { lat: number; lng: number };
export type Spot = LatLng & { id: string; name: string; kind: Kind; note?: string; custom?: boolean };
/** free: person id -> slot keys ("2026-12-10@16"). votes: spot id -> person ids. */
export type Plan = { group: string; people: Person[]; spots: Spot[]; free: Record<string, string[]>; votes: Record<string, string[]>; decided?: Decided; sample?: boolean };
/** The final call: kept as a snapshot so later votes or edits don't move it. */
export type Decided = { day: string; hour: number; len: number; spot: Spot; who: string[] };
export type Hour = { temp: number; chance: number; code: number };
export type Forecast = Record<string, Hour>;

export const FIRST = 9, LAST = 22, MAX_PEOPLE = 8;
export const HOURS = Array.from({ length: LAST - FIRST }, (_, i) => FIRST + i);
export const CAMPUS: LatLng = { lat: 40.8196, lng: -73.95 };

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const slot = (day: string, hour: number) => `${day}@${hour}`;
export const parseDay = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (n: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
export const isPast = (day: string, hour: number) => { const d = parseDay(day); d.setHours(hour); return d.getTime() < Date.now(); };
export const clock = (h: number) => `${h % 12 || 12} ${h < 12 || h === 24 ? 'AM' : 'PM'}`;
export const span = (h: number, len: number) => (h < 12) === (h + len < 12) ? `${h % 12 || 12} to ${clock(h + len)}` : `${clock(h)} to ${clock(h + len)}`;
export const newId = () => Math.random().toString(36).slice(2, 9);

const SPOTS: Spot[] = [
  { id: 'cohen', name: 'City College Library', kind: 'Library', lat: 40.8196, lng: -73.95 },
  { id: 'cafeone', name: 'Café One', kind: 'Café', lat: 40.8221, lng: -73.94967 },
  { id: 'grange', name: 'Hamilton Grange Library', kind: 'Library', lat: 40.82571, lng: -73.948 },
  { id: 'bruce', name: 'George Bruce Library', kind: 'Library', lat: 40.81385, lng: -73.95699 },
  { id: 'park', name: 'St. Nicholas Park', kind: 'Outdoors', lat: 40.8172, lng: -73.9486 },
];

/** Example group, laid out relative to today so it never goes stale. */
export function samplePlan(): Plan {
  const hours: Record<string, [number, number, number][]> = { // [days from today, from, to]
    kim: [[0, 18, 21], [1, 10, 13], [2, 15, 19], [3, 14, 19], [4, 12, 16], [5, 10, 15], [6, 13, 18], [7, 13, 18], [8, 10, 12], [9, 16, 20], [11, 11, 15], [12, 12, 17]],
    jun: [[0, 17, 20], [1, 11, 15], [2, 17, 21], [3, 16, 21], [4, 10, 14], [5, 11, 14], [6, 15, 20], [7, 14, 19], [8, 10, 14], [9, 17, 21], [11, 12, 16], [12, 14, 18]],
    mina: [[0, 18, 22], [1, 9, 12], [2, 12, 18], [3, 15, 18], [4, 13, 18], [5, 11, 17], [6, 10, 14], [7, 12, 17], [8, 15, 19], [9, 17, 19], [11, 9, 13], [12, 13, 16]],
    ari: [[1, 17, 21], [2, 9, 12], [3, 16, 20], [4, 9, 12], [5, 12, 18], [6, 15, 19], [7, 14, 17], [8, 11, 14], [9, 12, 18], [11, 16, 20], [12, 14, 19]],
  };
  const free: Plan['free'] = {};
  for (const id in hours) free[id] = hours[id].flatMap(([d, a, b]) => HOURS.filter(h => h >= a && h < b).map(h => slot(dayKey(addDays(d)), h)));
  return {
    group: 'Finals prep', sample: true, free, spots: SPOTS,
    people: [{ id: 'kim', name: 'Kim' }, { id: 'jun', name: 'Jun' }, { id: 'mina', name: 'Mina' }, { id: 'ari', name: 'Ari' }],
    votes: { cohen: ['jun', 'ari'], cafeone: ['mina'], park: [] },
  };
}

/** Accepts only well-formed plans: this also reads links other people send. */
function clean(x: any): Plan | null {
  try {
    const str = (v: unknown, n = 60) => { if (typeof v !== 'string' || !v) throw 0; return v.slice(0, n); };
    const num = (v: unknown, max: number) => { if (typeof v !== 'number' || !(Math.abs(v) <= max)) throw 0; return v; };
    const kinds: Kind[] = ['Library', 'Café', 'Outdoors', 'Other'];
    const people: Person[] = x.people.slice(0, MAX_PEOPLE).map((p: any) => ({ id: str(p.id), name: str(p.name, 20) }));
    const toSpot = (s: any): Spot => ({ id: str(s.id), name: str(s.name), kind: kinds.includes(s.kind) ? s.kind : 'Other', lat: num(s.lat, 85), lng: num(s.lng, 180), custom: !!s.custom });
    const spots: Spot[] = x.spots.slice(0, 40).map(toSpot);
    if (!people.length) return null;
    const ids = new Set(people.map(p => p.id));
    const free = Object.fromEntries(people.map(p => [p.id, [...new Set<string>((x.free?.[p.id] ?? []).filter((k: unknown) => typeof k === 'string' && /^\d{4}-\d\d-\d\d@\d{1,2}$/.test(k)))]]));
    const votes = Object.fromEntries(spots.map(s => [s.id, [...new Set<string>((x.votes?.[s.id] ?? []).filter((v: string) => ids.has(v)))]]));
    const d = x.decided, decided: Decided | undefined = d && /^\d{4}-\d\d-\d\d$/.test(d.day) && Number.isInteger(d.hour) && d.hour >= FIRST && d.hour < LAST && [1, 2, 3].includes(d.len)
      ? { day: d.day, hour: d.hour, len: d.len, spot: toSpot(d.spot), who: (d.who ?? []).filter((v: string) => ids.has(v)) } : undefined;
    return { group: str(x.group, 40), people, spots, free, votes, decided, sample: !!x.sample };
  } catch { return null; }
}

const STORE = 'studyspot-plan-v2';
export function loadPlan(): Plan {
  try { const p = clean(JSON.parse(localStorage.getItem(STORE) || 'null')); if (p && !p.sample) return p; } catch { /* fall through to the sample */ }
  return samplePlan();
}
export const savePlan = (p: Plan) => { try { localStorage.setItem(STORE, JSON.stringify(p)); } catch { /* private mode */ } };

export function planLink(p: Plan) {
  const bytes = new TextEncoder().encode(JSON.stringify({ ...p, sample: false }));
  return `${location.origin}${location.pathname}#plan=${btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}
export function planFromHash(): Plan | null {
  const m = location.hash.match(/^#plan=(.+)$/);
  if (!m) return null;
  try { return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))); } catch { return null; }
}

export const freeFor = (p: Plan, day: string, hour: number, len = 1) =>
  p.people.filter(w => Array.from({ length: len }, (_, i) => slot(day, hour + i)).every(k => p.free[w.id]?.includes(k)));

/**
 * SAMPLE DATA. Typical share of seats taken (0 to 100) by kind of place, weekday and hour.
 * Google's Places API has no popular-times field, so a real source (BestTime.app,
 * a campus occupancy feed, or check-ins from students) would replace this function.
 */
export function seatsTaken(s: Spot, day: string, hour: number, len = 1): number {
  const dow = parseDay(day).getDay(), weekend = dow === 0 || dow === 6;
  const bump = (h: number, at: number, wide: number) => Math.exp(-((h - at) ** 2) / (2 * wide ** 2));
  const seed = [...s.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) % 24 - 12;
  const at = (h: number) => {
    const base = s.kind === 'Library' ? 18 + 62 * bump(h, 14.5, 2.8) + 18 * bump(h, 19, 1.5)
      : s.kind === 'Café' ? 22 + 62 * bump(h, 10.5, 1.6) + 48 * bump(h, 15.5, 2)
      : s.kind === 'Outdoors' ? 8 + 30 * bump(h, 13, 2) : 25 + 35 * bump(h, 15, 3);
    return Math.max(5, Math.min(97, base * (weekend ? (s.kind === 'Library' ? 0.6 : 1.1) : 1) + seed + ((dow * 7) % 9)));
  };
  let most = 0;
  for (let i = 0; i < len; i++) most = Math.max(most, at(hour + i));
  return Math.round(most / 5) * 5;
}

export const walkMinutes = (s: LatLng) => {
  const y = (s.lat - CAMPUS.lat) * 111320, x = (s.lng - CAMPUS.lng) * 111320 * Math.cos(CAMPUS.lat * Math.PI / 180);
  return Math.round(Math.hypot(x, y) * 1.3 / 80);
};
export type Place = LatLng & { key: string; name: string; where: string; kind: Kind };
/** Place search by Photon (OpenStreetMap data, no key), nearest to campus first. */
export async function searchPlaces(q: string, signal: AbortSignal): Promise<Place[]> {
  const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${CAMPUS.lat}&lon=${CAMPUS.lng}&zoom=14&location_bias_scale=0.1&bbox=${CAMPUS.lng - 0.2},${CAMPUS.lat - 0.15},${CAMPUS.lng + 0.2},${CAMPUS.lat + 0.15}&limit=12&lang=en`, { signal });
  if (!r.ok) throw new Error('search');
  const { features } = await r.json();
  const out: Place[] = features.filter((f: any) => f.properties.name).map((f: any) => {
    const o = f.properties, [lng, lat] = f.geometry.coordinates;
    return { key: `${o.osm_type}${o.osm_id}`, lat, lng, name: String(o.name).slice(0, 60), where: [[o.housenumber, o.street].filter(Boolean).join(' '), o.district ?? o.city].filter(Boolean).join(', '), kind: o.osm_value === 'library' ? 'Library' : ['cafe', 'coffee', 'bakery'].includes(o.osm_value) ? 'Café' : ['park', 'garden'].includes(o.osm_value) ? 'Outdoors' : 'Other' };
  });
  return out.filter((p, i) => out.findIndex(x => x.name === p.name && x.where === p.where) === i).slice(0, 5);
}
export const mapsUrl = (s: Spot) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.custom ? `${s.lat},${s.lng}` : `${s.name}, New York`)}`;

export async function loadForecast(signal: AbortSignal): Promise<{ hours: Forecast; sun: { rise: number; set: number } | null }> {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${CAMPUS.lat}&longitude=${CAMPUS.lng}&hourly=temperature_2m,precipitation_probability,weather_code&daily=sunrise,sunset&temperature_unit=fahrenheit&timezone=auto&forecast_days=15`, { signal });
  if (!r.ok) throw new Error('forecast');
  const { hourly: h, daily } = await r.json(), out: Forecast = {}, at = (t?: string) => t ? +t.slice(11, 13) + +t.slice(14, 16) / 60 : NaN;
  const sun = { rise: at(daily?.sunrise?.[0]), set: at(daily?.sunset?.[0]) };
  h.time.forEach((t: string, i: number) => { if (h.temperature_2m[i] != null) out[slot(t.slice(0, 10), +t.slice(11, 13))] = { temp: Math.round(h.temperature_2m[i]), chance: h.precipitation_probability[i] ?? 0, code: h.weather_code[i] ?? 0 }; });
  return { hours: out, sun: sun.rise > 0 && sun.set > sun.rise ? sun : null };
}
export const snowy = (c: number) => (c >= 71 && c <= 77) || c === 85 || c === 86;
export const isWet = (h?: Hour) => !!h && h.chance >= 45;
/** The wettest hour of a session decides what we say about it. */
export function weatherFor(f: Forecast | null, day: string, hour: number, len: number) {
  const hs = Array.from({ length: len }, (_, i) => f?.[slot(day, hour + i)]).filter((h): h is Hour => !!h);
  if (!hs.length) return null;
  const worst = hs.reduce((a, b) => b.chance > a.chance ? b : a);
  return { ...worst, temp: hs[0].temp, wet: isWet(worst), snow: hs.some(h => snowy(h.code)) || (isWet(worst) && hs[0].temp <= 31) };
}

export function icsFile(p: Plan, s: Spot, day: string, hour: number, len: number) {
  const esc = (t: string) => t.replace(/([\;,])/g, '\\$1').replace(/\r?\n/g, ' ');
  const at = (h: number) => `${day.replace(/-/g, '')}T${pad(h)}0000`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Studyspot//EN', 'BEGIN:VEVENT', `UID:${newId()}@studyspot`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${at(hour)}`, `DTEND:${at(hour + len)}`, `SUMMARY:${esc(p.group)}`, `LOCATION:${esc(s.name)}`, `GEO:${s.lat};${s.lng}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
