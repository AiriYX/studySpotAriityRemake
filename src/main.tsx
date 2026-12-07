import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight, Check, CloudRain, Dices, ExternalLink, Heart, LogOut, Picture, Snowflake, Sun, Trash2, UserPlus } from './icons';
import { Dialog, ImportSchedule } from './Import';
import { Brand, Landing, SignIn, type Upcoming } from './Landing';
import { Cloud, Pal, Table } from './Pals';
import { Focus } from './Focus';
import { Poster } from './Poster';
import { Confetti, Stars } from './Scene';
import { campusClock, clockFromSky, skyAt, skyHour, skyStyle, type Sun as SunTimes } from './sky';
import { SpotMap, type MapHandle } from './SpotMap';
import { addDays, clock, dayKey, freeFor, slot, snowy, HOURS, icsFile, isPast, LAST, loadForecast, loadPlan, mapsUrl, MAX_PEOPLE, newId, parseDay, planFromHash, planLink, samplePlan, savePlan, seatsTaken, span, walkMinutes, weatherFor, type Forecast, type Kind, type Place, type Plan, type Spot } from './plan';
import { freeAround, loadSchedule, saveSchedule, timeText, type Schedule } from './schedule';
import { Suggest } from './Suggest';
import { Heatmap } from './When';
import './style.css';

type Time = { day: string; hour: number };
type Choice = { time: Time | null; spot: string | null; len: number; week: number };
type User = { id: string; name: string };
const STEPS = [['when', 'When'], ['where', 'Where'], ['decide', 'Decide']] as const;
const weekday = (k: string, style: 'long' | 'short' = 'long') => parseDay(k).toLocaleDateString('en-US', { weekday: style });
const dateOf = (k: string) => parseDay(k).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const names = (a: string[]) => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
const seatWord = (n: number) => n >= 80 ? 'Packed' : n >= 55 ? 'Filling up' : 'Plenty of seats';
const read = <T,>(s: Storage, k: string, or: T): T => { try { return JSON.parse(s.getItem(k) || 'null') ?? or; } catch { return or; } };
const write = (s: Storage, k: string, v: unknown) => { try { s.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const routeNow = () => location.hash.startsWith('#plan=') ? 'when' : location.hash.replace(/^#\/?/, '');

function App() {
  const [route, setRoute] = useState(routeNow);
  const [user, setUser] = useState<User | null>(() => read<User | null>(localStorage, 'studyspot-user', null));
  const [plan, setPlan] = useState<Plan>(loadPlan);
  const [choice, setChoice] = useState<Choice>(() => read(sessionStorage, 'studyspot-choice', { time: null, spot: null, len: 2, week: 0 }));
  const [acting, setActing] = useState(''), [more, setMore] = useState(false), [schedule, setSchedule] = useState<Schedule | null>(loadSchedule);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [group, setGroup] = useState(false), [adding, setAdding] = useState<string | null>(null), [tiePick, setTiePick] = useState(''), [toast, setToast] = useState('');
  const [incoming, setIncoming] = useState<Plan | null>(planFromHash);
  const [sunTimes, setSunTimes] = useState<SunTimes>({ rise: 7, set: 17.5 }), [clockNow, setClockNow] = useState(campusClock), [dragged, setDragged] = useState<number | null>(null), [poster, setPoster] = useState(false);
  const map = useRef<MapHandle>(null), timer = useRef(0);

  const change = (f: (p: Plan) => Plan) => setPlan(p => { const next = { ...f(p), sample: false }; savePlan(next); return next; });
  const choose = (c: Partial<Choice>) => setChoice(o => { const next = { ...o, ...c }; write(sessionStorage, 'studyspot-choice', next); return next; });
  const say = (t: string) => { setToast(t); clearTimeout(timer.current); timer.current = window.setTimeout(() => setToast(''), 3500); };
  const copy = async (text: string, done: string) => { try { await navigator.clipboard.writeText(text); say(done); } catch { say('Your browser blocked copying. Allow clipboard access and try again.'); } };
  const go = (r: string) => { location.hash = `/${r}`; };

  useEffect(() => {
    const stop = new AbortController();
    const minute = setInterval(() => setClockNow(campusClock()), 60000);
    loadForecast(stop.signal).then(f => { setForecast(f.hours); if (f.sun) setSunTimes(f.sun); }).catch(() => { /* the app works without a forecast */ });
    const hash = () => { const p = planFromHash(); if (p) setIncoming(p); setRoute(routeNow()); setAdding(null); scrollTo(0, 0); };
    addEventListener('hashchange', hash);
    return () => { clearInterval(minute); stop.abort(); removeEventListener('hashchange', hash); };
  }, []);

  const { len, week } = choice;
  const you = plan.people.find(p => p.id === user?.id) ?? plan.people[0];
  const actor = plan.people.find(p => p.id === acting) ?? you, total = plan.people.length;
  const index = (id: string) => plan.people.findIndex(p => p.id === id);
  const days = Array.from({ length: 7 }, (_, i) => dayKey(addDays(week * 7 + i)));
  const votes = (s: Spot) => plan.votes[s.id]?.length ?? 0;
  const ranked = [...plan.spots].sort((a, b) => votes(b) - votes(a)), leader: Spot | undefined = ranked[0];
  const spot = plan.spots.find(s => s.id === choice.spot) ?? leader;
  const tied = leader && votes(leader) ? ranked.filter(s => votes(s) === votes(leader)) : [];
  const winner = tied.length === 1 ? tied[0] : tied.find(s => s.id === tiePick);

  // Best sessions this week: most people, then dry weather, then free seats. No overlaps.
  const best = useMemo(() => {
    const all = days.flatMap(day => HOURS.filter(h => h + len <= LAST && !isPast(day, h)).map(hour => {
      const n = freeFor(plan, day, hour, len).length, wet = !!weatherFor(forecast, day, hour, len)?.wet;
      return { day, hour, n, wet, score: n * 100 - (wet ? 40 : 0) - (leader ? seatsTaken(leader, day, hour, len) / 5 : 0) };
    })).filter(c => c.n > 0).sort((a, b) => b.score - a.score);
    const out: typeof all = [];
    for (const c of all) if (!out.some(o => o.day === c.day && Math.abs(o.hour - c.hour) < len)) out.push(c);
    return out;
  }, [plan, week, len, forecast]);
  const raw = choice.time && days.includes(choice.time.day) ? choice.time : best[0] ?? { day: days[1], hour: 14 };
  const now = { day: raw.day, hour: Math.min(raw.hour, LAST - len) };
  const same = (t: Time) => t.day === now.day && t.hour === now.hour;
  const top = best.slice(0, more ? 8 : 4), options: Time[] = top.some(same) ? top : [now, ...top.slice(0, -1)];
  const going = freeFor(plan, now.day, now.hour, len);
  const sky = weatherFor(forecast, now.day, now.hour, len), wetWord = sky?.snow ? 'Snow' : 'Rain';
  const dry = best.find(b => !b.wet && b.n >= going.length), when = `${weekday(now.day)}, ${span(now.hour, len)}`;

  const signIn = (name: string) => {
    const u = { id: plan.people[0].id, name: name || plan.people[0].name };
    if (name) change(p => ({ ...p, people: p.people.map((x, i) => i ? x : { ...x, name }) }));
    write(localStorage, 'studyspot-user', u); setUser(u); go('when');
  };
  const signOut = () => { localStorage.removeItem('studyspot-user'); setUser(null); go(''); };
  const paint = (keys: string[], on: boolean) => {
    const own = (plan.free[actor.id] ?? []).filter(k => !keys.includes(k)), next = { ...plan, free: { ...plan.free, [actor.id]: on ? [...own, ...keys] : own } };
    const full = (p: Plan, k: string) => { const [day, h] = k.split('@'); return freeFor(p, day, +h).length === total; };
    const won = on && total > 1 ? keys.find(k => full(next, k) && !full(plan, k)) : undefined;
    change(p => ({ ...p, free: { ...p.free, [actor.id]: next.free[actor.id] } }));
    if (won) { const [day, h] = won.split('@'); say(`It’s a match! Everyone’s free ${weekday(day)} at ${clock(+h)}.`); }
  };
  const importSchedule = (s: Schedule) => {
    saveSchedule(s); setSchedule(s); setActing('');
    change(p => ({ ...p, free: { ...p.free, [you.id]: freeAround(s) } }));
    say('Schedule added. Your free hours are filled in.');
  };
  const vote = (s: Spot) => change(p => { const v = p.votes[s.id] ?? []; return { ...p, votes: { ...p.votes, [s.id]: v.includes(actor.id) ? v.filter(x => x !== actor.id) : [...v, actor.id] } }; });
  const putSpot = (s: Spot) => { change(p => ({ ...p, spots: [s, ...p.spots], votes: { ...p.votes, [s.id]: [actor.id] } })); choose({ spot: s.id }); say(`${s.name} added with ${actor.name}’s vote.`); };
  const suggest = (p: Place) => {
    const same = plan.spots.find(s => s.name.toLowerCase() === p.name.toLowerCase() && Math.hypot(s.lat - p.lat, s.lng - p.lng) < 0.003);
    if (!same) return putSpot({ id: newId(), name: p.name, kind: p.kind, lat: p.lat, lng: p.lng, custom: true });
    choose({ spot: same.id });
    if (plan.votes[same.id]?.includes(actor.id)) say(`${same.name} is already on the list.`); else vote(same);
  };
  const addSpot = (f: FormData) => {
    const at = map.current?.center(), name = String(f.get('name')).trim();
    if (!name) return;
    if (!at) return say('The map hasn’t loaded, so there’s nowhere to drop the pin.');
    putSpot({ id: newId(), name, kind: f.get('kind') as Kind, lat: at.lat, lng: at.lng, custom: true }); setAdding(null);
  };
  const removeSpot = (s: Spot) => { change(p => { const { [s.id]: _, ...rest } = p.votes; return { ...p, spots: p.spots.filter(x => x.id !== s.id), votes: rest }; }); choose({ spot: null }); };
  const closeIncoming = () => { if (location.hash.startsWith('#plan=')) history.replaceState(null, '', '#/when'); setIncoming(null); };
  const join = (id: string | null) => {
    const p = incoming!, fresh = { id: newId(), name: user!.name }, joined = id ? p : { ...p, people: [...p.people, fresh] }, who = id ?? fresh.id;
    const next = schedule && !joined.free[who]?.length ? { ...joined, free: { ...joined.free, [who]: freeAround(schedule) } } : joined;
    const u = id ? { id, name: p.people.find(x => x.id === id)!.name } : fresh;
    savePlan(next); setPlan(next); write(localStorage, 'studyspot-user', u); setUser(u); choose({ time: null, spot: null }); setActing(''); closeIncoming();
  };
  const set = plan.decided, coming = set ? plan.people.filter(p => set.who.includes(p.id)) : [], absent = plan.people.filter(p => !coming.includes(p));
  const away = set ? Math.round((parseDay(set.day).getTime() - addDays(0).getTime()) / 864e5) : -1;
  const setSky = set ? weatherFor(forecast, set.day, set.hour, set.len) : null, setWet = setSky?.snow ? 'Snow' : 'Rain';
  const confirm = () => { if (winner) { const d = { ...now, len, spot: winner, who: going.map(p => p.id) }; change(p => ({ ...p, decided: d })); scrollTo(0, 0); } };
  const reopen = () => { setTiePick(''); change(p => ({ ...p, decided: undefined })); };

  // Landing board: the next study session plus the next classes.
  const minute = new Date().getHours() * 60 + new Date().getMinutes(), today = dayKey(new Date()), ahead = (u: Upcoming) => u.day > today || (u.day === today && u.to > minute);
  const study: Upcoming[] = (set ? [{ title: plan.group, day: set.day, from: set.hour * 60, to: (set.hour + set.len) * 60, place: set.spot.name, study: true }] : []).filter(ahead);
  const example = !study.length && !schedule;
  const upcoming: Upcoming[] = (example ? [{ title: 'CSC 220', place: 'NAC Building', day: dayKey(addDays(1)), from: 660, to: 735 }, { title: 'BIO 101', place: 'Marshak Hall', day: dayKey(addDays(2)), from: 840, to: 915 }, { title: 'Finals prep', place: 'City College Library', day: dayKey(addDays(3)), from: 960, to: 1080, study: true }]
    : [...study, ...(schedule?.events ?? []).filter(ahead).slice(0, 3 - study.length)]).sort((a, b) => a.day.localeCompare(b.day) || a.from - b.from);
  const download = () => {
    if (!set) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([icsFile(plan, set.spot, set.day, set.hour, set.len)], { type: 'text/calendar' }));
    a.download = 'study-session.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const notice = <div className={`toast ${toast ? 'on' : ''}`} role="status">{toast && <><Check size={18} /> {toast}</>}</div>;
  const step = STEPS.findIndex(s => s[0] === route);
  const hour = dragged ?? skyHour(clockNow, sunTimes), shown = dragged === null ? clockNow : clockFromSky(dragged, sunTimes), air = forecast?.[slot(today, Math.floor(clockNow))];
  const weather = !air || air.code < 51 ? '' : snowy(air.code) ? 'snow' : 'rain';
  const skyText = dragged === null ? `Live sky: ${timeText(Math.floor(shown * 60))} in New York${air ? `, ${air.temp}°` : ''}` : timeText(Math.round(shown * 4) * 15);
  if (route === 'focus') return <Focus hour={skyHour(clockNow, sunTimes)} who={plan.people.map((_, i) => i).slice(0, 4)} />;
  if (route === 'signin' || (step >= 0 && !user)) return <><SignIn onDone={signIn} say={say} />{notice}</>;
  if (step < 0) return <><Landing hour={hour} skyText={skyText} live={dragged === null} weather={weather} onSky={setDragged} signedIn={!!user} items={upcoming} example={example} hasSchedule={!!schedule} onImport={importSchedule} onForget={() => { saveSchedule(null); setSchedule(null); say('Schedule removed. Your marked hours stay.'); }} />{notice}</>;
  const picker = <select id="acting" aria-label="Who you’re filling in for" value={actor.id} onChange={e => setActing(e.target.value)}>{plan.people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>;

  const faces = (ids: string[]) => <span className="faces">{ids.map(id => <Pal key={id} i={index(id)} />)}</span>;
  // The final page wears the sky your session will have.
  const goHour = route === 'decide' && set ? skyHour(set.hour + .5, sunTimes) : null, goSky = skyAt(goHour ?? 12);
  return <div className={`app page-${route} ${goHour === null ? '' : `page-go ${goSky.night ? 'night' : ''}`}`} style={goHour === null ? undefined : skyStyle(goHour)}>
    <header><Brand />
      <nav aria-label="Steps">{STEPS.map(([id, label], i) => <a key={id} href={`#/${id}`} aria-current={i === step ? 'step' : undefined} className={i < step ? 'done' : ''}><i>{i < step ? <Check size={15} strokeWidth={3} /> : i + 1}</i>{label}</a>)}</nav>
      <div className="me"><Pal i={index(you.id)} /><span>{you.name}</span><button className="icon" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={18} /></button></div>
    </header>

    {route === 'when' && <main>
      <div className="title"><h1>When can everyone study?</h1><button className="btn pale crew" onClick={() => setGroup(true)}>{faces(plan.people.map(p => p.id))}<UserPlus size={18} /> Group</button></div>
      <Heatmap plan={plan} days={days} week={week} setWeek={w => choose({ week: w, time: null })} actor={actor} picker={picker} pick={{ ...now, len }} onPaint={paint}><ImportSchedule className="btn plain" onSave={importSchedule}>Import schedule</ImportSchedule></Heatmap>
      <section className="best" aria-label="Best times">
        <div className="bar"><h2>Best times</h2><div className="switch" role="group" aria-label="How long">{[1, 2, 3].map(n => <button key={n} aria-pressed={len === n} onClick={() => choose({ len: n })}>{n} hr</button>)}</div>{best.length > 4 && <button className="text" onClick={() => setMore(!more)}>{more ? 'Fewer times' : 'More times'}</button>}</div>
        <div className="options">{options.map(o => { const w = weatherFor(forecast, o.day, o.hour, len), f = freeFor(plan, o.day, o.hour, len); return <button key={o.day + o.hour} className="option" aria-pressed={same(o)} onClick={() => choose({ time: { day: o.day, hour: o.hour } })}>
          <span>{weekday(o.day)}{w && <em>{w.wet ? w.snow ? <Snowflake size={17} /> : <CloudRain size={17} /> : <Sun size={17} />}{w.temp}°</em>}</span><b>{span(o.hour, len)}</b><span>{f.length === total ? 'Everyone’s free' : `${f.length} of ${total} free`}{faces(f.map(p => p.id))}</span></button>; })}</div>
        <a className="btn" href="#/where">Choose a place <ArrowRight size={19} /></a>
      </section>
    </main>}

    {route === 'where' && <main>
      <div className="title"><h1>Where should you meet?</h1><a className="btn pale" href="#/when"><ArrowLeft size={18} /> {when}</a></div>
      <div className="two">
        <section className="card mapcard" aria-label="Map">
          <SpotMap ref={map} spots={plan.spots} selected={spot} pin={s => <button className={`pin ${s.id === spot?.id ? 'on' : ''}`} onClick={() => choose({ spot: s.id })} aria-label={s.name}>
            <svg viewBox="0 0 80 100" aria-hidden="true"><path d="M40 98C16 68 6 54 6 38A34 34 0 0 1 74 38C74 54 64 68 40 98Z" /><circle cx="40" cy="38" r="14" fill="#FFFBEF" /></svg><span>{s.name}</span></button>}>
            {adding !== null && <><form className="add" onSubmit={e => { e.preventDefault(); addSpot(new FormData(e.currentTarget)); }}>
              <label htmlFor="spot-name">Move the map so the cross is on your spot</label>
              <input id="spot-name" name="name" defaultValue={adding} placeholder="Name of the spot" maxLength={60} required />
              <select id="spot-kind" name="kind" aria-label="Kind of spot"><option>Café</option><option>Library</option><option>Outdoors</option><option>Other</option></select>
              <div className="row"><button className="btn">Add</button><button type="button" className="btn pale" onClick={() => setAdding(null)}>Cancel</button></div>
            </form><div className="cross" aria-hidden="true" /></>}
          </SpotMap>
        </section>
        <aside>
          <Suggest onPick={suggest} onManual={setAdding} />
          {sky?.wet && <div className="warn" role="status">{sky.snow ? <Snowflake size={24} /> : <CloudRain size={24} />}<div><b>{wetWord} likely at {clock(now.hour)}</b>{dry ? <button onClick={() => choose({ time: { day: dry.day, hour: dry.hour } })}>Switch to {weekday(dry.day)}, {clock(dry.hour)}</button> : <span>Dress for the walk over.</span>}</div></div>}
          <ul className="spots">{plan.spots.map(s => {
            const t = seatsTaken(s, now.day, now.hour, len), on = s.id === spot?.id, min = walkMinutes(s), voted = !!plan.votes[s.id]?.includes(actor.id);
            return <li key={s.id} className={on ? 'on' : ''}>
              <button className="name" aria-pressed={on} onClick={() => choose({ spot: s.id })}><b>{s.name}</b><span>{s.kind === 'Outdoors' && sky?.wet ? `Outdoors, ${wetWord.toLowerCase()} likely` : `${seatWord(t)}, ${min < 2 ? 'on campus' : min > 90 ? 'far away' : `${min} min walk`}`}</span><i className="meter"><i style={{ width: `${t}%` }} /></i></button>
              <button className="vote" aria-pressed={voted} aria-label={`Vote for ${s.name}, ${votes(s)} so far`} onClick={() => vote(s)}><Heart key={String(voted)} size={18} />{votes(s)}</button>
              {votes(s) > 0 && <div className="backers">{faces(plan.people.filter(p => plan.votes[s.id].includes(p.id)).map(p => p.id))}<span>{names(plan.people.filter(p => plan.votes[s.id].includes(p.id)).map(p => p.name))}</span></div>}
              {on && <div className="more"><a href={mapsUrl(s)} target="_blank" rel="noreferrer">Google Maps <ExternalLink size={14} /></a><button onClick={() => removeSpot(s)}><Trash2 size={14} /> Remove</button></div>}
            </li>;
          })}</ul>
          <label className="voter">Voting as {picker}</label>
          <a className="btn wide" href="#/decide">See the votes <ArrowRight size={19} /></a>
          <p className="fine">Seat levels are sample estimates.</p>
        </aside>
      </div>
    </main>}

    {route === 'decide' && !set && <main className="tally">
      <h1>{!tied.length ? 'No votes yet' : tied.length > 1 && !winner ? `It’s a ${tied.length}-way tie` : tied.length > 1 ? `${winner!.name} breaks the tie` : `${winner!.name} is in the lead`}</h1>
      <p>{!tied.length ? 'Go back and tap a heart on the places you like.' : tied.length > 1 ? 'Tap one of the tied places, or leave it to luck.' : `For ${when}. Confirm to make it final.`}</p>
      {tied.length > 0 && <ol>{ranked.filter(s => votes(s)).map(s => { const tie = tied.length > 1 && tied.includes(s), won = s === winner, t = seatsTaken(s, now.day, now.hour, len); return <li key={s.id} className={won ? 'won' : ''}>
        <button disabled={!tie} aria-pressed={tie ? won : undefined} onClick={() => setTiePick(s.id)}><i style={{ width: `${100 * votes(s) / votes(leader!)}%` }} /><span><b>{s.name}</b><small>{seatWord(t)}</small></span><span className="voters" aria-label={`Votes from ${names(plan.people.filter(p => plan.votes[s.id].includes(p.id)).map(p => p.name))}`}>{faces(plan.people.filter(p => plan.votes[s.id].includes(p.id)).map(p => p.id))}<b>{votes(s)}</b></span></button></li>; })}</ol>}
      <div className="row">{winner && <button className="btn" onClick={confirm}><Check size={19} /> Confirm {winner.name}</button>}{tied.length > 1 && <button className="btn pale" onClick={() => { const rest = tied.filter(s => s.id !== tiePick); setTiePick(rest[Math.floor(Math.random() * rest.length)].id); }}><Dices size={19} /> Pick for us</button>}<a className="btn pale" href="#/where"><ArrowLeft size={18} /> Back to places</a></div>
    </main>}

    {route === 'decide' && set && <main className="final">
      <Stars dark={goSky.dark} />{setSky?.wet ? <div className="shower" aria-hidden="true"><div className={`drops ${setSky.snow ? 'snow' : ''}`} /></div> : <><Cloud className="c1" /><Cloud className="c2" /></>}
      <div className="pitch"><h1>{set.spot.name}</h1><p className="spotname">{dateOf(set.day)}, {span(set.hour, set.len)}</p>{away >= 0 && <p className="away">{away === 0 ? 'Today!' : away === 1 ? '1 day to go' : `${away} days to go`}</p>}
        <p>{!absent.length ? 'Everyone can make it.' : coming.length ? `${names(coming.map(p => p.name))} can make it. ${names(absent.map(p => p.name))} can’t.` : 'Nobody has marked this time as free yet.'}{setSky && (setSky.wet ? ` ${setWet} is likely, so dress for it.` : ` ${setSky.temp}° and dry.`)}</p>
        <div className="row"><button className="btn" onClick={download}>Add to calendar</button><button className="btn pale" onClick={() => setPoster(true)}><Picture size={19} /> Make an invite</button><button className="btn pale" onClick={() => copy(`${plan.group}: ${dateOf(set.day)}, ${span(set.hour, set.len)} at ${set.spot.name}.${setSky?.wet ? ` ${setWet} likely, dress for it.` : ''} ${mapsUrl(set.spot)}`, 'Message copied. Paste it in your group chat.')}>Copy for group chat</button></div>
        <div className="row links"><a className="text" href="#/focus">Open the focus room</a><button className="text" onClick={reopen}>Reopen the vote</button></div></div>
      <Table who={coming.map(p => index(p.id))} dark={goSky.dark} happy lines={['See you there!', 'I’ll bring snacks', 'Window seat is mine', 'We’ve got this']} /><Confetti />
      {poster && <Poster onClose={() => setPoster(false)} invite={{ title: plan.group, place: set.spot.name, date: dateOf(set.day), time: span(set.hour, set.len), names: coming.map(p => p.name), who: coming.map(p => index(p.id)), hour: goHour! }} />}
    </main>}

    {group && <Dialog title="Your group" onClose={() => setGroup(false)}>
      <form onSubmit={e => {
        e.preventDefault(); const form = e.currentTarget, f = new FormData(form), extra = String(f.get('new') ?? '').trim();
        change(p => { const people = p.people.map(x => ({ ...x, name: String(f.get(x.id) ?? '').trim() || x.name })); return { ...p, people: extra && people.length < MAX_PEOPLE ? [...people, { id: newId(), name: extra }] : people }; });
        if (extra) form.querySelector<HTMLInputElement>('#new-person')!.value = ''; else setGroup(false);
      }}>
        {plan.people.map((p, i) => <div className="person" key={p.id}><Pal i={i} /><input id={`p-${p.id}`} name={p.id} aria-label={`Name of ${p.name}`} defaultValue={p.name} maxLength={20} />
          <button type="button" className="icon" aria-label={`Remove ${p.name}`} disabled={p.id === you.id} onClick={() => change(x => { const { [p.id]: _, ...free } = x.free; return { ...x, free, people: x.people.filter(y => y.id !== p.id), decided: x.decided && { ...x.decided, who: x.decided.who.filter(y => y !== p.id) }, votes: Object.fromEntries(Object.entries(x.votes).map(([k, v]) => [k, v.filter(y => y !== p.id)])) }; })}><Trash2 size={18} /></button></div>)}
        {total < MAX_PEOPLE && <div className="person"><Pal i={total} /><input id="new-person" name="new" aria-label="Add someone" placeholder="Add someone" maxLength={20} /></div>}
        <div className="row"><button className="btn">Save</button><button type="button" className="btn pale" onClick={() => copy(planLink(plan), 'Invite link copied. It opens a copy of this plan.')}>Copy invite link</button></div>
        {total > 1 && <button type="button" className="text" onClick={() => { const s = samplePlan(); change(() => ({ ...s, people: [you], free: {}, votes: {} })); choose({ time: null }); setGroup(false); }}>Start over with just me</button>}
      </form>
    </Dialog>}

    {incoming && <Dialog title="You’re invited" onClose={closeIncoming}>
      <p>Which one are you? Joining replaces the plan saved in this browser.</p>
      <div className="joiners">{incoming.people.map((p, i) => <button key={p.id} onClick={() => join(p.id)}><Pal i={i} />{p.name}</button>)}{incoming.people.length < MAX_PEOPLE && <button onClick={() => join(null)}><Pal i={incoming.people.length} />Someone new</button>}</div>
    </Dialog>}
    {notice}
  </div>;
}

createRoot(document.getElementById('root')!).render(<App />);
