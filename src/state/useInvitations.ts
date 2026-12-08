import { useEffect, useState } from 'react';
import {
  clearGroupInvite,
  isInviteLink,
  planFromInviteLink,
  readGroupInvite,
  readPastedInvite,
  rememberGroupInvite,
} from '../lib/planStorage';

/**
 * The invite someone opened, from a link or pasted in.
 * `invitation` is a guest's copied plan. `groupInvite` is the code for a live group.
 */
export function useInvitations() {
  const [invitation, setInvitation] = useState(planFromInviteLink);
  const [groupInvite, setGroupInvite] = useState(readGroupInvite);

  useEffect(() => {
    const checkForInvite = () => {
      const plan = planFromInviteLink();
      if (plan) setInvitation(plan);
      setGroupInvite(readGroupInvite());
    };
    addEventListener('hashchange', checkForInvite);
    return () => removeEventListener('hashchange', checkForInvite);
  }, []);

  /** Opens the same window as clicking a friend's link. False if the text isn't an invite. */
  function openInvitation(text: string) {
    const invite = readPastedInvite(text);
    if (!invite) return false;
    if ('code' in invite) {
      rememberGroupInvite(invite.code);
      setGroupInvite(invite.code);
    } else setInvitation(invite.plan);
    return true;
  }

  function closeInvitation() {
    if (isInviteLink()) history.replaceState(null, '', '#/when');
    setInvitation(null);
    setGroupInvite(null);
    clearGroupInvite();
  }

  return { invitation, groupInvite, openInvitation, closeInvitation };
}
