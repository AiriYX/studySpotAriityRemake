import { X } from 'lucide-react';
import { askForDueWall } from '../lib/due';
import { usePlanner } from '../state/PlannerContext';
import { DueRow } from './DueRow';

/** Upcoming due dates, soonest first, in a list that scrolls. */
export function DuePopout({ id, onClose }: { id: string; onClose: () => void }) {
  const { due } = usePlanner();
  const hasDates = due.upcoming.length > 0;

  return (
    <section className="due-popout" id={id} aria-label="Due dates">
      <div className="due-popout-head">
        <h2>Due soon</h2>
        <button className="icon" aria-label="Close due dates" onClick={onClose}>
          <X size={24} />
        </button>
      </div>

      {hasDates ? (
        <ul tabIndex={0} aria-label="Due dates list">
          {due.upcoming.map(item => (
            <DueRow key={item.id} item={item} />
          ))}
        </ul>
      ) : (
        <p>Nothing due yet.</p>
      )}

      <a className="btn" href="#/" onClick={askForDueWall}>
        {hasDates ? 'See all on homepage' : 'Add one on the homepage'}
      </a>
    </section>
  );
}
