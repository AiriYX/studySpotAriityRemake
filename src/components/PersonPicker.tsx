import { usePlanner } from '../state/PlannerContext';

/** Choose whose hours and votes you're filling in. */
export function PersonPicker() {
  const { plan, actor, actAs, isShared } = usePlanner();
  if (isShared) return <span>{actor.name} (you)</span>;
  return (
    <select
      id="acting"
      aria-label="Who you’re filling in for"
      value={actor.id}
      onChange={event => actAs(event.target.value)}
    >
      {plan.people.map(person => (
        <option key={person.id} value={person.id}>
          {person.name}
        </option>
      ))}
    </select>
  );
}
