import { usePlanner } from '../../state/PlannerContext';
import { EditProfile } from './EditProfile';
import { MemberProfile } from './MemberProfile';
import { PasswordSettings } from './PasswordSettings';
import { ProfileLayout } from './ProfileLayout';
import { StudyPartners } from './StudyPartners';

/** Your own profile, which you can edit, or a group member's, which you can only read. */
export function ProfilePage({ userId }: { userId?: string }) {
  const { plan, you } = usePlanner();
  const isYou = userId === undefined || userId === you.id;
  if (!isYou) return <MemberProfile person={plan.people.find(person => person.id === userId)} />;

  return (
    <ProfileLayout title="A little more you.">
      <p>Pick your orange. Make yourself at home.</p>
      <EditProfile />
      <StudyPartners />
      <PasswordSettings />
    </ProfileLayout>
  );
}
