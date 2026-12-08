import type { FormEvent } from 'react';
import { MIN_PASSWORD } from '../../lib/account';
import { usePlanner } from '../../state/PlannerContext';
import { useSaveForm } from './useSaveForm';

export function PasswordSettings() {
  const { isShared } = usePlanner();
  return (
    <section className="profile-section" aria-labelledby="password-title">
      <h2 id="password-title">Change password</h2>
      {isShared ? (
        <PasswordForm />
      ) : (
        <p>Guest profiles don’t have a password. Sign in to manage your account password.</p>
      )}
    </section>
  );
}

function PasswordForm() {
  const { changePassword } = usePlanner();
  const { isSaving, isSaved, error, save, clearStatus } = useSaveForm();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const next = String(fields.get('next'));
    void save(async () => {
      if (next !== fields.get('confirmation')) throw new Error('Your new passwords don’t match.');
      await changePassword(String(fields.get('current')), next);
      form.reset();
    });
  }

  return (
    <form className="password-fields" onSubmit={submit} onChange={clearStatus} aria-busy={isSaving}>
      <label htmlFor="current-password">Current password</label>
      <input
        id="current-password"
        name="current"
        type="password"
        autoComplete="current-password"
        required
        disabled={isSaving}
      />

      <label htmlFor="new-password">New password</label>
      <input
        id="new-password"
        name="next"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        aria-describedby="password-help"
        required
        disabled={isSaving}
      />
      <p className="fine" id="password-help">
        Use at least eight characters and a different password.
      </p>

      <label htmlFor="confirm-password">Confirm new password</label>
      <input
        id="confirm-password"
        name="confirmation"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        required
        disabled={isSaving}
      />

      {error && <p role="alert">{error}</p>}
      {isSaved && <p role="status">Your password has been changed.</p>}
      <button className="btn" disabled={isSaving}>
        {isSaving ? 'Updating…' : 'Update password'}
      </button>
    </form>
  );
}
