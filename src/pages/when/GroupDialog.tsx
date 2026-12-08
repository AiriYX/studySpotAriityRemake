import { Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Buddy } from '../../components/buddies/Buddy';
import { Dialog } from '../../components/Dialog';
import { MAX_PEOPLE } from '../../lib/config';
import { usePlanner } from '../../state/PlannerContext';
import { profileLink } from '../../state/useRoute';

/** Rename, add or remove people, and copy the invite link. */
export function GroupDialog({ onClose }: { onClose: () => void }) {
  const { isShared } = usePlanner();
  return isShared ? <SharedGroupDialog onClose={onClose} /> : <DemoGroupDialog onClose={onClose} />;
}

function SharedGroupDialog({ onClose }: { onClose: () => void }) {
  const {
    plan,
    you,
    isGroupOwner,
    groups,
    groupId,
    switchGroup,
    saveGroup,
    removePerson,
    startOver,
    copyInvitation,
    resetInvitation,
    renameGroup,
    say,
    buddyNumber,
  } = usePlanner();
  const [pending, setPending] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') ?? '').trim();
    const groupName = String(form.get('group-name') ?? '').trim();
    setPending(true);
    try {
      if (!(await saveGroup(() => name, ''))) return;
      if (isGroupOwner && groupName !== plan.group && !(await renameGroup(groupName))) return;
      onClose();
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog title="Your shared group" onClose={onClose}>
      <label htmlFor="shared-group">Current group</label>
      <select
        id="shared-group"
        value={groupId}
        onChange={event => {
          switchGroup(event.target.value);
          onClose();
        }}
      >
        {groups.map(group => (
          <option key={group.id} value={group.id}>
            {group.name}
          </option>
        ))}
      </select>
      <p>Everyone edits their own hours and votes. Select an orange to view their profile.</p>
      <form onSubmit={save} aria-busy={pending}>
        {isGroupOwner && (
          <label>
            Group name
            <input
              name="group-name"
              defaultValue={plan.group}
              required
              maxLength={40}
              disabled={pending}
            />
          </label>
        )}
        {plan.people.map(person => (
          <div className="person" key={person.id}>
            <a href={profileLink(person.id)} aria-label={`View ${person.name}'s profile`}>
              <Buddy number={buddyNumber(person)} />
            </a>
            <input
              name={person.id === you.id ? 'name' : undefined}
              aria-label={`Name of ${person.name}`}
              defaultValue={person.name}
              disabled={person.id !== you.id || pending}
              required
              maxLength={20}
            />
            {isGroupOwner && person.id !== you.id && (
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
        <div className="row">
          <button className="btn" disabled={pending}>
            Save
          </button>
          <button type="button" className="btn pale" onClick={copyInvitation}>
            Copy invite link
          </button>
        </div>
        {isGroupOwner && (
          <button
            type="button"
            className="text"
            disabled={pending}
            onClick={async () => {
              setPending(true);
              try {
                if (await resetInvitation())
                  say('Old invitation disabled. Copy a new invite link.');
              } finally {
                setPending(false);
              }
            }}
          >
            Disable old invite link
          </button>
        )}
        <button
          type="button"
          className="text"
          disabled={pending}
          onClick={async () => {
            setPending(true);
            try {
              await startOver();
            } finally {
              setPending(false);
            }
          }}
        >
          Create another group
        </button>
      </form>
    </Dialog>
  );
}

function DemoGroupDialog({ onClose }: { onClose: () => void }) {
  const { plan, you, saveGroup, removePerson, startOver, copyInvitation, buddyNumber } =
    usePlanner();
  const newPersonInput = useRef<HTMLInputElement>(null);
  const { people } = plan;

  /** Saving a new person keeps the window open, so you can add another. */
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (field: string) => String(form.get(field) ?? '').trim();
    const newName = read('new');
    await saveGroup(person => read(person.id), newName);
    if (!newName) onClose();
    else if (newPersonInput.current) newPersonInput.current.value = '';
  }

  return (
    <Dialog title="Your group" onClose={onClose}>
      <form onSubmit={save}>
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
          <button type="button" className="btn pale" onClick={copyInvitation}>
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
