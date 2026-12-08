import { Plus } from 'lucide-react';
import { useState, type Ref } from 'react';
import { usePlanner } from '../../state/PlannerContext';
import { AddDueDialog } from './AddDueDialog';
import { DueCard } from './DueCard';

/** Your exams, quizzes and assignments as countdown cards, soonest first. */
export function DueWall({ ref }: { ref: Ref<HTMLElement> }) {
  const { due, user } = usePlanner();
  const [isAdding, setIsAdding] = useState(false);

  return (
    <section className="due" ref={ref} aria-label="Exam countdown">
      <div className="due-head">
        <h2>Exam countdown</h2>
        {user ? (
          <button
            className="btn"
            onClick={() => setIsAdding(true)}
            disabled={due.loading || due.pending}
          >
            <Plus size={18} />
            Add a due date
          </button>
        ) : (
          <a className="btn" href="#/signin">
            Sign in to add a due date
          </a>
        )}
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
      ) : due.upcoming.length ? (
        <ul>
          {due.upcoming.map(item => (
            <DueCard
              key={item.id}
              item={item}
              onRemove={() => void due.remove(item.id)}
              disabled={due.pending}
            />
          ))}
        </ul>
      ) : (
        <p>Nothing due yet. Add your next exam, quiz or assignment.</p>
      )}

      {isAdding && user && <AddDueDialog key={user.id} onClose={() => setIsAdding(false)} />}
    </section>
  );
}
