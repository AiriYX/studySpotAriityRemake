import type { Person } from '../../lib/types';
import { usePlanner } from '../../state/PlannerContext';
import { Buddy } from './Buddy';

/** A row of small faces, one per person. */
export function BuddyRow({ people }: { people: Person[] }) {
  const { buddyNumber } = usePlanner();
  return (
    <span className="faces">
      {people.map(person => (
        <Buddy key={person.id} number={buddyNumber(person)} />
      ))}
    </span>
  );
}
