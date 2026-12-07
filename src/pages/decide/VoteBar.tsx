import { BuddyRow } from '../../components/buddies/BuddyRow';
import { seatsTaken, seatsText } from '../../lib/seats';
import { listNames } from '../../lib/text';
import type { Session, Spot } from '../../lib/types';
import { votersFor } from '../../lib/votes';
import { usePlanner } from '../../state/PlannerContext';

type Props = {
  spot: Spot;
  session: Session;
  mostVotes: number;
  isWinner: boolean;
  canBreakTie: boolean;
  onPick: () => void;
};

/** One place's votes as a bar. Tied places can be tapped to break the tie. */
export function VoteBar({ spot, session, mostVotes, isWinner, canBreakTie, onPick }: Props) {
  const { plan } = usePlanner();
  const voters = votersFor(plan, spot);
  return (
    <li className={isWinner ? 'won' : ''}>
      <button
        disabled={!canBreakTie}
        aria-pressed={canBreakTie ? isWinner : undefined}
        onClick={onPick}
      >
        <i style={{ width: `${(100 * voters.length) / mostVotes}%` }} />
        <span>
          <b>{spot.name}</b>
          <small>{seatsText(seatsTaken(spot, session))}</small>
        </span>
        <span className="voters" aria-label={`Votes from ${listNames(voters)}`}>
          <BuddyRow people={voters} />
          <b>{voters.length}</b>
        </span>
      </button>
    </li>
  );
}
