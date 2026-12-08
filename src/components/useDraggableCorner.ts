import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { readJson, writeJson } from '../lib/storage';

export type Corner = `${'top' | 'bottom'}-${'left' | 'right'}`;

const CORNERS: Corner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
/** Movement smaller than this still counts as a click. */
const DRAG_START = 6;

/**
 * Lets a fixed button be dragged to any corner of the screen, or moved with the arrow keys.
 * The corner is remembered in this browser under `key`.
 */
export function useDraggableCorner(key: string, fallback: Corner, onDragStart: () => void) {
  const [moved, setMoved] = useState<Record<string, Corner>>({});
  const start = useRef<{ x: number; y: number } | null>(null);
  const wasDragged = useRef(false);

  const saved = readJson<Corner>(localStorage, key);
  const corner = moved[key] ?? (saved && CORNERS.includes(saved) ? saved : fallback);

  function moveTo(next: Corner) {
    setMoved(all => ({ ...all, [key]: next }));
    writeJson(localStorage, key, next);
  }

  function stop(button: HTMLElement) {
    start.current = null;
    button.style.translate = '';
  }

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0) return;
      event.preventDefault(); // stops the browser dragging whatever is underneath instead
      wasDragged.current = false;
      start.current = { x: event.clientX, y: event.clientY };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (!start.current) return;
      const x = event.clientX - start.current.x;
      const y = event.clientY - start.current.y;
      if (!wasDragged.current && Math.hypot(x, y) < DRAG_START) return;
      if (!wasDragged.current) onDragStart();
      wasDragged.current = true;
      event.currentTarget.style.translate = `${x}px ${y}px`; // follows the pointer
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (!start.current) return;
      stop(event.currentTarget);
      if (!wasDragged.current) return;
      const down = event.clientY < innerHeight / 2 ? 'top' : 'bottom';
      const across = event.clientX < innerWidth / 2 ? 'left' : 'right';
      moveTo(`${down}-${across}`);
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      stop(event.currentTarget);
    },
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      const [down, across] = corner.split('-') as ['top' | 'bottom', 'left' | 'right'];
      const next: Partial<Record<string, Corner>> = {
        ArrowUp: `top-${across}`,
        ArrowDown: `bottom-${across}`,
        ArrowLeft: `${down}-left`,
        ArrowRight: `${down}-right`,
      };
      const target = next[event.key];
      if (!target) return;
      event.preventDefault();
      onDragStart();
      moveTo(target);
    },
  };

  /** True when the click that follows is only the end of a drag. */
  const endedDrag = () => {
    const dragged = wasDragged.current;
    wasDragged.current = false;
    return dragged;
  };

  return { corner, handlers, endedDrag };
}
