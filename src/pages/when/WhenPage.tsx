import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { BuddyRow } from '../../components/buddies/BuddyRow';
import { usePlanner } from '../../state/PlannerContext';
import { useSession } from '../../state/useSession';
import { BestTimes } from './BestTimes';
import { Calendar } from './Calendar';
import { GroupDialog } from './GroupDialog';

/** Step 1: mark free hours and pick a time. */
export function WhenPage() {
  const { plan } = usePlanner();
  const { days, session, hasTime, bestTimes } = useSession();
  const [isGroupOpen, setIsGroupOpen] = useState(false);

  return (
    <main>
      <div className="title">
        <h1>When can {plan.people.length > 1 ? 'everyone' : 'you'} study?</h1>
        <button className="btn pale crew" onClick={() => setIsGroupOpen(true)}>
          <BuddyRow people={plan.people} />
          <UserPlus size={18} /> Group
        </button>
      </div>
      <Calendar days={days} session={hasTime ? session : null} />
      <BestTimes session={hasTime ? session : null} bestTimes={bestTimes} />
      {isGroupOpen && <GroupDialog onClose={() => setIsGroupOpen(false)} />}
    </main>
  );
}
