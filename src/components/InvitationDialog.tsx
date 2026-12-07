import { MAX_PEOPLE } from '../lib/config';
import { usePlanner } from '../state/PlannerContext';
import { Buddy } from './buddies/Buddy';
import { Dialog } from './Dialog';

/** Shown after opening a friend's invite link. */
export function InvitationDialog() {
  const { invitation, joinInvitation, closeInvitation } = usePlanner();
  if (!invitation) return null;
  const { people } = invitation;
  return (
    <Dialog title="You’re invited" onClose={closeInvitation}>
      <p>Which one are you? Joining replaces the plan saved in this browser.</p>
      <div className="joiners">
        {people.map((person, i) => (
          <button key={person.id} onClick={() => joinInvitation(person)}>
            <Buddy number={i} />
            {person.name}
          </button>
        ))}
        {people.length < MAX_PEOPLE && (
          <button onClick={() => joinInvitation(null)}>
            <Buddy number={people.length} />
            Someone new
          </button>
        )}
      </div>
    </Dialog>
  );
}
