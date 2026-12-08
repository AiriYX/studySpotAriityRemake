import { X } from 'lucide-react';
import { askForDueWall } from '../lib/due';
import { usePlanner } from '../state/PlannerContext';
import { DueRow } from './DueRow';

type Props = { id: string; place: string; isHome: boolean; onClose: () => void };

/** Upcoming due dates, soonest first, in a list that scrolls. */
export function DuePopout({ id, place, isHome, onClose }: Props) {
  const { due } = usePlanner();
  const hasDates = due.upcoming.length > 0;

  // Already home, so there's no page to open: just scroll down to the countdown.
  function showWall() {
    onClose();
    document.querySelector('.due')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <section className={`due-popout ${place}`} id={id} aria-label="Due dates">
      <div className="due-popout-head">
        <h2>Your countdowns</h2>
        <button className="icon" aria-label="Close due dates" onClick={onClose}>
          <X size={24} />
        </button>
      </div>

      {due.error && (
        <div>
          <p role="alert">{due.error}</p>
          <button className="btn pale" onClick={due.retry} disabled={due.pending}>
            Try again
          </button>
        </div>
      )}
      {due.loading ? (
        <p role="status">Loading your countdowns…</p>
      ) : hasDates ? (
        <ul tabIndex={0} aria-label="Due dates list">
          {due.upcoming.map(item => (
            <DueRow key={item.id} item={item} />
          ))}
        </ul>
      ) : (
        <p>Nothing due yet.</p>
      )}

      {isHome ? (
        <button className="btn" onClick={showWall}>
          {hasDates ? 'Jump to countdown' : 'Add one below'}
        </button>
      ) : (
        <a className="btn" href="#/home" onClick={askForDueWall}>
          {hasDates ? 'See all on homepage' : 'Add one on the homepage'}
        </a>
      )}
    </section>
  );
}
