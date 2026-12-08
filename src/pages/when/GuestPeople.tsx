import { Trash2 } from 'lucide-react';
import { useRef, type FormEvent } from 'react';
import { Buddy } from '../../components/buddies/Buddy';
import { MAX_PEOPLE } from '../../lib/config';
import { usePlanner } from '../../state/PlannerContext';
import { profileLink } from '../../state/useRoute';
import { PEOPLE_FORM } from './peopleForm';

/** Guests keep the whole group in this browser, so they can name and add anyone. */
export function GuestPeople({ onDone }: { onDone: () => void }) {
  const { plan, you, saveGroup, removePerson, startOver, buddyNumber } = usePlanner();
  const newPersonInput = useRef<HTMLInputElement>(null);
  const { people } = plan;

  /** "Add" and the Enter key keep the window open, so you can add another person. */
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const isDone = button?.value === 'done';
    const form = new FormData(event.currentTarget);
    const read = (field: string) => String(form.get(field) ?? '').trim();
    const newName = read('new');
    await saveGroup(person => read(person.id), newName);
    if (newPersonInput.current) {
      newPersonInput.current.value = '';
      newPersonInput.current.focus();
    }
    if (isDone) onDone();
  }

  return (
    <form id={PEOPLE_FORM} onSubmit={save}>
      {people.map(person => (
        <div className="person" key={person.id}>
          <a href={profileLink(person.id)} aria-label={`View ${person.name}'s profile`}>
            <Buddy number={buddyNumber(person)} />
          </a>
          <input
            id={`p-${person.id}`}
            name={person.id}
            aria-label={`Name of ${person.name}`}
            defaultValue={person.name}
            maxLength={20}
          />
          {person.id !== you.id && (
            <button
              type="button"
              className="icon"
              aria-label={`Remove ${person.name}`}
              onClick={() => removePerson(person)}
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
      ))}
      {people.length < MAX_PEOPLE && (
        <div className="person">
          <Buddy number={people.length} />
          <input
            ref={newPersonInput}
            id="new-person"
            name="new"
            aria-label="Friend’s name"
            placeholder="Friend’s name"
            maxLength={20}
          />
          <button className="btn pale">Add</button>
        </div>
      )}
      <p className="fine">
        Fill in a friend’s hours yourself by picking their name on the calendar.
      </p>
      {people.length > 1 && (
        <button
          type="button"
          className="text"
          onClick={() => {
            startOver();
            onDone();
          }}
        >
          Start over with just me
        </button>
      )}
    </form>
  );
}
