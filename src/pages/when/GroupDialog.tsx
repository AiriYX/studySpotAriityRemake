import { Trash2 } from 'lucide-react';
import { useRef, type FormEvent } from 'react';
import { Buddy } from '../../components/buddies/Buddy';
import { Dialog } from '../../components/Dialog';
import { MAX_PEOPLE } from '../../lib/config';
import { makeInviteLink } from '../../lib/planStorage';
import { usePlanner } from '../../state/PlannerContext';

/** Rename, add or remove people, and copy the invite link. */
export function GroupDialog({ onClose }: { onClose: () => void }) {
  const { plan, you, saveGroup, removePerson, startOver, copyText } = usePlanner();
  const newPersonInput = useRef<HTMLInputElement>(null);
  const { people } = plan;

  /** Saving a new person keeps the window open, so you can add another. */
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (field: string) => String(form.get(field) ?? '').trim();
    const newName = read('new');
    saveGroup(person => read(person.id), newName);
    if (!newName) onClose();
    else if (newPersonInput.current) newPersonInput.current.value = '';
  }

  return (
    <Dialog title="Your group" onClose={onClose}>
      <form onSubmit={save}>
        {people.map((person, i) => (
          <div className="person" key={person.id}>
            <Buddy number={i} />
            <input
              id={`p-${person.id}`}
              name={person.id}
              aria-label={`Name of ${person.name}`}
              defaultValue={person.name}
              maxLength={20}
            />
            <button
              type="button"
              className="icon"
              aria-label={`Remove ${person.name}`}
              disabled={person.id === you.id}
              onClick={() => removePerson(person)}
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
        {people.length < MAX_PEOPLE && (
          <div className="person">
            <Buddy number={people.length} />
            <input
              ref={newPersonInput}
              id="new-person"
              name="new"
              aria-label="Add someone"
              placeholder="Add someone"
              maxLength={20}
            />
          </div>
        )}
        <div className="row">
          <button className="btn">Save</button>
          <button
            type="button"
            className="btn pale"
            onClick={() =>
              copyText(makeInviteLink(plan), 'Invite link copied. It opens a copy of this plan.')
            }
          >
            Copy invite link
          </button>
        </div>
        {people.length > 1 && (
          <button
            type="button"
            className="text"
            onClick={() => {
              startOver();
              onClose();
            }}
          >
            Start over with just me
          </button>
        )}
      </form>
    </Dialog>
  );
}
