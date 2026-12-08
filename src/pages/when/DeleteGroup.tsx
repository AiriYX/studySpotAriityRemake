import { useState } from 'react';
import { usePlanner } from '../../state/PlannerContext';

/** Asks once more before deleting, since it can't be undone. */
export function DeleteGroup({ onDone }: { onDone: () => void }) {
  const { plan, isShared, deleteGroup } = usePlanner();
  const [isAsking, setIsAsking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function confirmDelete() {
    setIsDeleting(true);
    try {
      if (await deleteGroup()) onDone();
    } finally {
      setIsDeleting(false);
    }
  }

  if (!isAsking) {
    return (
      <button type="button" className="text" onClick={() => setIsAsking(true)}>
        Delete group
      </button>
    );
  }

  return (
    <div className="delete-group" role="group" aria-label="Delete group">
      <b>Delete “{plan.group}”?</b>
      <p>
        Its hours, places and votes will be gone
        {isShared ? ' for everyone, with its past sessions' : ''}. This can’t be undone.
      </p>
      <div>
        <button type="button" className="btn" disabled={isDeleting} onClick={confirmDelete}>
          {isDeleting ? 'Deleting…' : 'Delete'}
        </button>
        <button
          type="button"
          className="btn pale"
          autoFocus
          disabled={isDeleting}
          onClick={() => setIsAsking(false)}
        >
          Keep it
        </button>
      </div>
    </div>
  );
}
