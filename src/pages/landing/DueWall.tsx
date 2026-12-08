import { Plus } from 'lucide-react';
import { useState, type Ref } from 'react';
import { usePlanner } from '../../state/PlannerContext';
import { AddDueDialog } from './AddDueDialog';
import { DueCard } from './DueCard';

/** Exams, quizzes and assignments as countdown cards, soonest first. */
export function DueWall({ ref }: { ref: Ref<HTMLElement> }) {
  const { due } = usePlanner();
  const [isAdding, setIsAdding] = useState(false);

  return (
    <section className="due" ref={ref} aria-label="Exam countdown">
      <div className="due-head">
        <h2>Exam countdown</h2>
        <button className="btn" onClick={() => setIsAdding(true)}>
          <Plus size={18} />
          Add a due date
        </button>
      </div>

      {due.upcoming.length ? (
        <ul>
          {due.upcoming.map(item => (
            <DueCard key={item.id} item={item} onRemove={() => due.remove(item.id)} />
          ))}
        </ul>
      ) : (
        <p>Nothing due yet. Add your next exam, quiz or assignment.</p>
      )}

      {isAdding && <AddDueDialog onClose={() => setIsAdding(false)} />}
    </section>
  );
}
