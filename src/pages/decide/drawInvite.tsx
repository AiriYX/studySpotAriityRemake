import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Buddy } from '../../components/buddies/Buddy';
import { Campus } from '../../components/scenery/Campus';
import { skyAt, type Sky } from '../../lib/sky';

export type Invite = {
  title: string;
  place: string;
  date: string;
  time: string;
  names: string[];
  /** Which buddies to draw, by number. */
  buddies: number[];
  skyHour: number;
};

const WIDTH = 1080;
const HEIGHT = 1350;
const CENTER = WIDTH / 2;
const TEXT_WIDTH = 940;
const PLACE_TOP = 200;
const PLACE_LINE_HEIGHT = 1.04;
const TABLE_TOP = 1170;
const IVORY = '#FFFBEF';
const GREEN = '#174B4C';

type Canvas = CanvasRenderingContext2D;

/** Paints the invite as a PNG, sized for group chats and stories. */
export async function drawInvite(invite: Invite): Promise<Blob> {
  await loadFonts();
  const element = document.createElement('canvas');
  element.width = WIDTH;
  element.height = HEIGHT;
  const canvas = element.getContext('2d')!;
  const sky = skyAt(invite.skyHour);

  drawSky(canvas, sky);
  if (sky.isNight) drawStars(canvas);
  drawWords(canvas, invite, sky.isNight ? IVORY : GREEN);
  canvas.drawImage(await toImage(<Campus dark={sky.dark} />, 1600, 330), -290, 845, 1660, 342);
  await drawBuddies(canvas, invite.buddies);
  drawTable(canvas);

  return new Promise((resolve, reject) =>
    element.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error('Could not save the picture'))),
      'image/png',
    ),
  );
}

const font = (weight: number, size: number) => `${weight} ${size}px Poppins, sans-serif`;

/** Canvas text doesn't wait for web fonts, so load each weight first. */
const loadFonts = () =>
  Promise.all(
    [500, 600, 700].map(weight => document.fonts.load(`${weight} 50px Poppins`).catch(() => [])),
  );

function drawSky(canvas: Canvas, sky: Sky) {
  const gradient = canvas.createLinearGradient(0, 200, 0, 1150);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(1, sky.horizon);
  canvas.fillStyle = gradient;
  canvas.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawStars(canvas: Canvas) {
  canvas.fillStyle = IVORY;
  for (let i = 0; i < 110; i++) {
    const x = (i * 667) % WIDTH;
    const y = (i * 403) % 900;
    const isBehindWords = x > 60 && x < 1020 && y > 80 && y < 800;
    if (isBehindWords) continue;
    canvas.globalAlpha = 0.35 + (i % 4) / 6;
    canvas.beginPath();
    canvas.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    canvas.fill();
  }
  canvas.globalAlpha = 1;
}

function drawWords(canvas: Canvas, invite: Invite, color: string) {
  canvas.textAlign = 'center';
  canvas.fillStyle = color;
  drawFittedLine(canvas, invite.title, 600, 46, 130);

  const { lines, size } = fitPlaceName(canvas, invite.place);
  lines.forEach((line, i) =>
    canvas.fillText(line, CENTER, PLACE_TOP + size + i * size * PLACE_LINE_HEIGHT),
  );

  const belowPlace = PLACE_TOP + size + lines.length * size * PLACE_LINE_HEIGHT;
  canvas.font = font(600, 62);
  canvas.fillText(invite.date, CENTER, belowPlace + 30);
  canvas.fillText(invite.time, CENTER, belowPlace + 108);
  if (invite.names.length) {
    drawFittedLine(canvas, `With ${invite.names.join(', ')}`, 500, 40, belowPlace + 190);
  }
}

/** Shrinks the text until it fits on one line. */
function drawFittedLine(canvas: Canvas, text: string, weight: number, size: number, y: number) {
  canvas.font = font(weight, size);
  while (canvas.measureText(text).width > TEXT_WIDTH && size > 24) {
    size -= 2;
    canvas.font = font(weight, size);
  }
  canvas.fillText(text, CENTER, y);
}

/** The biggest size at which the place name fits in three lines. */
function fitPlaceName(canvas: Canvas, name: string) {
  let size = 124;
  let lines = wrapText(canvas, name, size);
  const isTooBig = () =>
    lines.length > 3 ||
    lines.length * size > 330 ||
    lines.some(line => canvas.measureText(line).width > TEXT_WIDTH);
  while (isTooBig() && size > 44) {
    size -= 4;
    lines = wrapText(canvas, name, size);
  }
  return { lines, size };
}

function wrapText(canvas: Canvas, text: string, size: number) {
  canvas.font = font(700, size);
  const [firstWord, ...words] = text.split(' ');
  const lines = [firstWord];
  for (const word of words) {
    const longerLine = `${lines.at(-1)} ${word}`;
    if (canvas.measureText(longerLine).width > TEXT_WIDTH) lines.push(word);
    else lines[lines.length - 1] = longerLine;
  }
  return lines;
}

async function drawBuddies(canvas: Canvas, buddies: number[]) {
  const gap = Math.min(240, 960 / Math.max(buddies.length, 1));
  const width = gap * 1.06;
  const height = (width * 660) / 620;
  for (const [seat, number] of buddies.entries()) {
    const x = CENTER + (seat - (buddies.length - 1) / 2) * gap - width / 2;
    const image = await toImage(<Buddy number={number} happy />, 620, 660);
    canvas.drawImage(image, x, 1190 - width * 0.93, width, height);
  }
}

function drawTable(canvas: Canvas) {
  canvas.fillStyle = GREEN;
  canvas.fillRect(0, TABLE_TOP, WIDTH, HEIGHT - TABLE_TOP);
  canvas.fillStyle = '#2A6C6D';
  canvas.fillRect(0, TABLE_TOP, WIDTH, 14);
  canvas.fillStyle = IVORY;
  canvas.font = font(700, 50);
  canvas.fillText('studyspot', CENTER, 1282);
}

/** Turns one of our SVG components into an image the canvas can draw. */
async function toImage(drawing: ReactNode, width: number, height: number) {
  const container = document.createElement('div');
  const root = createRoot(container);
  flushSync(() => root.render(drawing));
  const svg = container.querySelector('svg')!;
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  const markup = new XMLSerializer().serializeToString(svg);
  root.unmount();

  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  await image.decode();
  return image;
}
