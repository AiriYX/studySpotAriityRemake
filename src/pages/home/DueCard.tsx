import { X } from 'lucide-react';
import { DueFruit } from '../../components/DueFruit';
import { dateText } from '../../lib/dates';
import { dueMood, shortTimeLeft, type DueItem } from '../../lib/due';

/** One sticky note on your due date board. */
export function DueCard({
  item,
  onRemove,
  disabled,
}: {
  item: DueItem;
  onRemove: () => void;
  disabled?: boolean;
}) {
  const mood = dueMood(item);

  return (
    <li className={`mood-${mood}`}>
      <DueFruit mood={mood} />
      <b className="due-left">{shortTimeLeft(item.day)}</b>
      <span className="due-name" title={item.title}>
        {item.title}
      </span>
      <span className="due-when">
        <span>{item.kind}</span>
        <span>{dateText(item.day)}</span>
      </span>
      <button
        className="due-remove"
        aria-label={`Remove ${item.title}`}
        onClick={onRemove}
        disabled={disabled}
      >
        <X size={18} />
      </button>
    </li>
  );
}
