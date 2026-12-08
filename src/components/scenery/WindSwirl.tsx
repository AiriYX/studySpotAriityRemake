import type { CSSProperties } from 'react';

type Gust = {
  top: number;
  width: number;
  seconds: number;
  delay: number;
  opacity: number;
  drift: number;
};
type Leaf = {
  top: number;
  size: number;
  seconds: number;
  delay: number;
  drift: number;
  color: string;
};

/** Negative delays start each one partway across, so the room isn't empty at first. */
const GUSTS: Gust[] = [
  { top: 12, width: 240, seconds: 9, delay: -1, opacity: 0.5, drift: -26 },
  { top: 27, width: 170, seconds: 12, delay: -7, opacity: 0.32, drift: 18 },
  { top: 42, width: 270, seconds: 8, delay: -4, opacity: 0.45, drift: -14 },
  { top: 57, width: 190, seconds: 11, delay: -9, opacity: 0.3, drift: 24 },
  { top: 71, width: 250, seconds: 10, delay: -5, opacity: 0.4, drift: -20 },
  { top: 85, width: 180, seconds: 13, delay: -2, opacity: 0.28, drift: 16 },
];

const LEAVES: Leaf[] = [
  { top: 20, size: 20, seconds: 12, delay: -3, drift: -50, color: '#f39a2e' },
  { top: 38, size: 16, seconds: 15, delay: -10, drift: 40, color: '#8fc29a' },
  { top: 63, size: 18, seconds: 13, delay: -6, drift: -36, color: '#f39a2e' },
  { top: 80, size: 15, seconds: 16, delay: -12, drift: 30, color: '#8fc29a' },
];

export function WindSwirl() {
  return (
    <div className="wind" aria-hidden="true">
      {GUSTS.map(({ top, width, seconds, delay, opacity, drift }) => (
        <svg
          key={top}
          className="gust"
          viewBox="0 0 220 44"
          width={width}
          height={(width * 44) / 220}
          style={cssVars({
            top: `${top}%`,
            '--seconds': `${seconds}s`,
            '--delay': `${delay}s`,
            '--o': opacity,
            '--drift': `${drift}px`,
          })}
        >
          <path d="M4 30 C40 30 60 14 100 16 S150 32 180 24 C200 18 214 24 211 33 C208 42 190 40 190 31 C190 25 198 23 202 27" />
        </svg>
      ))}
      {LEAVES.map(({ top, size, seconds, delay, drift, color }) => (
        <svg
          key={top}
          className="leaf"
          viewBox="0 0 20 20"
          width={size}
          height={size}
          style={cssVars({
            top: `${top}%`,
            '--seconds': `${seconds}s`,
            '--delay': `${delay}s`,
            '--o': 0.9,
            '--drift': `${drift}px`,
          })}
        >
          <path d="M2 18 C2 8 8 2 18 2 C18 12 12 18 2 18 Z" fill={color} />
        </svg>
      ))}
    </div>
  );
}

const cssVars = (vars: Record<string, string | number>) => vars as CSSProperties;
