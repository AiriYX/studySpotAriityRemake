import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { skyAt } from '../../lib/sky';
import { OrangeSlice } from './OrangeSlice';

const FIRST_HOUR = 5;
const LAST_HOUR = 23;
const HOURS = LAST_HOUR - FIRST_HOUR;
const SIDE_MARGIN = 0.06; // keeps the sun this far from the edges, as a share of the width

const KEY_STEPS: Record<string, number> = {
  ArrowRight: 0.5,
  ArrowUp: 0.5,
  ArrowLeft: -0.5,
  ArrowDown: -0.5,
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

type Props = { hour: number; label: string; onChange: (hour: number) => void };

/** The sun or moon. Drag it, or use the arrow keys, to change the time of day. */
export function SunSlider({ hour, label, onChange }: Props) {
  const slider = useRef<HTMLDivElement>(null);
  const shownHour = hour < FIRST_HOUR ? LAST_HOUR : Math.min(hour, LAST_HOUR); // after midnight, stay at the end
  const progress = (shownHour - FIRST_HOUR) / HOURS;
  const { isNight } = skyAt(hour);

  // High and flat across the headline, dipping only at the two ends.
  const dip = ((2 * progress - 1) ** 12).toFixed(3);
  const position = {
    left: `${(SIDE_MARGIN + progress * (1 - SIDE_MARGIN * 2)) * 100}%`,
    top: `calc(78px + ${dip} * var(--drop))`,
  };

  function startDrag(event: PointerEvent) {
    event.preventDefault();
    slider.current!.setPointerCapture(event.pointerId);
  }

  function drag(event: PointerEvent) {
    if (!slider.current?.hasPointerCapture(event.pointerId)) return;
    const sky = slider.current.parentElement!.getBoundingClientRect();
    const across = (event.clientX - sky.left) / sky.width;
    const newProgress = clamp((across - SIDE_MARGIN) / (1 - SIDE_MARGIN * 2), 0, 1);
    onChange(FIRST_HOUR + newProgress * HOURS);
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = KEY_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    onChange(clamp(shownHour + step, FIRST_HOUR, LAST_HOUR));
  }

  return (
    <div
      ref={slider}
      className={`orb ${isNight ? 'moon' : ''}`}
      style={position}
      role="slider"
      tabIndex={0}
      title="Drag me"
      aria-label="Time of day"
      aria-valuemin={FIRST_HOUR}
      aria-valuemax={LAST_HOUR}
      aria-valuenow={Math.round(shownHour * 10) / 10}
      aria-valuetext={label}
      onPointerDown={startDrag}
      onPointerMove={drag}
      onKeyDown={onKeyDown}
    >
      {isNight ? <Moon /> : <OrangeSlice />}
    </div>
  );
}

const Moon = () => (
  <svg viewBox="-50 -50 100 100" aria-hidden="true">
    <circle r="44" fill="#FFF3D6" />
    <circle cx="-20" cy="-18" r="7" fill="#EBDDB8" />
    <circle cx="22" cy="-24" r="5" fill="#EBDDB8" />
    <circle cx="26" cy="22" r="8" fill="#EBDDB8" />
    <path
      d="M-22 0Q-14 7 -6 0M6 0Q14 7 22 0M-5 14Q0 19 5 14"
      fill="none"
      stroke="#174B4C"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </svg>
);
