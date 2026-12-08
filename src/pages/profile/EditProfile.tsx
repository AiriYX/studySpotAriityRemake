import { Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { MAX_BIO, MAX_NAME } from '../../lib/account';
import { isAvatar } from '../../lib/avatars';
import { usePlanner } from '../../state/PlannerContext';
import { AvatarPicker } from './AvatarPicker';
import { ProfilePreview } from './ProfilePreview';
import { useSaveForm } from './useSaveForm';

/** Your name, bio and orange, with a preview that changes as you type. */
export function EditProfile() {
  const { you, buddyNumber, isShared, saveProfile } = usePlanner();
  const [name, setName] = useState(you.name);
  const [bio, setBio] = useState(you.bio ?? '');
  const [avatar, setAvatar] = useState(() => {
    const current = buddyNumber(you);
    return isAvatar(current) ? current : 0;
  });
  const { isSaving, isSaved, error, save, clearStatus } = useSaveForm();

  function submit(event: FormEvent) {
    event.preventDefault();
    void save(async () => {
      await saveProfile({ name, avatar, bio });
      setName(name.trim());
      setBio(bio.trim());
    });
  }

  return (
    <form className="profile-card" onSubmit={submit} onChange={clearStatus} aria-busy={isSaving}>
      <ProfilePreview
        avatar={avatar}
        name={name.trim() || 'Your orange'}
        bio={bio.trim() || 'Your seat at the study table.'}
      />
      <div className="profile-fields">
        <label htmlFor="profile-name">Display name</label>
        <input
          id="profile-name"
          name="name"
          value={name}
          onChange={event => setName(event.target.value)}
          maxLength={MAX_NAME}
          required
          autoComplete="nickname"
          disabled={isSaving}
        />

        <label htmlFor="profile-bio">Bio</label>
        <textarea
          id="profile-bio"
          name="bio"
          value={bio}
          onChange={event => setBio(event.target.value)}
          maxLength={MAX_BIO}
          rows={4}
          placeholder="What are you studying? What makes a good study session?"
          aria-describedby="profile-bio-help"
          disabled={isSaving}
        />
        <p id="profile-bio-help" className="fine">
          {bio.length}/{MAX_BIO} characters. Your group members can read your bio.
        </p>

        <AvatarPicker value={avatar} onChange={setAvatar} disabled={isSaving} />
        <p className="fine">
          {isShared
            ? 'Your name, bio, and orange follow you across all your groups.'
            : 'Guest profile changes are saved in this browser.'}
        </p>

        {error && <p role="alert">{error}</p>}
        {isSaved && <p role="status">Your profile is saved.</p>}
        <button className="btn" disabled={isSaving || !name.trim()}>
          <Check size={18} /> {isSaving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
