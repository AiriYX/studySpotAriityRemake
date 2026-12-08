import type { MouseEvent } from 'react';
import { whoIsFree } from '../../lib/bestTimes';
import { hourText, isPast, slotKey, weekdayText } from '../../lib/dates';
import { usePlanner } from '../../state/PlannerContext';
import { gridColumn, gridRow } from './gridPosition';
import type { Cell } from './useDragSelect';

type Props = { day: string; hour: number; cell: Cell; isActorFree: boolean };

/** The invisible button over each hour: hover names, keyboard control and the drag target. */
export function HourButton({ day, hour, cell, isActorFree }: Props) {
  const { plan, actor, forecast, markSlots } = usePlanner();
  const slot = slotKey(day, hour);
  const past = isPast(day, hour);
  const free = whoIsFree(plan, { day, hour, len: 1 });
  const freeNames = free.map(person => person.name).join(', ') || 'nobody yet';

  const weather = forecast?.[slot];
  const weatherText = weather
    ? `, ${weather.temp}°, ${weather.rainChance}% chance of rain or snow`
    : '';

  function onClick(event: MouseEvent) {
    const isFromKeyboard = event.detail === 0; // the mouse is handled by dragging
    if (isFromKeyboard && !past) markSlots([slot], !isActorFree);
  }

  return (
    <button
      data-cell={`${cell.column},${cell.row}`}
      data-slot={slot}
      className={past ? 'past' : ''}
      style={{ gridColumn: gridColumn(cell.column), gridRow: gridRow(cell.row) }}
      title={`${hourText(hour)}: ${freeNames}${weatherText}`}
      aria-label={`${weekdayText(day)} ${hourText(hour)}, ${free.length} of ${plan.people.length} free, ${actor.name} ${isActorFree ? 'free' : 'busy'}${weatherText}`}
      aria-pressed={isActorFree}
      aria-disabled={past}
      onClick={onClick}
    />
  );
}
