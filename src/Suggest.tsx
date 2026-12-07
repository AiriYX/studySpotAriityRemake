import { useEffect, useState } from 'react';
import { MapPin, Search } from './icons';
import { searchPlaces, type Place } from './plan';

/** Type a place, pick a match, or put an unlisted one on the map by hand. */
export function Suggest({ onPick, onManual }: { onPick: (p: Place) => void; onManual: (name: string) => void }) {
  const [q, setQ] = useState(''), [list, setList] = useState<Place[] | null>(null), [failed, setFailed] = useState(false);
  const text = q.trim();
  useEffect(() => {
    setList(null); setFailed(false);
    if (text.length < 3) return;
    const stop = new AbortController(), t = setTimeout(() => searchPlaces(text, stop.signal).then(setList).catch(() => { if (!stop.signal.aborted) { setFailed(true); setList([]); } }), 350);
    return () => { clearTimeout(t); stop.abort(); };
  }, [text]);
  return <form className="suggest" onSubmit={e => { e.preventDefault(); if (list?.[0]) { onPick(list[0]); setQ(''); } else if (list && text) { onManual(text); setQ(''); } }}>
    <label htmlFor="suggest">Suggest a place</label>
    <div className="field"><Search size={19} /><input id="suggest" value={q} onChange={e => setQ(e.target.value)} placeholder="Café, library, anywhere" autoComplete="off" maxLength={60} onKeyDown={e => { if (e.key === 'Escape') setQ(''); }} /></div>
    {text.length >= 3 && <ul aria-label="Matches" aria-live="polite">
      {!list && <li className="note">Searching</li>}
      {failed && <li className="note">Search isn’t available right now.</li>}
      {list?.map(p => <li key={p.key}><button type="button" onClick={() => { onPick(p); setQ(''); }}><b>{p.name}</b><span>{p.where || p.kind}</span></button></li>)}
      {list && <li><button type="button" className="own" onClick={() => { onManual(text); setQ(''); }}><MapPin size={17} /> Place “{text}” on the map myself</button></li>}
    </ul>}
  </form>;
}
