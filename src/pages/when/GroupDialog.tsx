import { Dialog } from '../../components/Dialog';
import { PEOPLE_FORM } from './peopleForm';
import { usePlanner } from '../../state/PlannerContext';
import { GuestPeople } from './GuestPeople';
import { InviteLink } from './InviteLink';
import { JoinWithInvite } from './JoinWithInvite';
import { SharedPeople } from './SharedPeople';

/** Who is in the group, a link to invite friends, and a box for a friend's invite. */
export function GroupDialog({ onClose }: { onClose: () => void }) {
  const { isShared } = usePlanner();
  return (
    <Dialog title="Your group" onClose={onClose}>
      {isShared ? <SharedPeople onDone={onClose} /> : <GuestPeople onDone={onClose} />}
      <InviteLink />
      <JoinWithInvite onOpened={onClose} />
      <button className="btn wide" form={PEOPLE_FORM} value="done">
        Done
      </button>
    </Dialog>
  );
}
