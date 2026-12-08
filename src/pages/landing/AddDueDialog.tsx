import type { FormEvent } from 'react';
import { Dialog } from '../../components/Dialog';
import { dayKeyFromToday } from '../../lib/dates';
import { DUE_KINDS, type DueKind } from '../../lib/due';
import { usePlanner } from '../../state/PlannerContext';

export function AddDueDialog({ onClose }: { onClose: () => void }) {
  const { due, say } = usePlanner();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (due.pending) return;
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title')).trim();
    if (!title) {
      say('Give it a name first.');
      return;
    }
    if (await due.add({ title, kind: form.get('kind') as DueKind, day: String(form.get('day')) }))
      onClose();
  }

  return (
    <Dialog title="Add a due date" onClose={onClose}>
      <form className="due-form" onSubmit={submit} aria-busy={due.pending}>
        <label htmlFor="due-title">Name</label>
        <input
          id="due-title"
          name="title"
          required
          maxLength={60}
          placeholder="CSC 220 final"
          disabled={due.pending}
        />
        <label htmlFor="due-kind">Type</label>
        <select id="due-kind" name="kind" disabled={due.pending}>
          {DUE_KINDS.map(kind => (
            <option key={kind}>{kind}</option>
          ))}
        </select>
        <label htmlFor="due-day">Due date</label>
        <input
          id="due-day"
          name="day"
          type="date"
          required
          min={dayKeyFromToday(0)}
          disabled={due.pending}
        />
        {due.error && <p role="alert">{due.error}</p>}
        <button className="btn wide" disabled={due.pending}>
          {due.pending ? 'Saving…' : 'Add it'}
        </button>
      </form>
    </Dialog>
  );
}
