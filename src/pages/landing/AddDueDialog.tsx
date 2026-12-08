import type { FormEvent } from 'react';
import { Dialog } from '../../components/Dialog';
import { dayKeyFromToday } from '../../lib/dates';
import { DUE_KINDS, type DueKind } from '../../lib/due';
import { usePlanner } from '../../state/PlannerContext';

export function AddDueDialog({ onClose }: { onClose: () => void }) {
  const { due, say } = usePlanner();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title')).trim();
    if (!title) {
      say('Give it a name first.');
      return;
    }
    due.add({ title, kind: form.get('kind') as DueKind, day: String(form.get('day')) });
    onClose();
  }

  return (
    <Dialog title="Add a due date" onClose={onClose}>
      <form className="due-form" onSubmit={submit}>
        <label htmlFor="due-title">Name</label>
        <input id="due-title" name="title" required maxLength={60} placeholder="CSC 220 final" />
        <label htmlFor="due-kind">Type</label>
        <select id="due-kind" name="kind">
          {DUE_KINDS.map(kind => (
            <option key={kind}>{kind}</option>
          ))}
        </select>
        <label htmlFor="due-day">Due date</label>
        <input id="due-day" name="day" type="date" required min={dayKeyFromToday(0)} />
        <button className="btn wide">Add it</button>
      </form>
    </Dialog>
  );
}
