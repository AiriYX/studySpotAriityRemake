import { dateText } from '../lib/dates';
import { dueMood, shortTimeLeft, type DueItem } from '../lib/due';
import { DueFruit } from './DueFruit';

/** One due date inside the clementine popout. */
export function DueRow({ item }: { item: DueItem }) {
  const mood = dueMood(item);

  return (
    <li className={`mood-${mood}`}>
      <DueFruit mood={mood} />
      <div>
        <b>{shortTimeLeft(item.day)}</b>
        <span>{item.title}</span>
        <small>
          {item.kind} · {dateText(item.day)}
        </small>
      </div>
    </li>
  );
}
