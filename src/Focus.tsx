import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from './icons';
import { Brand } from './Landing';
import { Table } from './Pals';
import { dayKey } from './plan';
import { Confetti, Slice, Stars } from './Scene';
import { skyAt, skyStyle } from './sky';
import { chime, play, wake, type Sound } from './sound';

const STORE = 'studyspot-eaten';
const eatenToday = () => { try { const s = JSON.parse(localStorage.getItem(STORE) || 'null'); return s?.day === dayKey(new Date()) ? Number(s.n) || 0 : 0; } catch { return 0; } };

/** Study timer: the clementine loses a slice for every tenth of the session. */
export function Focus({ hour, who }: { hour: number; who: number[] }) {
  const [mins, setMins] = useState(25), [rest, setRest] = useState(false), [left, setLeft] = useState(25 * 60), [end, setEnd] = useState<number | null>(null);
  const [done, setDone] = useState(false), [eaten, setEaten] = useState(eatenToday), [sound, setSound] = useState<Sound>('Off'), title = useRef(document.title);
  const total = (rest ? 5 : mins) * 60, sky = skyAt(hour), running = end !== null, text = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  useEffect(() => {
    if (end === null) return;
    const tick = () => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s) return;
      setEnd(null); setDone(true); chime();
      if (!rest) { const n = eatenToday() + 1; setEaten(n); try { localStorage.setItem(STORE, JSON.stringify({ day: dayKey(new Date()), n })); } catch { /* private mode */ } }
    };
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, [end]);
  useEffect(() => { document.title = running ? `${text} ${rest ? 'break' : 'focus'}` : title.current; }, [text, running]);
  useEffect(() => () => { document.title = title.current; play('Off'); }, []);

  const set = (m: number, isRest = false) => { if (!isRest) setMins(m); setRest(isRest); setLeft(m * 60); setEnd(null); setDone(false); };
  const start = () => { wake(); setEnd(Date.now() + left * 1000); };
  return <div className={`focus ${sky.night ? 'night' : ''}`} style={skyStyle(hour)}>
    <Stars dark={sky.dark} />
    <nav><Brand /><span className="eaten-count">{eaten ? `${eaten} clementine${eaten > 1 ? 's' : ''} finished today` : 'Focus room'}</span><a className="btn pale" href="#/">Leave</a></nav>
    <main>
      <h1 className="sr">Focus room</h1>
      <div className="timer"><Slice left={done ? 0 : Math.ceil(left / total * 10)} /><div role="timer" aria-label={`${text} left`}><b>{done ? (rest ? 'Ready?' : 'Done!') : text}</b></div></div>
      <div className="row">{done ? <><button className="btn" onClick={() => { wake(); if (rest) set(mins); else { set(5, true); setEnd(Date.now() + 300000); } }}>{rest ? 'Peel another one' : 'Take a 5 minute break'}</button>{!rest && <button className="btn pale" onClick={() => set(mins)}>Skip the break</button>}</>
        : <><button className="btn" onClick={() => running ? setEnd(null) : start()}>{running ? <><Pause size={19} /> Pause</> : <><Play size={19} /> {left < total ? 'Keep going' : 'Start'}</>}</button>{left < total && <button className="btn pale" onClick={() => set(rest ? 5 : mins, rest)}><RotateCcw size={18} /> Start over</button>}</>}</div>
      <div className="dials">{!running && !rest && !done && <div className="switch" role="group" aria-label="Session length">{[15, 25, 50].map(m => <button key={m} aria-pressed={mins === m} onClick={() => set(m)}>{m} min</button>)}</div>}
        <div className="switch" role="group" aria-label="Background sound">{(['Off', 'Rain', 'Waves', 'Hush'] as Sound[]).map(s => <button key={s} aria-pressed={sound === s} onClick={() => { setSound(s); play(s); }}>{s === 'Off' ? 'No sound' : s}</button>)}</div></div>
    </main>
    <Table who={who} dark={sky.dark} happy={done} mood={done ? 'dance' : undefined} lines={done ? ['You did it!', 'Stretch time', 'Snacks?'] : running ? ['You’ve got this', 'Phones down', 'Almost a whole slice', 'Shh, focusing'] : ['Ready when you are', 'Pick a sound']} />
    {done && !rest && <Confetti />}
  </div>;
}
