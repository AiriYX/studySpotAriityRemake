import { useEffect, useState } from 'react';
import { Campus } from './Scene';

/** Each click moves a buddy to the next mood, then back to normal. */
const MOODS = ['shake', 'sleep', 'rush', 'dance', 'idea'] as const;
type Mood = typeof MOODS[number];
const DOING: Record<Mood, string> = { shake: 'shaking', sleep: 'sleeping', rush: 'rushing', dance: 'dancing', idea: 'having an idea' };

const SAYS: Record<Mood, string> = { shake: 'Too much coffee!', sleep: 'Five more minutes', rush: 'I’m so late!', dance: 'Finals are over!', idea: 'Library. Now.' };

/** The study buddies: one citrus character per person, told apart by what they wear. */
const FRUIT = [['#F39A2E', '#DD7416'], ['#F7C948', '#DFA21F'], ['#A9C95F', '#7FA33C']];

function Eyes({ happy, mood }: { happy?: boolean; mood?: Mood }) {
  const line = { fill: 'none', stroke: '#173B3C', strokeWidth: 4.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  if (mood === 'sleep') return <path d="M-23 -4Q-16 4 -9 -4M9 -4Q16 4 23 -4" {...line} />;
  if (mood === 'rush') return <path d="M-22 -11L-10 -4L-22 3M22 -11L10 -4L22 3" {...line} />;
  if (mood === 'shake') return <>{[-16, 16].map(x => <g key={x}><circle cx={x} cy="-4" r="10" fill="#fff" stroke="#173B3C" strokeWidth="3" /><circle cx={x} cy="-4" r="3" fill="#173B3C" /></g>)}</>;
  if (happy || mood === 'dance') return <path d="M-23 -1Q-16 -10 -9 -1M9 -1Q16 -10 23 -1" {...line} />;
  const r = mood === 'idea' ? 7.5 : 5.5;
  return <><circle cx="-16" cy="-3" r={r} /><circle cx="16" cy="-3" r={r} /><circle cx="-14" cy="-5" r={r / 3} fill="#fff" /><circle cx="18" cy="-5" r={r / 3} fill="#fff" /></>;
}

/** What floats around a buddy in each mood. */
function Props({ mood }: { mood: Mood }) {
  if (mood === 'sleep') return <g className="zzz" fill="currentColor"><text x="44" y="-38" fontSize="16">z</text><text x="53" y="-52" fontSize="21">z</text><text x="64" y="-68" fontSize="27">Z</text></g>;
  if (mood === 'shake') return <g className="buzz" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"><path d="M-58 -34q-8 9 0 18M-68 -40q-12 15 0 30M58 -34q8 9 0 18M68 -40q12 15 0 30" /></g>;
  if (mood === 'rush') return <g><path className="dash" d="M-64 -26H-100M-66 -6H-118M-62 14H-96" stroke="#fff" strokeWidth="5" strokeLinecap="round" /><path className="sweat" d="M42 -46C34 -35 35 -28 42 -28C49 -28 50 -35 42 -46Z" fill="#4F9FD0" /></g>;
  if (mood === 'dance') return <g className="notes" fill="currentColor"><path d="M-58 -50v-26l20 -5v26a7 5 0 1 1 -4 -4.500v-14l-12 3v20a7 5 0 1 1 -4 -4.500Z" /><path d="M52 -62v-28q10 3 11 14q-4 -5 -7 -5v20a7 5 0 1 1 -4 -4.500Z" /></g>;
  return <g transform="translate(-44 12) scale(.85)"><g className="bulb"><circle cy="-92" r="15" fill="#FFD75E" /><path d="M-6 -78H6V-70H-6Z" fill="#174B4C" /><path d="M0 -116V-124M-21 -108L-27 -114M21 -108L27 -114M-25 -90H-33M25 -90H33" stroke="#F39A2E" strokeWidth="4" strokeLinecap="round" /></g></g>;
}

function Body({ i, happy, mood }: { i: number; happy?: boolean; mood?: Mood }) {
  const [skin, shade] = FRUIT[Math.floor(i / 4) % 3], wear = i % 4;
  return <g>
    <circle r="50" fill={shade} /><path d="M-50 0A50 50 0 1 1 33 37.6A58 58 0 0 1 -50 0Z" fill={skin} />
    <path d="M-35 -17A39 39 0 0 1 -18 -34" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="6" strokeLinecap="round" />
    {wear !== 2 && <><path d="M0 -47C1 -54 3 -58 7 -62" stroke="#47622B" strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M4 -55C10 -74 30 -77 44 -68C37 -53 19 -47 4 -55Z" fill="#6E9440" /><path d="M8 -57C18 -63 27 -66 38 -67" stroke="#47622B" strokeWidth="2" fill="none" /></>}
    <g className="eyes" fill="#173B3C"><Eyes happy={happy} mood={mood} /></g>
    {mood === 'sleep' || mood === 'rush' ? <ellipse cy="13" rx={mood === 'rush' ? 8 : 4.5} ry={mood === 'rush' ? 6 : 4.5} fill="#173B3C" /> : mood === 'dance' || mood === 'idea' ? <path d="M-10 8H10Q8 21 0 21Q-8 21 -10 8Z" fill="#173B3C" /> : <path d={mood === 'shake' ? 'M-11 17L-6 12L-1 17L4 12L9 17' : 'M-7 8Q0 16 7 8'} fill="none" stroke="#173B3C" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />}
    <ellipse cx="-28" cy="9" rx="7" ry="4.5" fill="#D7520A" opacity=".45" /><ellipse cx="28" cy="9" rx="7" ry="4.5" fill="#D7520A" opacity=".45" />
    {wear === 1 && <g><path d="M-47 -6A47 47 0 0 1 47 -6" fill="none" stroke="#37868A" strokeWidth="7" /><rect x="-58" y="-14" width="16" height="30" rx="8" fill="#37868A" /><rect x="42" y="-14" width="16" height="30" rx="8" fill="#37868A" /></g>}
    {wear === 2 && <g><path d="M-46 -22C-44 -66 44 -66 46 -22Z" fill="#8FC3E6" /><rect x="-50" y="-30" width="100" height="15" rx="7.5" fill="#FFFBEF" /><circle cy="-60" r="10" fill="#FFFBEF" /></g>}
    {wear === 3 && <g fill="#ffffff40" stroke="#174B4C" strokeWidth="4"><circle cx="-16" cy="-3" r="13" /><circle cx="16" cy="-3" r="13" /><path d="M-3 -4Q0 -7 3 -4M-29 -5L-45 -9M29 -5L45 -9" fill="none" /></g>}
  </g>;
}

export const Pal = ({ i, happy }: { i: number; happy?: boolean }) => <svg className="pal" viewBox="-62 -80 124 132" aria-hidden="true"><Body i={i} happy={happy} /></svg>;

/** Just the face and leaf, for blocks that are already orange. */
export const Face = () => <svg className="face" viewBox="-34 -34 68 54" aria-hidden="true"><path d="M0 -14C5 -33 21 -36 33 -29C28 -15 13 -9 0 -14Z" fill="#47622B" /><path d="M-23 1Q-16 -8 -9 1M9 1Q16 -8 23 1M-7 9Q0 17 7 9" fill="none" stroke="#173B3C" strokeWidth="4.5" strokeLinecap="round" /><ellipse cx="-27" cy="11" rx="6" ry="4" fill="#D7520A" opacity=".55" /><ellipse cx="27" cy="11" rx="6" ry="4" fill="#D7520A" opacity=".55" /></svg>;

/** Everyone who is coming hops in and sits down at the linen-covered table. */
export function Table({ who, happy, lines = [], dark = 0, sleepy, mood }: { who: number[]; happy?: boolean; lines?: string[]; dark?: number; sleepy?: boolean; mood?: Mood }) {
  const [moods, setMoods] = useState<Record<number, Mood | undefined>>({});
  const [talk, setTalk] = useState<{ k: number; text: string; line: number } | null>(null);
  const moodOf = (p: number, k: number) => moods[p] ?? mood ?? (sleepy && k % 2 === 0 ? 'sleep' : undefined); // late at night, every other buddy nods off
  const poke = (p: number, k: number) => {
    const was = moodOf(p, k), next = was ? MOODS[MOODS.indexOf(was) + 1] : MOODS[0];
    setMoods(m => ({ ...m, [p]: next }));
    setTalk(t => ({ k, text: next ? SAYS[next] : 'Back to work', line: t?.line ?? -1 }));
  };
  useEffect(() => setTalk(t => t && lines.length ? { k: 0, text: lines[0], line: 0 } : t), [lines.join()]); // new topic, new line straight away
  // The buddies take turns talking; a click butts in and the chat carries on after.
  useEffect(() => {
    if (!who.length || !lines.length) return;
    const t = setTimeout(() => setTalk(now => { const line = ((now?.line ?? -1) + 1) % lines.length; return { k: line % who.length, text: lines[line], line }; }), talk ? 3000 : 2500);
    return () => clearTimeout(t);
  }, [talk, who.length, lines.join()]);
  const gap = Math.min(128, 560 / Math.max(who.length, 1)), size = Math.min(1.1, gap / 112), x0 = 320 - gap * (who.length - 1) / 2;
  return <div className="table"><Campus dark={dark} />
    <div className="stage"><svg viewBox="0 100 640 216" role="group" aria-label="Study buddies">
      {who.map((p, k) => { const now = moodOf(p, k); return <g key={p} transform={`translate(${x0 + k * gap} ${250 - 42 * size})`}>
        <g className={`walk ${k < who.length / 2 ? 'left' : 'right'}`} style={{ animationDelay: `${k * 0.28}s` }}><g className="hop" style={{ animationDelay: `${k * 0.28}s` }}><g className="bob" style={{ animationDelay: `${2 + k * 0.35}s` }}><g transform={`scale(${size})`}>
          <g className={`buddy ${now ?? ''}`} role="button" tabIndex={0} aria-label={`Buddy ${k + 1}${now ? `, ${DOING[now]}` : ''}`} onMouseDown={e => e.preventDefault()} onClick={() => poke(p, k)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(p, k); } }}>
            <g className="act"><Body i={p} happy={happy} mood={now} />{now && <Props mood={now} />}</g></g></g></g></g></g>
      </g>; })}
      <g pointerEvents="none" aria-hidden="true"><rect x="-3000" y="236" width="6640" height="90" fill="#174B4C" /><rect x="-3000" y="236" width="6640" height="7" fill="#2A6C6D" />
      <g transform="translate(0 222)">
      <g className="steam" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round"><path d="M186 18q-6-7 0-14t0-13" /><path d="M200 18q-6-7 0-14t0-13" /></g>
      <path d="M174 24H212V46A12 12 0 0 1 200 58H186A12 12 0 0 1 174 46Z" fill="#FFFBEF" /><path d="M212 31h5a8 8 0 0 1 0 16h-5" fill="none" stroke="#FFFBEF" strokeWidth="5" />
      <path d="M276 58Q298 44 320 56Q342 44 364 58V28Q342 16 320 27Q298 16 276 28Z" fill="#FFFBEF" /><path d="M320 27V56M286 33Q300 27 312 33M286 42Q300 36 312 42M328 33Q340 27 354 33M328 42Q340 36 354 42" fill="none" stroke="#8FC3E6" strokeWidth="2.5" />
      <rect x="424" y="46" width="78" height="13" rx="3" fill="#8FC3E6" /><rect x="430" y="33" width="66" height="13" rx="3" fill="#D7520A" /><rect x="426" y="20" width="70" height="13" rx="3" fill="#CFE6F5" />
      </g></g>
    </svg>
    {talk && talk.k < who.length && <span key={`${talk.k}${talk.text}`} aria-hidden="true" className={`bubble ${who.length > 1 && talk.k === 0 ? 'start' : who.length > 1 && talk.k === who.length - 1 ? 'end' : ''}`} style={{ left: `${(x0 + talk.k * gap) / 6.4}%` }}>{talk.text}</span>}</div>
  </div>;
}

export const Cloud = ({ className = '' }: { className?: string }) => <svg className={`cloud ${className}`} viewBox="0 0 160 70" aria-hidden="true"><path d="M28 66A24 24 0 0 1 30 18A36 36 0 0 1 96 14A28 28 0 0 1 136 30A18 18 0 0 1 134 66Z" /></svg>;
