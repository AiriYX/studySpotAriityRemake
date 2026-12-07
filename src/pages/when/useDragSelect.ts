import { useEffect, useRef, useState, type PointerEvent } from 'react';

/** A square on the calendar, by position: which day and which hour row. */
export type Cell = { column: number; row: number };
type Drag = { from: Cell; to: Cell; isFree: boolean };

type Options = {
  canStartAt: (cell: Cell) => boolean;
  /** Starting on a free hour clears it, and starting on a busy one fills it in. */
  isFreeAt: (cell: Cell) => boolean;
  onFinish: (isSelected: (cell: Cell) => boolean, isFree: boolean) => void;
};

/**
 * Drag out a rectangle of hours, like selecting cells in a spreadsheet.
 * Cells are found by their `data-cell="column,row"` attribute. Escape cancels.
 */
export function useDragSelect({ canStartAt, isFreeAt, onFinish }: Options) {
  const [drag, setDrag] = useState<Drag | null>(null);
  // Pointer events can arrive faster than React redraws, so the latest drag is also kept here.
  const latestDrag = useRef<Drag | null>(null);

  function updateDrag(next: Drag | null) {
    latestDrag.current = next;
    setDrag(next);
  }

  function onPointerDown(event: PointerEvent) {
    const cell = event.button === 0 && event.isPrimary ? cellUnder(event) : null;
    if (!cell || !canStartAt(cell)) return;
    event.preventDefault();
    updateDrag({ from: cell, to: cell, isFree: !isFreeAt(cell) });
  }

  function onPointerMove(event: PointerEvent) {
    const current = latestDrag.current;
    const cell = current && cellUnder(event);
    if (!current || !cell) return;
    const hasMoved = cell.column !== current.to.column || cell.row !== current.to.row;
    if (hasMoved) updateDrag({ ...current, to: cell });
  }

  const finish = useRef(() => {});
  finish.current = () => {
    const finished = latestDrag.current;
    if (!finished) return;
    onFinish(cell => isInside(finished, cell), finished.isFree);
    updateDrag(null);
  };

  // Listen on the whole window, since the drag can end outside the calendar.
  useEffect(() => {
    const onPointerUp = () => finish.current();
    const cancel = () => updateDrag(null);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancel();
    };
    addEventListener('pointerup', onPointerUp);
    addEventListener('pointercancel', cancel);
    addEventListener('keydown', onKeyDown);
    return () => {
      removeEventListener('pointerup', onPointerUp);
      removeEventListener('pointercancel', cancel);
      removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return {
    /** What a cell will become when the drag ends, or null if it isn't selected. */
    previewAt: (cell: Cell) => (drag && isInside(drag, cell) ? drag.isFree : null),
    dragHandlers: { onPointerDown, onPointerMove },
  };
}

function cellUnder(event: PointerEvent): Cell | null {
  const element = document
    .elementFromPoint(event.clientX, event.clientY)
    ?.closest<HTMLElement>('[data-cell]');
  if (!element) return null;
  const [column, row] = element.dataset.cell!.split(',').map(Number);
  return { column, row };
}

const isBetween = (value: number, a: number, b: number) =>
  value >= Math.min(a, b) && value <= Math.max(a, b);

const isInside = ({ from, to }: Drag, { column, row }: Cell) =>
  isBetween(column, from.column, to.column) && isBetween(row, from.row, to.row);
