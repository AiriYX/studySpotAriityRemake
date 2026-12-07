import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { mix, skyAt } from './sky';

/** Campus skyline behind the table, with clementine trees. Colours are inline so the invite poster can reuse it. */
const TREES = [[40, 250, 1.1], [170, 262, .8], [285, 268, 1], [590, 262, .95], [665, 274, .7], [955, 270, .75], [1020, 262, 1], [1300, 262, 1.05], [1400, 270, .75], [1530, 254, 1.15]];
const Tower = ({ x, y, w }: { x: number; y: number; w: number }) => <path d={`M${x} 330V${y}h${w / 5}v10h${w / 5}v-10h${w / 5}v10h${w / 5}v-10h${w / 5}V330Z`} />;
const Arch = ({ x, y, h = 26 }: { x: number; y: number; h?: number }) => <path d={`M${x} ${y + h}v${8 - h}q0 -6 6 -11q6 5 6 11v${h - 8}Z`} />;

export function Campus({ dark = 0 }: { dark?: number }) {
  const c = (day: string, night: string) => mix(day, night, dark), wall = c('#AACDE6', '#2E6472'), leaf = c('#97C09A', '#2B6658');
  return <svg className="campus" viewBox="0 0 1600 330" aria-hidden="true">
    <path d="M0 330V180Q190 95 410 160T830 150T1230 165T1600 110V330Z" fill={c('#C5DEF0', '#1C4B59')} />
    <g fill={wall}><path d="M330 330V188H560V330Z" /><Tower x={318} y={150} w={42} /><Tower x={530} y={150} w={42} /><Tower x={408} y={72} w={74} /></g>
    <g fill={c('#FFF4D2', '#FFCF62')}>{[372, 392, 486, 506].map(x => <Arch key={x} x={x} y={212} />)}<Arch x={333} y={180} /><Arch x={545} y={180} /><Arch x={425} y={128} h={34} /><Arch x={453} y={128} h={34} /><circle cx="445" cy="103" r="10" /></g>
    <g fill={wall}><path d="M1060 330V186H1280V330ZM1046 188L1170 122L1294 188Z" /></g>
    <g fill={c('#E4F1FA', '#FFCF62')}>{[1078, 1114, 1150, 1186, 1222, 1252].map(x => <rect key={x} x={x} y="198" width="12" height="110" rx="3" />)}<circle cx="1170" cy="164" r="11" /></g>
    <path d="M0 330V262Q200 222 430 258T880 262T1300 254T1600 240V330Z" fill={c('#B5D5B4', '#21564F')} />
    {TREES.map(([x, y, k]) => <g key={x} transform={`translate(${x} ${y}) scale(${k})`}><path d="M-5 20V-40H5V20Z" fill={c('#7F9F7C', '#1B453F')} /><g fill={leaf}><circle cy="-66" r="40" /><circle cx="-20" cy="-46" r="24" /><circle cx="22" cy="-48" r="24" /></g>{[[-18, -76], [12, -86], [22, -56], [-4, -56], [-28, -46]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="5.5" fill={c('#F3B566', '#E9963A')} />)}</g>)}
  </svg>;
}

export const Stars = ({ dark }: { dark: number }) => dark < .05 ? null : <div className="stars" style={{ opacity: dark }} aria-hidden="true">{Array.from({ length: 46 }, (_, i) => <i key={i} style={{ left: `${(i * 61.8) % 100}%`, top: `${(i * 37.3) % 74}%`, scale: `${.5 + (i % 5) / 4}`, animationDelay: `${-(i % 7) * .6}s` }} />)}</div>;

/** A clementine slice; `left` segments of `of` are still uneaten. */
export function Slice({ left = 10, of = 10 }: { left?: number; of?: number }) {
  const step = Math.PI * 2 / of, p = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  return <svg className="slice" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="49" fill="#E9801A" /><circle r="44.5" fill="#FFF3D6" />
    {Array.from({ length: of }, (_, i) => { const a = -Math.PI / 2 + i * step + .05, b = a + step - .1; return <path key={i} className={i < of - left ? 'eaten' : ''} d={`M${p(7, (a + b) / 2)}L${p(40, a)}A40 40 0 0 1 ${p(40, b)}Z`} fill="#FFB04A" stroke="#FFB04A" strokeWidth="2.500" strokeLinejoin="round" />; })}</svg>;
}

const FROM = 5, TO = 23;
/** The sun (a clementine slice) or moon. Drag it, or use the arrow keys, to change the time of day. */
export function Orb({ hour, label, onChange }: { hour: number; label: string; onChange: (h: number) => void }) {
  const el = useRef<HTMLDivElement>(null), x = Math.max(0, Math.min(1, (hour < FROM ? 23 : hour) / (TO - FROM) - FROM / (TO - FROM))), night = skyAt(hour).night;
  const move = (e: PointerEvent) => { if (!el.current?.hasPointerCapture(e.pointerId)) return; const b = el.current.parentElement!.getBoundingClientRect(); onChange(FROM + Math.max(0, Math.min(1, ((e.clientX - b.left) / b.width - .06) / .88)) * (TO - FROM)); };
  const key = (e: KeyboardEvent) => { const d = { ArrowRight: .5, ArrowUp: .5, ArrowLeft: -.5, ArrowDown: -.5 }[e.key]; if (d) { e.preventDefault(); onChange(Math.max(FROM, Math.min(TO, FROM + x * (TO - FROM) + d))); } };
  return <div ref={el} className={`orb ${night ? 'moon' : ''}`} role="slider" tabIndex={0} aria-label="Time of day" aria-valuemin={FROM} aria-valuemax={TO} aria-valuenow={Math.round((FROM + x * (TO - FROM)) * 10) / 10} aria-valuetext={label} title="Drag me"
    style={{ left: `${6 + x * 88}%`, top: `calc(78px + ${((2 * x - 1) ** 12).toFixed(3)} * var(--drop))` }} onPointerDown={e => { e.preventDefault(); el.current!.setPointerCapture(e.pointerId); }} onPointerMove={move} onKeyDown={key}>
    {night ? <svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="44" fill="#FFF3D6" /><circle cx="-20" cy="-18" r="7" fill="#EBDDB8" /><circle cx="22" cy="-24" r="5" fill="#EBDDB8" /><circle cx="26" cy="22" r="8" fill="#EBDDB8" /><path d="M-22 0Q-14 7 -6 0M6 0Q14 7 22 0M-5 14Q0 19 5 14" fill="none" stroke="#174B4C" strokeWidth="4" strokeLinecap="round" /></svg> : <Slice />}</div>;
}

/** A one-off shower of leaves and orange when the plan is final. */
export const Confetti = () => <div className="confetti" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 13) % 12 / 10}s`, animationDuration: `${2.6 + (i * 7) % 10 / 6}s`, background: ['#F39A2E', '#6E9440', '#FFFBEF', '#174B4C'][i % 4], borderRadius: i % 4 === 1 ? '0 100% 0 100%' : i % 3 ? '50%' : '3px' }} />)}</div>;
