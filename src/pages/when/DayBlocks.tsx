import { OrangeFace } from '../../components/buddies/OrangeFace';
import { FIRST_HOUR, HOURS } from '../../lib/config';
import { isPast, slotKey } from '../../lib/dates';
import type { Session } from '../../lib/types';
import { isWetHour } from '../../lib/weather';
import { usePlanner } from '../../state/PlannerContext';
import { gridColumn, gridRow } from './gridPosition';
import { heatColor } from './heatColor';

type Props = {
  day: string;
  column: number;
  session: Session | null;
  isActorFree: (row: number) => boolean;
};

/** One day's colours: how many people are free, a strip on the left for your hours and one on the right for rain. */
export function DayBlocks({ day, column, session, isActorFree }: Props) {
  const { plan, actor, forecast } = usePlanner();
  const groupSize = plan.people.length;
  const others = plan.people.filter(person => person !== actor);

  const freeCounts = HOURS.map((hour, row) => {
    const othersFree = others.filter(person => plan.free[person.id]?.includes(slotKey(day, hour)));
    return othersFree.length + (isActorFree(row) ? 1 : 0);
  });
  const actorHours = HOURS.map((_, row) => (isActorFree(row) ? 1 : 0));

  // Blocks also break at the chosen session, so it gets clean edges.
  const breaks =
    day === session?.day
      ? [session.hour - FIRST_HOUR, session.hour - FIRST_HOUR + session.len]
      : [];
  const wetHours = HOURS.map(hour =>
    isWetHour(forecast?.[slotKey(day, hour)]) && !isPast(day, hour) ? 1 : 0,
  );

  const place = ({ start, length }: Block) => ({
    gridColumn: gridColumn(column),
    gridRow: `${gridRow(start)} / span ${length}`,
  });

  return (
    <>
      <div className="track" style={place({ start: 0, length: HOURS.length, value: 0 })} />
      {toBlocks(freeCounts, breaks).map(block => (
        <div
          key={`heat${block.start}`}
          className="heat"
          style={{ ...place(block), background: heatColor(block.value, groupSize) }}
        >
          {block.value === groupSize && groupSize > 1 && <OrangeFace />}
        </div>
      ))}
      {toBlocks(actorHours).map(block => (
        <div key={`mine${block.start}`} className="lane" style={place(block)} />
      ))}
      {toBlocks(wetHours).map(block => (
        <div key={`wet${block.start}`} className="lane wet-lane" style={place(block)} />
      ))}
    </>
  );
}

type Block = { start: number; length: number; value: number };

/** Joins equal neighbours into blocks and drops the zeros: [0, 2, 2, 1] -> a 2 block and a 1 block. */
function toBlocks(values: number[], breaks: number[] = []) {
  const blocks: Block[] = [];
  values.forEach((value, row) => {
    const last = blocks.at(-1);
    if (last && last.value === value && !breaks.includes(row)) last.length++;
    else blocks.push({ start: row, length: 1, value });
  });
  return blocks.filter(block => block.value > 0);
}
