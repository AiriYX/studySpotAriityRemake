import type { FormEvent } from 'react';
import { Brand } from '../../components/Brand';
import { BuddyTable } from '../../components/buddies/BuddyTable';
import { Cloud } from '../../components/scenery/Cloud';
import { usePlanner } from '../../state/PlannerContext';

/** PLACEHOLDER: nothing is checked or sent anywhere. Swap `signIn` for a real auth provider. */
export function SignInPage() {
  const { signIn, say } = usePlanner();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('name')).trim();
    signIn(name || 'You');
  }

  return (
    <div className="signin">
      <div className="scene">
        <Brand />
        <Cloud position={1} />
        <Cloud position={2} />
        <BuddyTable
          buddies={[2, 0, 1]}
          lines={['Hi there!', 'We saved you a seat', 'Coffee’s still hot']}
        />
      </div>

      <form autoComplete="off" onSubmit={submit}>
        <h1>Save your seat</h1>
        <button
          type="button"
          className="btn pale wide"
          onClick={() => say('Google sign-in isn’t connected yet.')}
        >
          Continue with Google
        </button>
        <div className="or">or</div>

        <label htmlFor="su-name">First name</label>
        <input id="su-name" name="name" required maxLength={20} autoComplete="off" />
        <label htmlFor="su-email">School email</label>
        <input id="su-email" type="email" placeholder="you@school.edu" autoComplete="off" />
        <label htmlFor="su-pass">Password</label>
        <input id="su-pass" type="password" disabled placeholder="Not needed in the demo" />

        <button className="btn wide">Continue</button>
        <button type="button" className="text" onClick={() => signIn('')}>
          Look around as a guest
        </button>
        <p className="fine">
          Demo sign-in. No account is created, and only your first name is kept, in this browser.
        </p>
      </form>
    </div>
  );
}
