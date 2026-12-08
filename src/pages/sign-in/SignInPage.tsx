import type { FormEvent } from 'react';
import { Brand } from '../../components/Brand';
import { BuddyTable } from '../../components/buddies/BuddyTable';
import { Cloud } from '../../components/scenery/Cloud';
import { useState } from 'react';
import { errorText } from '../../lib/supabase';
import { usePlanner } from '../../state/PlannerContext';

export function SignInPage() {
  const { signIn, authenticate, backendConfigured, groupInvite } = usePlanner();
  const [creating, setCreating] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') ?? '').trim();
    if (!backendConfigured) {
      signIn(name || 'You');
      return;
    }
    setPending(true);
    setError('');
    setMessage('');
    try {
      const signedIn = await authenticate(
        name,
        String(form.get('email')).trim(),
        String(form.get('password')),
        creating,
      );
      if (!signedIn) {
        setMessage('Check your email to confirm your account, then sign in here.');
        setCreating(false);
      }
    } catch (error) {
      setError(errorText(error));
    } finally {
      setPending(false);
    }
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

      <form onSubmit={submit} aria-busy={pending}>
        <h1>{creating || !backendConfigured ? 'Save your seat' : 'Welcome back'}</h1>
        {groupInvite && (
          <p>
            {backendConfigured
              ? 'Sign in or create an account to join your friend’s live group.'
              : 'This is a live group invitation. Configure Supabase first to join it.'}
          </p>
        )}
        {(creating || !backendConfigured) && (
          <>
            <label htmlFor="su-name">First name</label>
            <input id="su-name" name="name" required maxLength={20} autoComplete="given-name" />
          </>
        )}
        {backendConfigured && (
          <>
            <label htmlFor="su-email">Email</label>
            <input
              id="su-email"
              name="email"
              type="email"
              required
              placeholder="you@school.edu"
              autoComplete="email"
            />
            <label htmlFor="su-pass">Password</label>
            <input
              id="su-pass"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={creating ? 'new-password' : 'current-password'}
            />
          </>
        )}
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        <button className="btn wide" disabled={pending}>
          {pending
            ? 'Please wait…'
            : !backendConfigured
              ? 'Continue demo'
              : creating
                ? 'Create account'
                : 'Sign in'}
        </button>
        {backendConfigured && (
          <button
            type="button"
            className="text"
            disabled={pending}
            onClick={() => {
              setCreating(!creating);
              setError('');
              setMessage('');
            }}
          >
            {creating ? 'Already have an account? Sign in' : 'New here? Create an account'}
          </button>
        )}
        {!groupInvite && (
          <button type="button" className="text" disabled={pending} onClick={() => signIn('')}>
            Look around as a guest
          </button>
        )}
        <p className="fine">
          {backendConfigured
            ? 'Accounts and shared groups are saved in Supabase. Guest demo changes stay in this browser.'
            : 'Demo mode: add your Supabase settings to enable real accounts and shared groups.'}
        </p>
      </form>
    </div>
  );
}
