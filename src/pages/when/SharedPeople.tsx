import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Buddy } from '../../components/buddies/Buddy';
import { usePlanner } from '../../state/PlannerContext';
import { profileLink } from '../../state/useRoute';
import { DeleteGroup } from './DeleteGroup';
import { PEOPLE_FORM } from './peopleForm';

/** Signed-in groups live on the server: you edit yourself, and the owner runs the group. */
export function SharedPeople({ onDone }: { onDone: () => void }) {
  const { plan, you, isGroupOwner, groups, groupId, buddyNumber } = usePlanner();
  const { switchGroup, saveGroup, removePerson, createGroup, renameGroup } = usePlanner();
  const [isSaving, setIsSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') ?? '').trim();
    const groupName = String(form.get('group-name') ?? '').trim();
    setIsSaving(true);
    try {
      if (name !== you.name && !(await saveGroup(() => name, ''))) return;
      if (isGroupOwner && groupName !== plan.group && !(await renameGroup(groupName))) return;
      onDone();
    } finally {
      setIsSaving(false);
    }
  }

  async function createAnother() {
    setIsSaving(true);
    try {
      await createGroup();
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form id={PEOPLE_FORM} onSubmit={save} aria-busy={isSaving}>
      {groups.length > 1 && (
        <label className="field-label">
          Switch group
          <select
            id="shared-group"
            value={groupId}
            onChange={event => {
              switchGroup(event.target.value);
              onDone();
            }}
          >
            {groups.map(group => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {isGroupOwner && (
        <label className="field-label">
          Group name
          <input
            name="group-name"
            defaultValue={plan.group}
            required
            maxLength={40}
            disabled={isSaving}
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
            disabled={person.id !== you.id || isSaving}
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
      {plan.people.length === 1 && (
        <p className="fine">Just you so far. Send the link below and friends show up here.</p>
      )}
      <button type="button" className="text" disabled={isSaving} onClick={createAnother}>
        Create another group
      </button>
      {isGroupOwner && <DeleteGroup key={groupId} onDone={onDone} />}
    </form>
  );
}
