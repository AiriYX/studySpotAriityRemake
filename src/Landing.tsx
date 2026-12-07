import { useRef, useState } from 'react';
import { Heart, MapPin } from './icons';
import { ImportSchedule } from './Import';
import { Orb, Stars } from './Scene';
import { skyAt, skyStyle } from './sky';
import { Cloud, Face, Pal, Table } from './Pals';
import { dayName, timeText, type Busy, type Schedule } from './schedule';

export type Upcoming = Busy & { study?: boolean };

export const Brand = () => <a className="brand" href="#/"><Pal i={0} /><span>studyspot</span></a>;

type Props = { signedIn: boolean; items: Upcoming[]; example: boolean; hasSchedule: boolean; onImport: (s: Schedule) => void; onForget: () => void; hour: number; skyText: string; live: boolean; weather: '' | 'rain' | 'snow'; onSky: (h: number | null) => void };
export function Landing({ hour, skyText, live, weather, onSky, signedIn, items, example, hasSchedule, onImport, onForget }: Props) {
  const how = useRef<HTMLElement>(null), soon = useRef<HTMLElement>(null), next: Upcoming | undefined = items.find(i => i.study) ?? items[0], start = signedIn ? '#/when' : '#/signin';
  const [friends, setFriends] = useState(2), [hearts, setHearts] = useState([1, 2, 0]), [rain, setRain] = useState(true);
  const sky = skyAt(hour);
  return <div className="landing">
    <div className={`hero ${sky.night ? 'night' : ''}`} style={skyStyle(hour)}>
      <Stars dark={sky.dark} />{weather && <div className="shower" aria-hidden="true"><div className={`drops ${weather}`} /></div>}
      <Cloud className="c1" /><Cloud className="c2" /><Cloud className="c3" />
      <nav><Brand /><div><a className="navlink" href="#/focus">Focus room</a><a className="btn pale" href={start}>{signedIn ? 'My session' : 'Sign in'}</a></div></nav>
      <Orb hour={hour} label={skyText} onChange={onSky} />
      <div className="pitch"><h1>Find a time. Find a table.</h1><p>Plan a study session that fits everyone, at a spot with seats left.</p>
        <div className="row"><a className="btn" href={start}>Plan a session</a><button className="btn pale" onClick={() => how.current?.scrollIntoView({ behavior: 'smooth' })}>How it works</button></div>
        {next && <button className="sign" onClick={() => soon.current?.scrollIntoView({ behavior: 'smooth' })}><MapPin size={19} /><span>Next up: <b>{next.title}, {dayName(next.day)} at {timeText(next.from)}</b></span></button>}</div>
      <Table who={[0, 1, 2, 3]} dark={sky.dark} sleepy={sky.night} lines={sky.night ? ['Zzz', 'One more chapter', 'Five more minutes', 'Is the library still open?'] : ['Who’s free Thursday?', 'Me, after 4!', 'Library or café?', 'Library. Seats left!', 'Is it going to rain?', 'Nope, all clear', 'I’ll bring snacks', 'See you there!']} />
      <div className="live">{skyText}{live ? '' : <button onClick={() => onSky(null)}>Back to now</button>}</div>
    </div>
    <section className="soon" ref={soon} aria-label="Coming up">
      <div className="soon-head"><h2>Coming up</h2>{example && <small>Example week</small>}</div>
      {items.length ? <ul>{items.map(i => <li key={i.day + i.from + i.title} className={i.study ? 'study' : ''}>
        <span>{dayName(i.day)}</span><b>{timeText(i.from)}</b><span className="what">{i.title}</span><span className="what">{i.place || '\u00a0'}</span>{i.study && <Pal i={0} happy />}</li>)}</ul> : <p>Nothing on the calendar. A good time to plan something.</p>}
      <div className="give"><ImportSchedule className="dropzone" onSave={onImport}><b>{hasSchedule ? 'Replace my schedule' : 'Add your class schedule'}</b><span>Drop an .ics or PDF here, or tap to choose. We’ll work out when you’re free.</span></ImportSchedule>
        {hasSchedule && <button className="text" onClick={onForget}>Remove my schedule</button>}</div>
    </section>
    <section className="how" ref={how} aria-label="How it works">
      <article><button className="demo weeks" aria-label="Try it: add a friend’s hours" onClick={() => setFriends(n => n % 4 + 1)}>{[[2, 3], [1, 2], [0, 5], [3, 2], [1, 3]].map(([top, n], i) => <i key={i}>{i < friends + 1 && <b className={i === 2 && friends === 4 ? 'all' : ''} style={{ top: `${top * 20}%`, height: `${n * 20}%` }}>{i === 2 && friends === 4 && <Face />}</b>}</i>)}</button>
        <h2>Mark when you’re free</h2><p>Import your classes or drag over your hours. Orange means everyone can make it.</p><small>{friends === 4 ? 'All four are in!' : `${friends} of 4 friends in. Tap to add one.`}</small></article>
      <article><div className="demo pins3">{[85, 30, 60].map((t, i) => <button key={t} aria-label={`Vote for spot ${i + 1}, ${hearts[i]} votes`} className={hearts[i] === Math.max(...hearts) ? 'top' : ''} onClick={() => setHearts(h => h.map((v, k) => k === i ? v + 1 : v))}><svg className="pinart" viewBox="0 0 80 100" aria-hidden="true"><clipPath id={`d${i}`}><circle cx="40" cy="38" r="25" /></clipPath><path d="M40 98C16 68 6 54 6 38A34 34 0 0 1 74 38C74 54 64 68 40 98Z" /><circle cx="40" cy="38" r="25" fill="#FFFBEF" /><rect clipPath={`url(#d${i})`} x="10" y={63 - t / 2} width="60" height="60" fill="#8FB9BF" /></svg><b key={hearts[i]}><Heart size={16} fill="currentColor" /> {hearts[i]}</b></button>)}</div>
        <h2>Vote on where</h2><p>Type in your favorite spots, vote, and let the group’s top pick win.</p><small>Tap a pin to vote.</small></article>
      <article><button className={`demo wet ${rain ? '' : 'sunny'}`} aria-label="Try it: change the weather" aria-pressed={rain} onClick={() => setRain(!rain)}>{rain ? <span className="drops" /> : <span className="sun" />}<span className="brolly">{rain && <svg viewBox="0 0 160 80" aria-hidden="true"><path d="M6 76A74 74 0 0 1 154 76Q142 62 129 76Q117 62 104 76Q92 62 80 76Q68 62 56 76Q43 62 31 76Q18 62 6 76Z" fill="#174B4C" /><path d="M80 2V-6" stroke="#174B4C" strokeWidth="5" /></svg>}<Pal i={3} happy={!rain} /></span></button>
        <h2>Beat the rain</h2><p>If it’s going to pour, you’ll know early, with a dry time to switch to.</p><small>{rain ? 'Tap to clear the sky.' : 'Tap to make it rain.'}</small></article>
    </section>
    <section className="end"><h2>Your group chat can stop arguing now.</h2><div className="row"><a className="btn warm" href={start}>Plan a session</a><a className="btn pale" href="#/focus">Open the focus room</a></div></section>
    <footer><Brand /><span>A student project, made around City College of New York</span></footer>
  </div>;
}

/** PLACEHOLDER: nothing is verified or sent anywhere. Swap onDone for a real auth provider. */
export function SignIn({ onDone, say }: { onDone: (name: string) => void; say: (t: string) => void }) {
  return <div className="signin">
    <div className="scene"><Brand /><Cloud className="c1" /><Cloud className="c2" /><Table who={[2, 0, 1]} lines={['Hi there!', 'We saved you a seat', 'Coffee’s still hot']} /></div>
    <form autoComplete="off" onSubmit={e => { e.preventDefault(); onDone(String(new FormData(e.currentTarget).get('name')).trim() || 'You'); }}>
      <h1>Save your seat</h1>
      <button type="button" className="btn pale wide" onClick={() => say('Google sign-in isn’t connected yet.')}>Continue with Google</button>
      <div className="or">or</div>
      <label htmlFor="su-name">First name</label><input id="su-name" name="name" required maxLength={20} autoComplete="off" />
      <label htmlFor="su-email">School email</label><input id="su-email" type="email" placeholder="you@school.edu" autoComplete="off" />
      <label htmlFor="su-pass">Password</label><input id="su-pass" type="password" disabled placeholder="Not needed in the demo" />
      <button className="btn wide">Continue</button>
      <button type="button" className="text" onClick={() => onDone('')}>Look around as a guest</button>
      <p className="fine">Demo sign-in. No account is created, and only your first name is kept, in this browser.</p>
    </form>
  </div>;
}
