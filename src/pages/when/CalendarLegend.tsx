import { Check } from 'lucide-react';
import { OrangeFace } from '../../components/buddies/OrangeFace';
import { usePlanner } from '../../state/PlannerContext';
import { heatColor } from './heatColor';

/** What the calendar's colours mean. */
export function CalendarLegend() {
  const { plan, actor } = usePlanner();
  const groupSize = plan.people.length;
  const hasFriends = groupSize > 1;
  return (
    <div className="legend">
      <span className="chosen">
        <Check size={12} strokeWidth={3} />
      </span>{' '}
      Your session
      <span className="mini" /> {actor.name}’s hours
      <span className="range">
        {hasFriends && 'One free'}
        <span className="scale">
          {plan.people.slice(1).map((person, i) => (
            <i key={person.id} style={{ background: heatColor(i + 1, groupSize) }} />
          ))}
          {hasFriends && (
            <i className="ripe">
              <OrangeFace />
            </i>
          )}
        </span>
        {hasFriends ? 'Everyone’s free' : 'Add friends from Group to see the overlap'}
      </span>
    </div>
  );
}
