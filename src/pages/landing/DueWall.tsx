import { Plus, X } from 'lucide-react';
import { useState, type Ref } from 'react';
import { dateText, daysUntil } from '../../lib/dates';
import { isDueSoon, type DueItem } from '../../lib/due';
import { usePlanner } from '../../state/PlannerContext';
import { AddDueDialog } from './AddDueDialog';
import { DueFruit, type DueMood } from './DueFruit';

/** Exams, quizzes, homework and assignments as countdown cards, soonest first. */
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
        <p>Nothing due yet. Add your next exam, quiz, homework or assignment.</p>
      )}

      {isAdding && <AddDueDialog onClose={() => setIsAdding(false)} />}
    </section>
  );
}

function DueCard({ item, onRemove }: { item: DueItem; onRemove: () => void }) {
  const days = daysUntil(item.day);
  const mood: DueMood = days === 0 ? 'today' : isDueSoon(item) ? 'soon' : 'later';

  return (
    <li className={mood}>
      <DueFruit mood={mood} />
      <b className="due-left">{days === 0 ? 'Today!' : days === 1 ? '1 day' : `${days} days`}</b>
      <span className="due-name">{item.title}</span>
      <span className="due-when">
        <span>{item.kind}</span>
        <span>{dateText(item.day)}</span>
      </span>
      <button className="due-remove" aria-label={`Remove ${item.title}`} onClick={onRemove}>
        <X size={36} />
      </button>
    </li>
  );
}
