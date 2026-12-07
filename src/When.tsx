import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Check, ChevronLeft, ChevronRight } from './icons';
import { Face, Pal } from './Pals';
import { clock, FIRST, freeFor, HOURS, isPast, parseDay, slot, type Person, type Plan } from './plan';

type Cell = { c: number; r: number };
type Drag = { a: Cell; b: Cell; on: boolean };
const inside = (d: Drag, c: number, r: number) => c >= Math.min(d.a.c, d.b.c) && c <= Math.max(d.a.c, d.b.c) && r >= Math.min(d.a.r, d.b.r) && r <= Math.max(d.a.r, d.b.r);

/** One to all-but-one people free run from pastel blue to linen green; everyone free is a ripe clementine. */
export const heat = (n: number, total: number) => n === total ? 'var(--orange)' : `color-mix(in oklab, #2F7A80 ${Math.round(100 * (n - 1) / Math.max(1, total - 2))}%, #C3E0F3)`;

export function Heatmap({ plan, days, week, setWeek, actor, picker, pick, onPaint, children }: { plan: Plan; days: string[]; week: number; setWeek: (w: number) => void; actor: Person; picker: ReactNode; pick: { day: string; hour: number; len: number }; onPaint: (keys: string[], on: boolean) => void; children: ReactNode }) {
  const [drag, setDrag] = useState<Drag | null>(null), live = useRef<Drag | null>(null);
  const total = plan.people.length, me = plan.people.indexOf(actor), mine = new Set(plan.free[actor.id]);
  const move = (d: Drag | null) => { live.current = d; setDrag(d); };
  const cellAt = (e: PointerEvent): Cell | null => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-cell]');
    if (!el) return null;
    const [c, r] = el.dataset.cell!.split(',').map(Number);
    return { c, r };
  };
  const down = (e: PointerEvent) => {
    const at = e.button === 0 && e.isPrimary ? cellAt(e) : null;
    if (!at || isPast(days[at.c], HOURS[at.r])) return;
    e.preventDefault();
    move({ a: at, b: at, on: !mine.has(slot(days[at.c], HOURS[at.r])) });
  };
  const over = (e: PointerEvent) => { const d = live.current, at = d && cellAt(e); if (d && at && (at.c !== d.b.c || at.r !== d.b.r)) move({ ...d, b: at }); };
  const commit = useRef(() => {});
  commit.current = () => {
    const d = live.current; if (!d) return;
    onPaint(days.flatMap((day, c) => HOURS.filter((h, r) => inside(d, c, r) && !isPast(day, h)).map(h => slot(day, h))), d.on);
    move(null);
  };
  useEffect(() => {
    const up = () => commit.current(), cancel = () => move(null), key = (e: KeyboardEvent) => { if (e.key === 'Escape') move(null); };
    addEventListener('pointerup', up); addEventListener('pointercancel', cancel); addEventListener('keydown', key);
    return () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); removeEventListener('keydown', key); };
  }, []);
  // Show the result while dragging, before the pointer lifts.
  const isMine = (c: number, r: number) => drag && inside(drag, c, r) && !isPast(days[c], HOURS[r]) ? drag.on : mine.has(slot(days[c], HOURS[r]));

  return <section className="card cal" aria-label="Calendar">
    <div className="bar"><p className="tip"><Pal i={me} /><span>Drag over the hours you’re free</span>{picker}</p>{children}
      <div className="weeks-nav"><button className="icon" aria-label="Previous week" disabled={week === 0} onClick={() => setWeek(0)}><ChevronLeft size={20} /></button><span>{week ? 'Week after' : 'Next 7 days'}</span><button className="icon" aria-label="Next week" disabled={week === 1} onClick={() => setWeek(1)}><ChevronRight size={20} /></button></div></div>
    <div className="grid" onPointerDown={down} onPointerMove={over}>
      {days.map((d, i) => <div key={d} className={`day ${d === pick.day ? 'on' : ''}`} style={{ gridColumn: i + 2, gridRow: 1 }}><span>{parseDay(d).toLocaleDateString('en-US', { weekday: 'short' })}</span><b>{parseDay(d).getDate()}</b></div>)}
      {HOURS.map((h, r) => <div key={h} className="hour" style={{ gridColumn: 1, gridRow: r + 2 }}>{clock(h)}</div>)}
      {days.map((day, c) => {
        const others = HOURS.map(h => plan.people.filter(p => p !== actor && plan.free[p.id]?.includes(slot(day, h))).length);
        const cuts = day === pick.day ? [pick.hour - FIRST, pick.hour - FIRST + pick.len] : []; // the session block gets clean edges
        const runs = (level: (r: number) => number, cut = false) => HOURS.reduce<{ r: number; n: number; v: number }[]>((out, _, r) => { const v = level(r), l = out[out.length - 1]; if (l && l.v === v && !(cut && cuts.includes(r))) l.n++; else out.push({ r, n: 1, v }); return out; }, []).filter(x => x.v > 0);
        const at = (x: { r: number; n: number }) => ({ gridColumn: c + 2, gridRow: `${x.r + 2} / span ${x.n}` });
        return [<div key={`t${day}`} className="track" style={{ gridColumn: c + 2, gridRow: '2 / span 13' }} />,
          ...runs(r => others[r] + +isMine(c, r), true).map(x => <div key={`h${day}${x.r}`} className="heat" style={{ ...at(x), background: heat(x.v, total) }}>{x.v === total && total > 1 && <Face />}</div>),
          ...runs(r => +isMine(c, r)).map(x => <div key={`m${day}${x.r}`} className="lane" style={at(x)} />)];
      })}
      {days.flatMap((day, c) => HOURS.map((h, r) => { const who = freeFor(plan, day, h).map(p => p.name), on = isMine(c, r); return <button key={slot(day, h)} data-cell={`${c},${r}`} data-slot={slot(day, h)} className={isPast(day, h) ? 'past' : ''} aria-disabled={isPast(day, h)} style={{ gridColumn: c + 2, gridRow: r + 2 }} aria-pressed={on}
        title={who.length ? `${clock(h)}: ${who.join(', ')}` : `${clock(h)}: nobody yet`} aria-label={`${parseDay(day).toLocaleDateString('en-US', { weekday: 'long' })} ${clock(h)}, ${who.length} of ${total} free, ${actor.name} ${on ? 'free' : 'busy'}`}
        onClick={e => { if (e.detail === 0 && !isPast(day, h)) onPaint([slot(day, h)], !on); }} />; }))}
      {days.includes(pick.day) && <div key={`${pick.day}${pick.hour}${pick.len}`} className="session" style={{ gridColumn: days.indexOf(pick.day) + 2, gridRow: `${pick.hour - FIRST + 2} / span ${pick.len}` }}><Check size={14} strokeWidth={3} /><span>{clock(pick.hour)}</span></div>}
    </div>
    <div className="legend"><span className="chosen"><Check size={12} strokeWidth={3} /></span> Your session<span className="mini" /> {actor.name}’s hours<span className="range">{total > 1 && 'One free'}<span className="scale">{plan.people.slice(1).map((_, i) => <i key={i} style={{ background: heat(i + 1, total) }} />)}{total > 1 && <i className="ripe"><Face /></i>}</span>{total > 1 ? 'Everyone’s free' : 'Add friends from Group to see the overlap'}</span></div>
  </section>;
}
