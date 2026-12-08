import { useState, type FormEvent } from 'react';
import { usePlanner } from '../../state/PlannerContext';

/** Paste an invite from a friend. The next window asks before anything changes. */
export function JoinWithInvite({ onOpened }: { onOpened: () => void }) {
  const { openInvitation } = usePlanner();
  const [isWrong, setIsWrong] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get('invite')).trim();
    if (openInvitation(text)) onOpened();
    else setIsWrong(true);
  }

  return (
    <form className="invite-part" onSubmit={submit}>
      <label htmlFor="join-invite">Got an invite?</label>
      <div className="with-button">
        <input
          id="join-invite"
          name="invite"
          required
          autoComplete="off"
          placeholder="Paste the link or code"
          aria-invalid={isWrong}
          aria-describedby="join-problem"
          onChange={() => setIsWrong(false)}
        />
        <button className="btn pale">Join</button>
      </div>
      <p id="join-problem" className="fine" role="alert">
        {isWrong && 'That doesn’t look like an invite. Copy the whole link and try again.'}
      </p>
    </form>
  );
}
