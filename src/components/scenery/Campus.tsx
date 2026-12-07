import { mixColors } from '../../lib/sky';

const TREES = [
  { x: 40, y: 250, size: 1.1 },
  { x: 170, y: 262, size: 0.8 },
  { x: 285, y: 268, size: 1 },
  { x: 590, y: 262, size: 0.95 },
  { x: 665, y: 274, size: 0.7 },
  { x: 955, y: 270, size: 0.75 },
  { x: 1020, y: 262, size: 1 },
  { x: 1300, y: 262, size: 1.05 },
  { x: 1400, y: 270, size: 0.75 },
  { x: 1530, y: 254, size: 1.15 },
];

/** The campus skyline. Colours are set here, not in CSS, so the invite picture can use it too. */
export function Campus({ dark = 0 }: { dark?: number }) {
  const color = (day: string, night: string) => mixColors(day, night, dark);
  const walls = color('#AACDE6', '#2E6472');
  return (
    <svg className="campus" viewBox="0 0 1600 330" aria-hidden="true">
      <path
        d="M0 330V180Q190 95 410 160T830 150T1230 165T1600 110V330Z"
        fill={color('#C5DEF0', '#1C4B59')}
      />
      <Castle walls={walls} windows={color('#FFF4D2', '#FFCF62')} />
      <Library walls={walls} columns={color('#E4F1FA', '#FFCF62')} />
      <path
        d="M0 330V262Q200 222 430 258T880 262T1300 254T1600 240V330Z"
        fill={color('#B5D5B4', '#21564F')}
      />
      {TREES.map(({ x, y, size }) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
          <Tree
            trunk={color('#7F9F7C', '#1B453F')}
            leaves={color('#97C09A', '#2B6658')}
            fruit={color('#F3B566', '#E9963A')}
          />
        </g>
      ))}
    </svg>
  );
}

const Castle = ({ walls, windows }: { walls: string; windows: string }) => (
  <>
    <g fill={walls}>
      <path d="M330 330V188H560V330Z" />
      <Tower x={318} y={150} width={42} />
      <Tower x={530} y={150} width={42} />
      <Tower x={408} y={72} width={74} />
    </g>
    <g fill={windows}>
      {[372, 392, 486, 506].map(x => (
        <ArchedWindow key={x} x={x} y={212} />
      ))}
      <ArchedWindow x={333} y={180} />
      <ArchedWindow x={545} y={180} />
      <ArchedWindow x={425} y={128} height={34} />
      <ArchedWindow x={453} y={128} height={34} />
      <circle cx="445" cy="103" r="10" />
    </g>
  </>
);

/** A tower with notches along the top. */
function Tower({ x, y, width }: { x: number; y: number; width: number }) {
  const notch = width / 5;
  return (
    <path d={`M${x} 330V${y}h${notch}v10h${notch}v-10h${notch}v10h${notch}v-10h${notch}V330Z`} />
  );
}

const ArchedWindow = ({ x, y, height = 26 }: { x: number; y: number; height?: number }) => (
  <path d={`M${x} ${y + height}v${8 - height}q0 -6 6 -11q6 5 6 11v${height - 8}Z`} />
);

const Library = ({ walls, columns }: { walls: string; columns: string }) => (
  <>
    <g fill={walls}>
      <path d="M1060 330V186H1280V330ZM1046 188L1170 122L1294 188Z" />
    </g>
    <g fill={columns}>
      {[1078, 1114, 1150, 1186, 1222, 1252].map(x => (
        <rect key={x} x={x} y="198" width="12" height="110" rx="3" />
      ))}
      <circle cx="1170" cy="164" r="11" />
    </g>
  </>
);

const FRUIT = [
  { x: -18, y: -76 },
  { x: 12, y: -86 },
  { x: 22, y: -56 },
  { x: -4, y: -56 },
  { x: -28, y: -46 },
];

const Tree = ({ trunk, leaves, fruit }: { trunk: string; leaves: string; fruit: string }) => (
  <>
    <path d="M-5 20V-40H5V20Z" fill={trunk} />
    <g fill={leaves}>
      <circle cy="-66" r="40" />
      <circle cx="-20" cy="-46" r="24" />
      <circle cx="22" cy="-48" r="24" />
    </g>
    {FRUIT.map(({ x, y }) => (
      <circle key={x} cx={x} cy={y} r="5.5" fill={fruit} />
    ))}
  </>
);
