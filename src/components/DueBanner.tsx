import { Bell, X } from 'lucide-react';
import { useState } from 'react';
import { isDueSoon, timeLeftText } from '../lib/due';
import { usePlanner } from '../state/PlannerContext';

/** A reminder at the top of every page when something is due within a few days. */
export function DueBanner() {
  const { due } = usePlanner();
  const [dismissed, setDismissed] = useState('');

  const soon = due.upcoming.filter(isDueSoon);
  // Closing it hides this set of reminders. Adding something new brings it back.
  const key = soon.map(item => item.id).join();
  if (!soon.length || key === dismissed) return null;

  const [next, ...others] = soon;
  return (
    <div className="due-banner" role="status">
      <Bell size={18} />
      <p>
        <b>{next.title}</b>: {timeLeftText(next.day).toLowerCase()}
        {others.length > 0 && `, plus ${others.length} more soon`}
      </p>
      <button className="icon" aria-label="Close reminder" onClick={() => setDismissed(key)}>
        <X size={18} />
      </button>
    </div>
  );
}
