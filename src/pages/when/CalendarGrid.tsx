import { Check } from 'lucide-react';
import { Fragment } from 'react';
import { FIRST_HOUR, HOURS } from '../../lib/config';
import { hourText, isPast, slotKey } from '../../lib/dates';
import type { Session } from '../../lib/types';
import { usePlanner } from '../../state/PlannerContext';
import { DayBlocks } from './DayBlocks';
import { DayHeading } from './DayHeading';
import { gridColumn, gridRow } from './gridPosition';
import { HourButton } from './HourButton';
import { useDragSelect, type Cell } from './useDragSelect';

/** Seven days across and the open hours down. */
export function CalendarGrid({ days, session }: { days: string[]; session: Session | null }) {
  const { plan, actor, markSlots } = usePlanner();
  const savedSlots = new Set(plan.free[actor.id]);

  const slotAt = ({ column, row }: Cell) => slotKey(days[column], HOURS[row]);
  const isPastAt = ({ column, row }: Cell) => isPast(days[column], HOURS[row]);
  const allCells = days.flatMap((_, column) => HOURS.map((_, row) => ({ column, row })));

  const { previewAt, dragHandlers } = useDragSelect({
    canStartAt: cell => !isPastAt(cell),
    isFreeAt: cell => savedSlots.has(slotAt(cell)),
    onFinish: (isSelected, isFree) => {
      const cells = allCells.filter(cell => isSelected(cell) && !isPastAt(cell));
      markSlots(cells.map(slotAt), isFree);
    },
  });

  /** Is the person being filled in free here? Shows the result while still dragging. */
  function isActorFree(cell: Cell) {
    const preview = isPastAt(cell) ? null : previewAt(cell);
    return preview ?? savedSlots.has(slotAt(cell));
  }

  return (
    <div className="grid" {...dragHandlers}>
      {days.map((day, column) => (
        <DayHeading key={day} day={day} column={column} isChosen={day === session?.day} />
      ))}
      {HOURS.map((hour, row) => (
        <div key={hour} className="hour" style={{ gridColumn: 1, gridRow: gridRow(row) }}>
          {hourText(hour)}
        </div>
      ))}
      {days.map((day, column) => (
        <DayBlocks
          key={day}
          day={day}
          column={column}
          session={session}
          isActorFree={row => isActorFree({ column, row })}
        />
      ))}
      {HOURS.map((hour, row) => (
        <div
          key={hour}
          className="hour-line"
          aria-hidden="true"
          style={{ gridColumn: '2 / -1', gridRow: gridRow(row) }}
        />
      ))}
      {days.map((day, column) => (
        <Fragment key={day}>
          {HOURS.map((hour, row) => (
            <HourButton
              key={hour}
              day={day}
              hour={hour}
              cell={{ column, row }}
              isActorFree={isActorFree({ column, row })}
            />
          ))}
        </Fragment>
      ))}
      {session && <SessionBlock days={days} session={session} />}
    </div>
  );
}

/** The dark green block with a check that marks the chosen time. */
function SessionBlock({ days, session }: { days: string[]; session: Session }) {
  const { day, hour, len } = session;
  if (!days.includes(day)) return null;
  return (
    <div
      key={`${day}${hour}${len}`} // a new key replays the pop-in
      className="session"
      style={{
        gridColumn: gridColumn(days.indexOf(day)),
        gridRow: `${gridRow(hour - FIRST_HOUR)} / span ${len}`,
      }}
    >
      <Check size={14} strokeWidth={3} />
      <span>{hourText(hour)}</span>
    </div>
  );
}
