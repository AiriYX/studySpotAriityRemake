import { ArrowLeft, Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Brand } from '../../components/Brand';
import { Footer } from '../../components/Footer';
import { ProfileMenu } from '../../components/ProfileMenu';
import { Buddy } from '../../components/buddies/Buddy';
import { AVATARS, isAvatar } from '../../lib/avatars';
import { errorText } from '../../lib/supabase';
import { usePlanner } from '../../state/PlannerContext';
import type { Person } from '../../lib/types';
import { profileLink } from '../../state/useRoute';

export function ProfilePage({ userId }: { userId?: string }) {
  const { plan, you } = usePlanner();
  if (userId === undefined || userId === you.id) return <EditProfilePage />;
  const person = plan.people.find(person => person.id === userId);
  return <MemberProfile person={person} />;
}

function MemberProfile({ person }: { person?: Person }) {
  const { you, buddyNumber } = usePlanner();
  return (
    <div className="app profile-page">
      <header className="profile-header">
        <Brand />
        <ProfileMenu />
      </header>
      <main className="profile-main">
        <a className="profile-back" href="#/when">
          <ArrowLeft size={18} /> Back to planning
        </a>
        <div className="title">
          <h1>{person ? 'Meet your study buddy.' : 'Profile unavailable'}</h1>
        </div>
        {person ? (
          <section className="profile-card" aria-label={`${person.name}'s profile`}>
            <div className="profile-preview">
              <Buddy number={buddyNumber(person)} happy />
              <h2>{person.name}</h2>
              <p className="profile-bio">{person.bio || 'No bio yet.'}</p>
            </div>
            <div className="profile-fields">
              <h2>Better studying, together.</h2>
              <p>You’re in the same study group. Only {person.name} can edit their profile.</p>
              <a className="btn" href={profileLink(you.id)}>
                Edit my profile
              </a>
            </div>
          </section>
        ) : (
          <p role="status">
            This person isn’t in your current group. Switch groups or check the link.
          </p>
        )}
      </main>
      <Footer />
    </div>
  );
}

function EditProfilePage() {
  const { you, buddyNumber, isShared, saveProfile } = usePlanner();
  const [name, setName] = useState(you.name);
  const [bio, setBio] = useState(you.bio ?? '');
  const initialAvatar = buddyNumber(you);
  const [avatar, setAvatar] = useState(isAvatar(initialAvatar) ? initialAvatar : 0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError('');
    setSaved(false);
    try {
      await saveProfile(name, avatar, bio);
      setName(name.trim());
      setBio(bio.trim());
      setSaved(true);
    } catch (error) {
      setError(errorText(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="app profile-page">
      <header className="profile-header">
        <Brand />
        <ProfileMenu />
      </header>
      <main className="profile-main">
        <a className="profile-back" href="#/when">
          <ArrowLeft size={18} /> Back to planning
        </a>
        <div className="title">
          <h1>A little more you.</h1>
        </div>
        <p>Pick your orange. Make yourself at home.</p>
        <form className="profile-card" onSubmit={submit} aria-busy={pending}>
          <div className="profile-preview">
            <Buddy number={avatar} happy />
            <h2>{name.trim() || 'Your orange'}</h2>
            <p className="profile-bio">{bio.trim() || 'Your seat at the study table.'}</p>
          </div>
          <div className="profile-fields">
            <label htmlFor="profile-name">Display name</label>
            <input
              id="profile-name"
              name="name"
              value={name}
              onChange={event => {
                setName(event.target.value);
                setSaved(false);
              }}
              maxLength={20}
              required
              autoComplete="nickname"
              disabled={pending}
            />
            <label htmlFor="profile-bio">Bio</label>
            <textarea
              id="profile-bio"
              name="bio"
              value={bio}
              onChange={event => {
                setBio(event.target.value);
                setSaved(false);
              }}
              maxLength={300}
              rows={4}
              placeholder="What are you studying? What makes a good study session?"
              aria-describedby="profile-bio-help"
              disabled={pending}
            />
            <p id="profile-bio-help" className="fine">
              {bio.length}/300 characters. Your group members can read your bio.
            </p>
            <fieldset disabled={pending}>
              <legend>Choose your orange</legend>
              <div className="avatar-options">
                {AVATARS.map((label, number) => (
                  <label className="avatar-option" key={label}>
                    <input
                      type="radio"
                      name="avatar"
                      value={number}
                      checked={avatar === number}
                      onChange={() => {
                        setAvatar(number);
                        setSaved(false);
                      }}
                    />
                    <span>
                      <Buddy number={number} />
                      <b>{label}</b>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="fine">
              {isShared
                ? 'Your name, bio, and orange follow you across all your groups.'
                : 'Guest profile changes are saved in this browser.'}
            </p>
            {error && <p role="alert">{error}</p>}
            {saved && <p role="status">Your profile is saved.</p>}
            <button className="btn" disabled={pending || !name.trim()}>
              <Check size={18} /> {pending ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
        <StudyPartners />
        <PasswordSettings />
      </main>
      <Footer />
    </div>
  );
}

function StudyPartners() {
  const { studyPartners, buddyNumber, isShared } = usePlanner();
  return (
    <section className="profile-section" aria-labelledby="study-partners-title">
      <h2 id="study-partners-title">Your most frequent study buddies</h2>
      <p>
        Based on past confirmed sessions together
        {isShared ? ' across all your groups' : ' in this browser'}. Sessions count after they end,
        using New York time; attendance isn’t tracked.
      </p>
      {studyPartners.loading ? (
        <p role="status">Loading your study buddies…</p>
      ) : studyPartners.error ? (
        <div>
          <p role="alert">{studyPartners.error}</p>
          <button type="button" className="btn" onClick={studyPartners.retry}>
            Try again
          </button>
        </div>
      ) : studyPartners.partners.length ? (
        <ol className="study-partners">
          {studyPartners.partners.map(person => (
            <li key={person.id}>
              <Buddy number={buddyNumber(person)} happy />
              <span>{person.name}</span>
              <strong>
                {person.sessions} {person.sessions === 1 ? 'session' : 'sessions'}
              </strong>
            </li>
          ))}
        </ol>
      ) : (
        <p className="fine">
          No past sessions together yet. Confirm a study plan with a buddy to get started.
        </p>
      )}
    </section>
  );
}

function PasswordSettings() {
  const { isShared, changePassword } = usePlanner();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError('');
    setSaved(false);
    if (password !== confirmation) {
      setError('Your new passwords don’t match.');
      return;
    }
    setPending(true);
    try {
      await changePassword(current, password);
      setCurrent('');
      setPassword('');
      setConfirmation('');
      setSaved(true);
    } catch (error) {
      setError(errorText(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="profile-section" aria-labelledby="password-title">
      <h2 id="password-title">Change password</h2>
      {isShared ? (
        <form
          className="password-fields"
          onSubmit={submit}
          aria-busy={pending}
          onChange={() => {
            setSaved(false);
            setError('');
          }}
        >
          <label htmlFor="current-password">Current password</label>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={event => setCurrent(event.target.value)}
            required
            disabled={pending}
          />
          <label htmlFor="new-password">New password</label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            aria-describedby="password-help"
            value={password}
            onChange={event => setPassword(event.target.value)}
            required
            disabled={pending}
          />
          <p className="fine" id="password-help">
            Use at least eight characters and a different password.
          </p>
          <label htmlFor="confirm-password">Confirm new password</label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={confirmation}
            onChange={event => setConfirmation(event.target.value)}
            required
            disabled={pending}
          />
          {error && <p role="alert">{error}</p>}
          {saved && <p role="status">Your password has been changed.</p>}
          <button className="btn" disabled={pending}>
            {pending ? 'Updating…' : 'Update password'}
          </button>
        </form>
      ) : (
        <p>Guest profiles don’t have a password. Sign in to manage your account password.</p>
      )}
    </section>
  );
}
