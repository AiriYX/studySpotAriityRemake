import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Dialog } from './Import';
import { Pal } from './Pals';
import { Campus } from './Scene';
import { skyAt } from './sky';

type Invite = { title: string; place: string; date: string; time: string; names: string[]; who: number[]; hour: number };
const W = 1080, H = 1350;

/** Turn one of our SVG components into something a canvas can draw. */
async function picture(node: React.ReactNode, w: number, h: number) {
  const box = document.createElement('div'), root = createRoot(box);
  flushSync(() => root.render(node));
  const svg = box.querySelector('svg')!;
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', String(w)); svg.setAttribute('height', String(h));
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  root.unmount();
  await img.decode();
  return img;
}

async function draw(v: Invite): Promise<Blob> {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, sky = skyAt(v.hour), ink = sky.night ? '#FFFBEF' : '#174B4C';
  c.width = W; c.height = H;
  await Promise.all(['700 100px Poppins', '600 50px Poppins', '500 40px Poppins'].map(f => document.fonts.load(f).catch(() => [])));
  const bg = g.createLinearGradient(0, 200, 0, 1150); bg.addColorStop(0, sky.top); bg.addColorStop(1, sky.low);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  if (sky.night) { g.fillStyle = '#FFFBEF'; for (let i = 0; i < 110; i++) { const x = (i * 667) % W, y = (i * 403) % 900; if (x > 60 && x < 1020 && y > 80 && y < 800) continue; /* keep the words clear */ g.globalAlpha = .35 + (i % 4) / 6; g.beginPath(); g.arc(x, y, 2 + i % 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
  g.textAlign = 'center'; g.fillStyle = ink;
  const fit = (t: string, weight: number, size: number, max = 940) => { let s = size; do g.font = `${weight} ${s}px Poppins, sans-serif`; while (g.measureText(t).width > max && (s -= 2) > 24); return s; };
  fit(v.title, 600, 46); g.fillText(v.title, W / 2, 130);
  // Place name: up to three lines at whatever size fits.
  const wrap = (size: number) => { g.font = `700 ${size}px Poppins, sans-serif`; return v.place.split(' ').reduce<string[]>((l, w) => { const t = l.length ? `${l[l.length - 1]} ${w}` : w; if (l.length && g.measureText(t).width > 940) l.push(w); else l[Math.max(0, l.length - 1)] = t; return l; }, []); };
  let size = 124, lines = wrap(size);
  while ((lines.length > 3 || lines.some(l => g.measureText(l).width > 940) || lines.length * size > 330) && size > 44) lines = wrap(size -= 4);
  lines.forEach((l, i) => g.fillText(l, W / 2, 200 + size + i * size * 1.04));
  let y = 200 + size + lines.length * size * 1.04;
  g.font = '600 62px Poppins, sans-serif'; g.fillText(v.date, W / 2, y + 30); g.fillText(v.time, W / 2, y + 108);
  const who = v.names.length ? `With ${v.names.join(', ')}` : '';
  fit(who, 500, 40); g.fillText(who, W / 2, y + 190);
  g.drawImage(await picture(<Campus dark={sky.dark} />, 1600, 330), -290, 845, 1660, 342);
  const n = Math.max(v.who.length, 1), gap = Math.min(240, 960 / n), pal = gap * 1.06;
  for (const [k, i] of v.who.entries()) g.drawImage(await picture(<Pal i={i} happy />, 620, 660), W / 2 + (k - (n - 1) / 2) * gap - pal / 2, 1190 - pal * .93, pal, pal * 660 / 620);
  g.fillStyle = '#174B4C'; g.fillRect(0, 1170, W, 180); g.fillStyle = '#2A6C6D'; g.fillRect(0, 1170, W, 14);
  g.fillStyle = '#FFFBEF'; g.font = '700 50px Poppins, sans-serif'; g.fillText('studyspot', W / 2, 1282);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('poster')), 'image/png'));
}

export function Poster({ invite, onClose }: { invite: Invite; onClose: () => void }) {
  const [file, setFile] = useState<{ file: File; url: string } | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    let url = '', gone = false;
    draw(invite).then(b => { if (gone) return; url = URL.createObjectURL(b); setFile({ file: new File([b], 'study-invite.png', { type: 'image/png' }), url }); }).catch(() => setFailed(true));
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, []);
  return <Dialog title="Your invite" onClose={onClose}>
    {failed ? <p>The picture couldn’t be made in this browser. Use “Copy for group chat” instead.</p> : <div className="poster">{file ? <img src={file.url} alt={`Invite: ${invite.place}, ${invite.date}, ${invite.time}`} /> : <p>Painting your invite</p>}</div>}
    {file && <div className="row"><a className="btn" href={file.url} download="study-invite.png">Save picture</a>{navigator.canShare?.({ files: [file.file] }) && <button className="btn pale" onClick={() => void navigator.share({ files: [file.file] }).catch(() => { /* closed the share sheet */ })}>Share</button>}</div>}
  </Dialog>;
}
