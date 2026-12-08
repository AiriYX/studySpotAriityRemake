import { MAX_PEOPLE } from '../lib/config';
import { usePlanner } from '../state/PlannerContext';
import { Buddy } from './buddies/Buddy';
import { Dialog } from './Dialog';

/** Shown after opening a friend's invite link. */
export function InvitationDialog() {
  const {
    invitation,
    joinInvitation,
    closeInvitation,
    groupInvite,
    joinSharedInvitation,
    isShared,
    you,
  } = usePlanner();
  const [joining, setJoining] = useState(false);
  if (groupInvite)
    return (
      <Dialog title="Join a study group" onClose={closeInvitation}>
        <p>Join as {you.name}. Your availability and votes will be shared with this group.</p>
        {isShared ? (
          <button
            className="btn"
            disabled={joining}
            onClick={async () => {
              setJoining(true);
              try {
                await joinSharedInvitation();
              } finally {
                setJoining(false);
              }
            }}
          >
            {joining ? 'Joining…' : 'Join group'}
          </button>
        ) : (
          <a className="btn" href="#/signin">
            Sign in to join
          </a>
        )}
      </Dialog>
    );
  if (!invitation) return null;
  if (isShared)
    return (
      <Dialog title="Demo invitation" onClose={closeInvitation}>
        <p>This older link contains a demo copy. Ask your friend for a live group invitation.</p>
      </Dialog>
    );
  const { people } = invitation;
  return (
    <Dialog title="You’re invited" onClose={closeInvitation}>
      <p>Which one are you? Joining replaces the plan saved in this browser.</p>
      <div className="joiners">
        {people.map((person, i) => (
          <button key={person.id} onClick={() => joinInvitation(person)}>
            <Buddy number={isAvatar(person.avatar) ? person.avatar : i} />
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
import { useState } from 'react';
import { isAvatar } from '../lib/avatars';
