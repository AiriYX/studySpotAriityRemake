import type { CSSProperties } from 'react';

export type Sun = { rise: number; set: number };
type RGB = [number, number, number];
const rgb = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
/** Blend two hex colours; t = 0 gives a, t = 1 gives b. */
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };

// Sky hour, colour at the top, colour at the horizon, darkness 0 to 1.
const STOPS: [number, string, string, number][] = [[0, '#0E2C3A', '#1D5260', 1], [5, '#0E2C3A', '#2A5C6B', 1], [5.6, '#CFCDEF', '#FFD3AE', .15], [7.5, '#CFE6F5', '#FFEBCF', 0], [9, '#CFE6F5', '#CFE6F5', 0], [16, '#CFE6F5', '#D9E9F2', 0], [18.2, '#CBC5EC', '#FFC59A', .12], [18.8, '#2C5070', '#A0707A', .75], [20, '#0E2C3A', '#1D5260', 1], [24, '#0E2C3A', '#1D5260', 1]];

export function skyAt(hour: number) {
  const h = Math.max(0, Math.min(23.99, hour)), i = STOPS.findIndex(s => s[0] > h), a = STOPS[i - 1], b = STOPS[i], t = (h - a[0]) / (b[0] - a[0]), dark = a[3] + (b[3] - a[3]) * t;
  return { dark, night: dark > .45, top: mix(a[1], b[1], t), low: mix(a[2], b[2], t) };
}
export const skyStyle = (hour: number): CSSProperties => { const s = skyAt(hour); return { background: `linear-gradient(${s.top} 25%, ${s.low} 92%)`, color: s.night ? '#FFFBEF' : undefined }; };

/** Stretch the real day so sunrise lands at 6 and sunset at 18 in sky hours, whatever the season. */
export function skyHour(clock: number, { rise, set }: Sun) {
  const h = clock < rise ? clock / rise * 6 : clock < set ? 6 + (clock - rise) / (set - rise) * 12 : 18 + (clock - set) / (24 - set) * 6;
  return h > 18.3 && h < 18.8 ? (h < 18.55 ? 18.3 : 18.8) : h > 5 && h < 5.6 ? 5.6 : h; // rest on either side of the murky minutes, where text is hard to read
}
export function clockFromSky(h: number, { rise, set }: Sun) { return h < 6 ? h / 6 * rise : h < 18 ? rise + (h - 6) / 12 * (set - rise) : set + (h - 18) / 6 * (24 - set); }

/** The clock on campus, as a decimal hour, wherever the visitor is. */
export function campusClock() {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()), n = (t: string) => +p.find(x => x.type === t)!.value;
  return n('hour') + n('minute') / 60;
}
