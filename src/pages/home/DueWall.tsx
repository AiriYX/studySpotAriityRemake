import { Plus } from 'lucide-react';
import { useState, type Ref } from 'react';
import { usePlanner } from '../../state/PlannerContext';
import { AddDueDialog } from './AddDueDialog';
import { DueCard } from './DueCard';

/** Your exams, quizzes, assignments and projects as sticky notes, soonest first. */
export function DueWall({ ref }: { ref: Ref<HTMLElement> }) {
  const { due, user } = usePlanner();
  const [isAdding, setIsAdding] = useState(false);

  return (
    <section className="due" ref={ref} aria-labelledby="due-title">
      <h2 id="due-title">Due dates</h2>

      {due.error && (
        <div className="due-error">
          <p role="alert">{due.error}</p>
          <button className="text" onClick={due.retry} disabled={due.pending}>
            Try again
          </button>
        </div>
      )}
      {due.loading ? (
        <p role="status">Loading your due dates…</p>
      ) : (
        <>
          {due.upcoming.length > 0 && (
            <ul tabIndex={0} aria-label="Your due dates">
              {due.upcoming.map(item => (
                <DueCard
                  key={item.id}
                  item={item}
                  onRemove={() => void due.remove(item.id)}
                  disabled={due.pending}
                />
              ))}
            </ul>
          )}
          {/* Outside the list, so it stays in view while the notes scroll. */}
          <div className={`due-add ${due.upcoming.length ? '' : 'empty'}`}>
            <button onClick={() => setIsAdding(true)} disabled={due.pending}>
              <Plus size={22} />
              <b>Add a due date</b>
              {!due.upcoming.length && <span>Exam, quiz, assignment or project</span>}
            </button>
          </div>
        </>
      )}

      {isAdding && user && <AddDueDialog key={user.id} onClose={() => setIsAdding(false)} />}
    </section>
  );
}
