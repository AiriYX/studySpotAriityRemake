import { Check } from 'lucide-react';
import { OrangeFace } from '../../components/buddies/OrangeFace';
import { possessive } from '../../lib/text';
import { usePlanner } from '../../state/PlannerContext';
import { heatColor } from './heatColor';

/** What the calendar's colours mean. */
export function CalendarLegend({ hasSession }: { hasSession: boolean }) {
  const { plan, actor } = usePlanner();
  const groupSize = plan.people.length;
  const hasFriends = groupSize > 1;
  return (
    <div className="legend">
      {hasSession && (
        <>
          <span className="chosen">
            <Check size={12} strokeWidth={3} />
          </span>{' '}
          Your session
        </>
      )}
      <span className="mini" /> {possessive(actor.name)} hours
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
