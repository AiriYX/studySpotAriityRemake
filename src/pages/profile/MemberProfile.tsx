import type { Person } from '../../lib/types';
import { usePlanner } from '../../state/PlannerContext';
import { profileLink } from '../../state/useRoute';
import { ProfileLayout } from './ProfileLayout';
import { ProfilePreview } from './ProfilePreview';

export function MemberProfile({ person }: { person?: Person }) {
  const { you, buddyNumber } = usePlanner();

  if (!person) {
    return (
      <ProfileLayout title="Profile unavailable">
        <p role="status">
          This person isn’t in your current group. Switch groups or check the link.
        </p>
      </ProfileLayout>
    );
  }

  return (
    <ProfileLayout title="Meet your study buddy.">
      <section className="profile-card" aria-label={`${person.name}'s profile`}>
        <ProfilePreview
          avatar={buddyNumber(person)}
          name={person.name}
          bio={person.bio || 'No bio yet.'}
        />
        <div className="profile-fields">
          <h2>Better studying, together.</h2>
          <p>You’re in the same study group. Only {person.name} can edit their profile.</p>
          <a className="btn" href={profileLink(you.id)}>
            Edit my profile
          </a>
        </div>
      </section>
    </ProfileLayout>
  );
}
