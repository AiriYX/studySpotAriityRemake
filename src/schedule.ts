import { addDays, dayKey, HOURS, isPast, newId, parseDay, slot } from './plan';

/** One class or event on one day. Times are minutes after midnight. */
export type Busy = { title: string; day: string; from: number; to: number; place?: string };
/** Something found in a file, shown for review before it is saved. */
export type Found = { id: string; on: boolean; title: string; weekly?: { days: number[]; from: number; to: number }; dates?: Busy[] };
export type Schedule = { events: Busy[]; start: number; end: number };

const STORE = 'studyspot-schedule', AHEAD = 120;
export function loadSchedule(): Schedule | null {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null');
    return Array.isArray(s?.events) ? s : null;
  } catch { return null; }
}
export const saveSchedule = (s: Schedule | null) => { try { if (s) localStorage.setItem(STORE, JSON.stringify(s)); else localStorage.removeItem(STORE); } catch { /* private mode */ } };

export const timeText = (m: number) => `${Math.floor(m / 60) % 12 || 12}${m % 60 ? `:${String(m % 60).padStart(2, '0')}` : ''} ${m % 1440 < 720 ? 'AM' : 'PM'}`;

export function toEvents(found: Found[], lastDay: string): Busy[] {
  const out: Busy[] = [];
  for (const f of found) if (f.on) {
    if (f.dates) out.push(...f.dates.map(d => ({ ...d, title: f.title })));
    if (f.weekly && f.weekly.to > f.weekly.from) for (let i = 0; i < 200; i++) {
      const d = addDays(i), day = dayKey(d);
      if (day > lastDay) break;
      if (f.weekly.days.includes(d.getDay())) out.push({ title: f.title, day, from: f.weekly.from, to: f.weekly.to });
    }
  }
  return out.sort((a, b) => a.day.localeCompare(b.day) || a.from - b.from);
}

/** Every open hour of the next two weeks that no class touches. */
export function freeAround(s: Schedule): string[] {
  return Array.from({ length: 14 }, (_, i) => dayKey(addDays(i))).flatMap(day => {
    const busy = s.events.filter(e => e.day === day);
    return HOURS.filter(h => h >= s.start && h < s.end && !isPast(day, h) && !busy.some(e => e.from < h * 60 + 60 && e.to > h * 60)).map(h => slot(day, h));
  });
}

/** Files are read here in the browser and never uploaded. Throws a message meant for the student. */
export async function readSchedule(file: File): Promise<Found[]> {
  if (file.size > 15e6) throw new Error('That file is over 15 MB. Try exporting just your schedule.');
  const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
  if (!isPdf && !/\.(ics|ical)$/i.test(file.name) && file.type !== 'text/calendar') throw new Error('Use an .ics calendar file or a PDF of your schedule.');
  return isPdf ? readPdf(await file.arrayBuffer()) : readIcs(await file.text());
}

async function readIcs(text: string): Promise<Found[]> {
  const { default: ICAL } = await import('ical.js');
  const byTitle = new Map<string, Busy[]>(), first = addDays(0), last = addDays(AHEAD);
  const add = (title: string, place: string, a: Date, b: Date) => {
    // Split anything that runs past midnight so each part blocks its own day.
    for (let s = a; s < b;) {
      const next = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1), e = b < next ? b : next;
      if (e > first && s < last) {
        const name = title.slice(0, 60), list = byTitle.get(name) ?? byTitle.set(name, []).get(name)!;
        if (list.length < 400) list.push({ title: name, day: dayKey(s), from: s.getHours() * 60 + s.getMinutes(), to: e === next ? 1440 : e.getHours() * 60 + e.getMinutes(), place: place.slice(0, 60) || undefined });
      }
      s = next;
    }
  };
  try {
    const cal = new ICAL.Component(ICAL.parse(text));
    for (const z of cal.getAllSubcomponents('vtimezone')) ICAL.TimezoneService.register(z);
    const skip = (c: InstanceType<typeof ICAL.Component>) => c.getFirstPropertyValue('status') === 'CANCELLED' || c.getFirstPropertyValue('transp') === 'TRANSPARENT';
    for (const c of cal.getAllSubcomponents('vevent')) {
      const ev = new ICAL.Event(c);
      if (ev.isRecurrenceException() || skip(c) || !ev.startDate || ev.startDate.isDate) continue; // all-day events don't block study time
      if (!ev.isRecurring()) { add(ev.summary || 'Busy', ev.location || '', ev.startDate.toJSDate(), ev.endDate.toJSDate()); continue; }
      const it = ev.iterator();
      for (let n = 0, t = it.next(); t && n < 5000; n++, t = it.next()) {
        if (t.toJSDate() > last) break;
        const o = ev.getOccurrenceDetails(t);
        if (!skip(o.item.component)) add(o.item.summary || 'Busy', o.item.location || '', o.startDate.toJSDate(), o.endDate.toJSDate());
      }
    }
  } catch { throw new Error('That calendar file couldn’t be read. Try exporting it again.'); }
  if (!byTitle.size) throw new Error('No upcoming events in that calendar.');
  return [...byTitle].map(([title, dates]) => ({ id: newId(), on: true, title, dates: dates.sort((a, b) => a.day.localeCompare(b.day) || a.from - b.from) }));
}

type Chunk = { x: number; right: number; y: number; text: string };
type Line = { y: number; chunks: Chunk[]; text: string };

async function readPdf(data: ArrayBuffer): Promise<Found[]> {
  const [pdf, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  pdf.GlobalWorkerOptions.workerSrc = worker.default;
  const pages: Line[][] = [], task = pdf.getDocument({ data });
  try {
    const doc = await task.promise;
    for (let n = 1; n <= Math.min(doc.numPages, 12); n++) {
      const page = await doc.getPage(n), height = page.getViewport({ scale: 1 }).height, lines: Line[] = [];
      const items = (await page.getTextContent()).items.flatMap(i => 'str' in i && i.str.trim() ? [{ x: i.transform[4], right: i.transform[4] + i.width, y: height - i.transform[5], text: i.str }] : []);
      for (const i of items.sort((a, b) => a.y - b.y || a.x - b.x)) {
        const l = lines[lines.length - 1];
        if (l && Math.abs(l.y - i.y) < 3) l.chunks.push(i); else lines.push({ y: i.y, chunks: [i], text: '' });
      }
      for (const l of lines) {
        const out: Chunk[] = [];
        for (const c of l.chunks.sort((a, b) => a.x - b.x)) {
          const p = out[out.length - 1];
          if (p && c.x - p.right < 9) { p.text += (c.x - p.right > 0.8 ? ' ' : '') + c.text; p.right = c.right; } else out.push({ ...c });
        }
        l.chunks = out; l.text = out.map(c => c.text.trim()).join('  ');
      }
      pages.push(lines);
    }
  } catch { throw new Error('That PDF couldn’t be opened. If it has a password, save a copy without one.'); }
  finally { void task.destroy(); }
  if (!pages.some(p => p.length)) throw new Error('That PDF is a picture, so there’s no text to read. Export it from your school portal, or use an .ics file.');
  const found = findClasses(pages);
  if (!found.length) throw new Error('No class times found in that PDF. An .ics file will work better.');
  return found;
}

const D = '(?:Mondays?|Tuesdays?|Wednesdays?|Thursdays?|Fridays?|Saturdays?|Sundays?|Thurs|Tues|Thur|Mon|Tue|Wed|Thu|Fri|Sat|Sun|MON|TUE|WED|THU|FRI|SAT|SUN|Mo|Tu|We|Th|Fr|Sa|Su|M|T|W|R|F)';
const DAYS = `${D}(?:[\\s,/&.]*${D})*`;
const BEFORE = new RegExp(`(?:^|[\\s(:|,])(${DAYS})[\\s,:.|]*$`), AFTER = new RegExp(`^[\\s,:|(]*(${DAYS})(?![A-Za-z])`);
const TIME = /(\d{1,2})(?::(\d{2}))?\s*([ap])?\.?(?:m\.?)?\s*(?:-|–|—|to)\s*(\d{1,2})(?::(\d{2}))?\s*(?:([ap])\.?m?\.?)?(?![\w/])/gi;
const CODE = /\b[A-Z]{2,5}[\s-]?\d{3,5}[A-Z]?\b/;
const HEAD = /^(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?(\s+[\d/]+|\s+[a-z]{3}\s+\d+)?$/i;
const dayNumber = (t: string) => { const s = t.toLowerCase(); return s === 'r' || s.startsWith('th') ? 4 : s.startsWith('su') ? 0 : s.startsWith('sa') ? 6 : 'smtwrf'.indexOf(s[0]); };
const daysIn = (t: string) => [...new Set((t.match(new RegExp(D, 'g')) ?? []).map(dayNumber))].sort();

function minutes(m: RegExpMatchArray): [number, number] | null {
  if (!m[2] && !m[5] && !m[3] && !m[6]) return null; // "2-3" could be anything
  const h1 = +m[1], h2 = +m[4], end = m[6]?.toLowerCase(), start = m[3]?.toLowerCase();
  if (h1 > 23 || h2 > 23 || +(m[2] ?? 0) > 59 || +(m[5] ?? 0) > 59) return null;
  const at = (h: number, min: string | undefined, half?: string) => (half ? h % 12 + (half === 'p' ? 12 : 0) : h >= 1 && h <= 7 ? h + 12 : h) * 60 + +(min ?? 0);
  const to = at(h2, m[5], end ?? (start === 'p' ? 'p' : undefined));
  let from = at(h1, m[2], start ?? end);
  if (!start && from >= to) from -= 720;
  return from >= 0 && to > from && to - from <= 720 ? [from, to] : null;
}

/** Handles both portal lists ("MoWe 2:00PM - 3:15PM") and week grids with days across the top. */
export function findClasses(pages: Line[][]): Found[] {
  const hits: { title: string; days: number[]; from: number; to: number }[] = [];
  const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/^[\s\-–:|,]+|[\s\-–:|,(]+$/g, '').slice(0, 44);
  const fromCode = (s: string) => { const m = s.match(CODE); return m ? tidy(s.slice(m.index).split(/ {2,}/)[0]) : ''; };
  for (const lines of pages) {
    let cols: { x: number; day: number }[] = [];
    lines.forEach((line, n) => {
      const heads = line.chunks.filter(c => HEAD.test(c.text.trim()));
      if (heads.length >= 3) { cols = heads.map(c => ({ x: (c.x + c.right) / 2, day: dayNumber(c.text.trim().slice(0, 3)) })); return; }
      let listed = false;
      for (const m of line.text.matchAll(TIME)) {
        const t = minutes(m); if (!t) continue;
        const before = line.text.slice(0, m.index), b = before.match(BEFORE), a = line.text.slice(m.index + m[0].length).match(AFTER), days = b?.[1] ?? a?.[1];
        if (!days) continue;
        listed = true;
        const lead = b ? before.slice(0, b.index) : before;
        let title = fromCode(lead);
        for (let k = n - 1; !title && k >= Math.max(0, n - 8); k--) title = fromCode(lines[k].text);
        hits.push({ title: title || tidy(lead) || 'Class', days: daysIn(days), from: t[0], to: t[1] });
      }
      if (listed || cols.length < 3) return;
      const gap = Math.min(...cols.slice(1).map((c, i) => c.x - cols[i].x)), nearest = (c: Chunk) => cols.map(k => ({ ...k, off: Math.abs(k.x - (c.x + c.right) / 2) })).sort((p, q) => p.off - q.off)[0];
      for (const c of line.chunks) for (const m of c.text.matchAll(TIME)) {
        const t = minutes(m), col = nearest(c);
        if (!t || col.off > gap * 0.6) continue;
        const near = [c.text.slice(0, m.index), ...lines.slice(0, n).reverse().filter(l => line.y - l.y < 60).flatMap(l => l.chunks.filter(k => nearest(k).day === col.day && nearest(k).off < gap * 0.6).map(k => k.text))];
        hits.push({ title: near.map(fromCode).find(Boolean) || tidy(near.find(s => tidy(s) && !HEAD.test(s.trim())) ?? '') || 'Class', days: [col.day], from: t[0], to: t[1] });
      }
    });
  }
  const merged = new Map<string, Found>();
  for (const h of hits) {
    const key = `${h.title}|${h.from}|${h.to}`, f = merged.get(key);
    if (f) f.weekly!.days = [...new Set([...f.weekly!.days, ...h.days])].sort(); else merged.set(key, { id: newId(), on: true, title: h.title, weekly: { days: h.days, from: h.from, to: h.to } });
  }
  return [...merged.values()].slice(0, 30);
}

/** "Today", "Tomorrow", or a short date. */
export const dayName = (k: string) => k === dayKey(addDays(0)) ? 'Today' : k === dayKey(addDays(1)) ? 'Tomorrow' : parseDay(k).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
