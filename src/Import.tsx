import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CalendarUp, X } from './icons';
import { addDays, clock, dayKey, HOURS, LAST } from './plan';
import { dayName, readSchedule, timeText, toEvents, type Found, type Schedule } from './schedule';

export function Dialog({ title, onClose, children, big }: { title: string; onClose: () => void; children: ReactNode; big?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return createPortal(<dialog ref={ref} className={big ? 'big' : ''} aria-label={title} onClose={onClose} onClick={e => { if (e.target === ref.current) ref.current.close(); }}>
    <div className="sheet"><h2>{title}</h2>{children}<button className="icon close" aria-label="Close" onClick={() => ref.current?.close()}><X size={20} /></button></div>
  </dialog>, document.body);
}

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const toMin = (v: string) => { const [h, m] = v.split(':').map(Number); return h * 60 + m; };

/** A drop target and file button. Found classes are reviewed before anything is saved. */
export function ImportSchedule({ onSave, children, className = '' }: { onSave: (s: Schedule) => void; children: ReactNode; className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [found, setFound] = useState<Found[] | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [over, setOver] = useState(false);
  const [until, setUntil] = useState(() => dayKey(addDays(56))), [hours, setHours] = useState<[number, number]>([9, 21]);
  const take = async (f?: File) => {
    if (!f || busy) return;
    setBusy(true); setError('');
    try { setFound(await readSchedule(f)); } catch (e) { setError(e instanceof Error ? e.message : 'That file couldn’t be read.'); }
    setBusy(false);
  };
  const edit = (id: string, c: Partial<Found>) => setFound(l => l!.map(f => f.id === id ? { ...f, ...c } : f));
  const count = found?.filter(f => f.on).length ?? 0;
  return <>
    <button type="button" className={`${className} ${over ? 'over' : ''}`} aria-busy={busy} onClick={() => input.current?.click()} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}>
      <CalendarUp size={className.includes('btn') ? 18 : 30} />{busy ? 'Reading your file' : children}</button>
    <input ref={input} id={className.includes('btn') ? 'schedule-file-2' : 'schedule-file'} type="file" accept=".ics,.ical,.pdf,text/calendar,application/pdf" hidden onChange={e => { void take(e.target.files?.[0]); e.target.value = ''; }} />
    {error && <Dialog title="That didn’t work" onClose={() => setError('')}><p>{error}</p><div className="row"><button className="btn" onClick={() => { setError(''); input.current?.click(); }}>Try another file</button></div></Dialog>}
    {found && <Dialog big title="Does this look right?" onClose={() => setFound(null)}>
      <form onSubmit={e => { e.preventDefault(); onSave({ events: toEvents(found, until), start: hours[0], end: hours[1] }); setFound(null); }}>
        <ul className="found">{found.map(f => <li key={f.id} className={f.on ? '' : 'off'}>
          <input type="checkbox" id={`on-${f.id}`} aria-label={`Include ${f.title}`} checked={f.on} onChange={e => edit(f.id, { on: e.target.checked })} />
          <input id={`t-${f.id}`} aria-label="Name" value={f.title} maxLength={60} onChange={e => edit(f.id, { title: e.target.value })} />
          {f.weekly ? <div className="weekly">
            <span className="dots">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <button type="button" key={i} aria-label={['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i]} aria-pressed={f.weekly!.days.includes(i)} onClick={() => edit(f.id, { weekly: { ...f.weekly!, days: f.weekly!.days.includes(i) ? f.weekly!.days.filter(x => x !== i) : [...f.weekly!.days, i] } })}>{d}</button>)}</span>
            <span className="times"><input id={`a-${f.id}`} type="time" required aria-label="Starts" value={hhmm(f.weekly.from)} onChange={e => e.target.value && edit(f.id, { weekly: { ...f.weekly!, from: toMin(e.target.value) } })} /> to <input id={`b-${f.id}`} type="time" required aria-label="Ends" value={hhmm(f.weekly.to)} onChange={e => e.target.value && edit(f.id, { weekly: { ...f.weekly!, to: toMin(e.target.value) } })} /></span>
          </div> : <p>{f.dates!.length > 1 ? `${f.dates!.length} times, next ` : ''}{dayName(f.dates![0].day)} at {timeText(f.dates![0].from)}</p>}
        </li>)}</ul>
        <div className="window">
          {found.some(f => f.weekly) && <label>Classes end <input id="until" type="date" required value={until} min={dayKey(addDays(0))} onChange={e => e.target.value && setUntil(e.target.value)} /></label>}
          <label>I can study from <select id="from-hour" value={hours[0]} onChange={e => setHours([+e.target.value, Math.max(+e.target.value + 1, hours[1])])}>{HOURS.map(h => <option key={h} value={h}>{clock(h)}</option>)}</select></label>
          <label>until <select id="to-hour" value={hours[1]} onChange={e => setHours([Math.min(+e.target.value - 1, hours[0]), +e.target.value])}>{[...HOURS.slice(1), LAST].map(h => <option key={h} value={h}>{clock(h)}</option>)}</select></label>
        </div>
        <div className="row"><button className="btn" disabled={!count}>Fill in my free hours</button></div>
        <p className="fine">This replaces the hours you’ve marked. Your file stays on this device.</p>
      </form>
    </Dialog>}
  </>;
}
