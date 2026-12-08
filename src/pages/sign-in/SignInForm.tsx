import { useState, type FormEvent } from 'react';
import { MAX_NAME, MIN_PASSWORD } from '../../lib/account';
import { errorText } from '../../lib/supabase';
import { usePlanner } from '../../state/PlannerContext';

/** `demo` only asks for a name. It's used when no database is set up. */
type Mode = 'demo' | 'signIn' | 'create';

const TEXT: Record<Mode, { title: string; button: string }> = {
  demo: { title: 'Save your seat', button: 'Continue demo' },
  signIn: { title: 'Welcome back', button: 'Sign in' },
  create: { title: 'Save your seat', button: 'Create account' },
};

export function SignInForm() {
  const { signIn, authenticate, backendConfigured, groupInvite } = usePlanner();
  const [mode, setMode] = useState<Mode>(backendConfigured ? 'signIn' : 'demo');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const text = TEXT[mode];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') ?? '').trim();
    if (mode === 'demo') {
      signIn(name || 'You');
      return;
    }

    setPending(true);
    setError('');
    setMessage('');
    try {
      const isSignedIn = await authenticate({
        name,
        email: String(form.get('email')).trim(),
        password: String(form.get('password')),
        isNew: mode === 'create',
      });
      if (!isSignedIn) {
        setMessage('Check your email to confirm your account, then sign in here.');
        setMode('signIn');
      }
    } catch (error) {
      setError(errorText(error));
    } finally {
      setPending(false);
    }
  }

  function switchMode() {
    setMode(mode === 'create' ? 'signIn' : 'create');
    setError('');
    setMessage('');
  }

  return (
    <form onSubmit={submit} aria-busy={pending}>
      <h1>{text.title}</h1>
      {groupInvite && (
        <p>
          {mode === 'demo'
            ? 'This is a live group invitation. Configure Supabase first to join it.'
            : 'Sign in or create an account to join your friend’s live group.'}
        </p>
      )}

      {mode !== 'signIn' && <NameField />}
      {mode !== 'demo' && <EmailAndPassword isNew={mode === 'create'} />}

      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <button className="btn wide" disabled={pending}>
        {pending ? 'Please wait…' : text.button}
      </button>

      {mode !== 'demo' && (
        <button type="button" className="text" disabled={pending} onClick={switchMode}>
          {mode === 'create' ? 'Already have an account? Sign in' : 'New here? Create an account'}
        </button>
      )}
      {!groupInvite && (
        <button type="button" className="text" disabled={pending} onClick={() => signIn('')}>
          Look around as a guest
        </button>
      )}
      <p className="fine">
        {mode === 'demo'
          ? 'Demo mode: add your Supabase settings to enable real accounts and shared groups.'
          : 'Accounts and shared groups are saved in Supabase. Guest demo changes stay in this browser.'}
      </p>
    </form>
  );
}

const NameField = () => (
  <>
    <label htmlFor="su-name">First name</label>
    <input id="su-name" name="name" required maxLength={MAX_NAME} autoComplete="given-name" />
  </>
);

const EmailAndPassword = ({ isNew }: { isNew: boolean }) => (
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
      minLength={MIN_PASSWORD}
      autoComplete={isNew ? 'new-password' : 'current-password'}
    />
  </>
);
