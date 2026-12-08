import { Copy } from 'lucide-react';
import { useState } from 'react';
import { usePlanner } from '../../state/PlannerContext';

/** The link stays visible, so it can be copied by hand if the browser blocks the button. */
export function InviteLink() {
  const { isShared, isGroupOwner, inviteLink, copyInvitation, resetInvitation, say } = usePlanner();
  const [isResetting, setIsResetting] = useState(false);

  async function reset() {
    setIsResetting(true);
    try {
      if (await resetInvitation()) say('New link ready. The old one no longer works.');
    } finally {
      setIsResetting(false);
    }
  }

  return (
    <section className="invite-part">
      <label htmlFor="invite-link">Invite friends</label>
      <div className="with-button">
        <input
          id="invite-link"
          readOnly
          value={inviteLink}
          onFocus={event => event.target.select()}
        />
        <button type="button" className="btn pale" onClick={copyInvitation}>
          <Copy size={16} /> Copy
        </button>
      </div>
      {isShared ? (
        <p className="fine">
          Anyone with this link can join, so share it privately.{' '}
          {isGroupOwner && (
            <button type="button" className="inline-link" disabled={isResetting} onClick={reset}>
              Get a new link
            </button>
          )}
        </p>
      ) : (
        <p className="fine">
          Friends get their own copy of this plan. To share one live plan,{' '}
          <a href="#/signin">sign in</a>.
        </p>
      )}
    </section>
  );
}
